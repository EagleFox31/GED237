"""Thumbnail of a document for the task cards (#610).

Same read rights as /content (404 across tenants and outside the visible
scope), no ``content_viewed`` entry, rendered once then read from storage,
ETag / 304, and 404 ``THUMBNAIL_UNAVAILABLE`` for a format without one.
"""

import io
import uuid
from datetime import datetime, timezone

import pytest
from PIL import Image
from sqlalchemy import func, select

from app.api.v1.endpoints import documents as documents_endpoint
from app.models.audit import AuditLog
from app.models.document import Document
from app.services import document_thumbnail, trash_service

DOCUMENTS = "/api/v1/documents"


def _png(width=1200, height=900) -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", (width, height), (30, 90, 160)).save(buffer, format="PNG")
    return buffer.getvalue()


def _pdf() -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", (600, 800), "white").save(buffer, format="PDF")
    return buffer.getvalue()


@pytest.fixture
def stored_files():
    """Writes files through the app's storage and removes them (and their thumbnails)."""
    storage = documents_endpoint.storage_service
    written = []

    def _write(path: str, content: bytes) -> str:
        assert storage.write_bytes(path, content)
        written.append(path)
        return path

    yield _write
    for path in written:
        storage.delete_file(path)


async def _document(db_session, db_seed, stored_files, *, ext, mime, content):
    path = stored_files(f"tests/thumbnail/{uuid.uuid4()}.{ext}", content)
    document = Document(
        id=uuid.uuid4(),
        tenant_id=db_seed["tenant_id"],
        org_unit_id=db_seed["org_unit_id"],
        owner_id=db_seed["user_id"],
        title="Courrier entrant",
        file_path=path,
        file_type=ext,
        mime_type=mime,
        file_size=len(content),
        document_category_id=db_seed["category_id"],
        processing_mode="archive",
        status="draft",
        classification_status="classified",
    )
    db_session.add(document)
    await db_session.commit()
    return document


def _reader(db_seed):
    return {
        "tenant_id": db_seed["tenant_id"],
        "org_unit_id": db_seed["org_unit_id"],
        "id": db_seed["user_id"],
    }


def _drop_thumbnail(document):
    documents_endpoint.storage_service.delete_file(
        document_thumbnail.storage_key(document)
    )


@pytest.mark.asyncio
async def test_reader_gets_a_small_webp_without_audit_entry(
    client_as, db_session, db_seed, stored_files
):
    document = await _document(
        db_session, db_seed, stored_files, ext="png", mime="image/png", content=_png()
    )
    try:
        async with client_as("manager", **_reader(db_seed)) as client:
            response = await client.get(f"{DOCUMENTS}/{document.id}/thumbnail")
        assert response.status_code == 200
        assert response.headers["content-type"] == "image/webp"
        assert response.headers["cache-control"] == "private, max-age=86400"
        assert response.headers["x-content-type-options"] == "nosniff"
        with Image.open(io.BytesIO(response.content)) as image:
            assert image.format == "WEBP"
            assert image.width <= document_thumbnail.MAX_WIDTH
            assert image.height <= document_thumbnail.MAX_HEIGHT

        viewed = await db_session.scalar(
            select(func.count())
            .select_from(AuditLog)
            .where(AuditLog.record_id == document.id)
            .where(AuditLog.action == "content_viewed")
        )
        assert viewed == 0
    finally:
        _drop_thumbnail(document)


@pytest.mark.asyncio
async def test_rendered_once_then_read_from_storage(
    client_as, db_session, db_seed, stored_files, monkeypatch
):
    document = await _document(
        db_session, db_seed, stored_files, ext="png", mime="image/png", content=_png()
    )
    try:
        async with client_as("manager", **_reader(db_seed)) as client:
            first = await client.get(f"{DOCUMENTS}/{document.id}/thumbnail")
            assert first.status_code == 200
            stored = documents_endpoint.storage_service.get_file_content(
                document_thumbnail.storage_key(document)
            )
            assert stored == first.content

            def _no_render(*args, **kwargs):
                raise AssertionError("rendered twice")

            monkeypatch.setattr(document_thumbnail, "render", _no_render)
            second = await client.get(f"{DOCUMENTS}/{document.id}/thumbnail")
        assert second.status_code == 200
        assert second.content == first.content
    finally:
        _drop_thumbnail(document)


@pytest.mark.asyncio
async def test_matching_etag_answers_304(client_as, db_session, db_seed, stored_files):
    document = await _document(
        db_session, db_seed, stored_files, ext="png", mime="image/png", content=_png()
    )
    try:
        async with client_as("manager", **_reader(db_seed)) as client:
            first = await client.get(f"{DOCUMENTS}/{document.id}/thumbnail")
            etag = first.headers["etag"]
            again = await client.get(
                f"{DOCUMENTS}/{document.id}/thumbnail",
                headers={"If-None-Match": etag},
            )
            stale = await client.get(
                f"{DOCUMENTS}/{document.id}/thumbnail",
                headers={"If-None-Match": '"another"'},
            )
        assert again.status_code == 304
        assert again.content == b""
        assert again.headers["etag"] == etag
        assert stale.status_code == 200
    finally:
        _drop_thumbnail(document)


@pytest.mark.parametrize(
    "header, expected",
    [
        (None, False),
        ('"abc"', True),
        ('W/"abc"', True),
        ('"other", "abc"', True),
        ("*", True),
        ('"other"', False),
        ("abc", False),
    ],
)
def test_if_none_match_comparison(header, expected):
    assert document_thumbnail.matches(header, "abc") is expected


@pytest.mark.asyncio
async def test_revalidation_reads_no_storage(
    client_as, db_session, db_seed, stored_files, monkeypatch
):
    document = await _document(
        db_session, db_seed, stored_files, ext="png", mime="image/png", content=_png()
    )

    def _no_storage(*args, **kwargs):
        raise AssertionError("storage read on a revalidation")

    monkeypatch.setattr(document_thumbnail, "get_or_create", _no_storage)
    etag = f'"{document_thumbnail.fingerprint(document)}"'
    async with client_as("manager", **_reader(db_seed)) as client:
        response = await client.get(
            f"{DOCUMENTS}/{document.id}/thumbnail", headers={"If-None-Match": etag}
        )
    assert response.status_code == 304


@pytest.mark.asyncio
async def test_purge_removes_the_thumbnail(
    client_as, db_session, db_seed, stored_files
):
    storage = documents_endpoint.storage_service
    document = await _document(
        db_session, db_seed, stored_files, ext="png", mime="image/png", content=_png()
    )
    key = document_thumbnail.storage_key(document)
    async with client_as("manager", **_reader(db_seed)) as client:
        assert (
            await client.get(f"{DOCUMENTS}/{document.id}/thumbnail")
        ).status_code == 200
    assert storage.get_file_content(key)

    document.deleted_at = datetime.now(timezone.utc)
    await db_session.commit()
    purged = await trash_service.purge_many(
        db_session, storage, [document], actor_id=None, reason="test"
    )
    assert purged == 1
    assert not storage.get_file_content(key)


@pytest.mark.asyncio
async def test_first_page_of_a_pdf(client_as, db_session, db_seed, stored_files):
    document = await _document(
        db_session,
        db_seed,
        stored_files,
        ext="pdf",
        mime="application/pdf",
        content=_pdf(),
    )
    try:
        async with client_as("manager", **_reader(db_seed)) as client:
            response = await client.get(f"{DOCUMENTS}/{document.id}/thumbnail")
        assert response.status_code == 200
        with Image.open(io.BytesIO(response.content)) as image:
            assert image.format == "WEBP"
            assert image.width <= document_thumbnail.MAX_WIDTH
    finally:
        _drop_thumbnail(document)


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "ext, mime, content",
    [
        (
            "docx",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            b"PK\x03\x04 not rendered",
        ),
        ("png", "image/png", b"not an image"),
    ],
)
async def test_no_thumbnail_answers_404_with_code(
    client_as, db_session, db_seed, stored_files, ext, mime, content
):
    document = await _document(
        db_session, db_seed, stored_files, ext=ext, mime=mime, content=content
    )
    async with client_as("manager", **_reader(db_seed)) as client:
        response = await client.get(f"{DOCUMENTS}/{document.id}/thumbnail")
    assert response.status_code == 404
    assert response.json()["error_code"] == "THUMBNAIL_UNAVAILABLE"
    assert not documents_endpoint.storage_service.get_file_content(
        document_thumbnail.storage_key(document)
    )


@pytest.mark.asyncio
async def test_other_tenant_gets_404(client_as, db_session, db_seed, stored_files):
    document = await _document(
        db_session, db_seed, stored_files, ext="png", mime="image/png", content=_png()
    )
    fields = {"tenant_id": uuid.uuid4(), "org_unit_id": uuid.uuid4()}
    async with client_as("tenant_admin", **fields) as client:
        response = await client.get(f"{DOCUMENTS}/{document.id}/thumbnail")
    assert response.status_code == 404
    assert "error_code" not in response.json() or (
        response.json()["error_code"] != "THUMBNAIL_UNAVAILABLE"
    )


@pytest.mark.asyncio
async def test_outside_visible_scope_gets_404(
    client_as, db_session, db_seed, stored_files
):
    document = await _document(
        db_session, db_seed, stored_files, ext="png", mime="image/png", content=_png()
    )
    fields = {"tenant_id": db_seed["tenant_id"], "org_unit_id": uuid.uuid4()}
    async with client_as("manager", **fields) as client:
        response = await client.get(f"{DOCUMENTS}/{document.id}/thumbnail")
    assert response.status_code == 404
    # Nothing rendered for someone who may not read the document.
    assert not documents_endpoint.storage_service.get_file_content(
        document_thumbnail.storage_key(document)
    )
