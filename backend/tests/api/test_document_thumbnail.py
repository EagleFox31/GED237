"""GET /documents/{id}/thumbnail (#610) : miniature des cartes « Tâches & Validations ».

Mêmes droits que /content, aucune entrée d'audit, réponse explicite sans miniature,
cache par version du fichier.
"""

import io
import uuid

import pytest
from PIL import Image
from sqlalchemy import func, select

from app.api.v1.endpoints import documents as documents_endpoint
from app.models.audit import AuditLog
from app.models.document import Document
from app.services import thumbnail_service

DOCUMENTS = "/api/v1/documents"


def _image_bytes(fmt: str, size=(1200, 800), mode="RGB") -> bytes:
    out = io.BytesIO()
    Image.new(mode, size, (200, 30, 30, 128) if mode == "RGBA" else (200, 30, 30)).save(
        out, format=fmt
    )
    return out.getvalue()


class _FakeStorage:
    """Stockage en mémoire : compte les lectures pour prouver le cache et le refus amont."""

    def __init__(self, files):
        self.files = files
        self.reads = 0

    def get_file_content(self, relative_path):
        self.reads += 1
        return self.files.get(relative_path, b"")


@pytest.fixture
def storage(monkeypatch, tmp_path):
    fake = _FakeStorage({})
    monkeypatch.setattr(documents_endpoint, "storage_service", fake)
    monkeypatch.setattr(
        documents_endpoint,
        "_thumbnail_cache",
        thumbnail_service.ThumbnailCache(str(tmp_path)),
    )
    return fake


async def _document(db_session, db_seed, storage, *, mime, content, org_unit_id=None):
    path = f"tenant/unit/{uuid.uuid4()}"
    storage.files[path] = content
    document = Document(
        id=uuid.uuid4(),
        tenant_id=db_seed["tenant_id"],
        org_unit_id=org_unit_id or db_seed["org_unit_id"],
        owner_id=db_seed["user_id"],
        title="Pièce jointe",
        file_path=path,
        file_type=mime.split("/")[-1].split(".")[-1][:20],  # colonne varchar(50)
        mime_type=mime,
        file_size=len(content),
        document_category_id=db_seed["category_id"],
        processing_mode="archive",
        status="in_review",
        classification_status="classified",
    )
    db_session.add(document)
    await db_session.commit()
    return document.id


async def _audit_count(db_session, doc_id) -> int:
    return await db_session.scalar(
        select(func.count()).select_from(AuditLog).where(AuditLog.record_id == doc_id)
    )


def _admin(db_seed):
    return {"tenant_id": db_seed["tenant_id"], "org_unit_id": db_seed["org_unit_id"]}


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "mime,content",
    [
        ("image/png", _image_bytes("PNG")),
        ("image/jpeg", _image_bytes("JPEG", size=(800, 1600))),
        ("image/png", _image_bytes("PNG", mode="RGBA")),
        ("application/pdf", _image_bytes("PDF")),
    ],
)
async def test_thumbnail_is_a_small_jpeg_without_audit(
    client_as, db_session, db_seed, storage, mime, content
):
    doc_id = await _document(db_session, db_seed, storage, mime=mime, content=content)
    async with client_as("tenant_admin", **_admin(db_seed)) as client:
        response = await client.get(f"{DOCUMENTS}/{doc_id}/thumbnail")

    assert response.status_code == 200, response.text
    assert response.headers["content-type"] == "image/jpeg"
    assert response.headers["cache-control"] == "private, no-cache"
    assert response.headers["etag"]
    with Image.open(io.BytesIO(response.content)) as thumb:
        assert thumb.format == "JPEG"
        assert max(thumb.size) <= thumbnail_service.MAX_SIDE
    assert await _audit_count(db_session, doc_id) == 0


@pytest.mark.asyncio
async def test_cache_and_etag(client_as, db_session, db_seed, storage):
    doc_id = await _document(
        db_session, db_seed, storage, mime="image/png", content=_image_bytes("PNG")
    )
    async with client_as("tenant_admin", **_admin(db_seed)) as client:
        first = await client.get(f"{DOCUMENTS}/{doc_id}/thumbnail")
        second = await client.get(f"{DOCUMENTS}/{doc_id}/thumbnail")
        revalidated = await client.get(
            f"{DOCUMENTS}/{doc_id}/thumbnail",
            headers={"If-None-Match": first.headers["etag"]},
        )

    assert second.content == first.content
    assert storage.reads == 1  # la seconde réponse vient du cache
    assert revalidated.status_code == 304
    assert revalidated.content == b""


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "mime,content",
    [
        (
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            b"PK\x03\x04docx",
        ),
        ("image/png", b"not an image"),
        ("application/pdf", b"%PDF-1.4 broken"),
    ],
)
async def test_no_thumbnail_is_explicit(
    client_as, db_session, db_seed, storage, mime, content
):
    doc_id = await _document(db_session, db_seed, storage, mime=mime, content=content)
    async with client_as("tenant_admin", **_admin(db_seed)) as client:
        response = await client.get(f"{DOCUMENTS}/{doc_id}/thumbnail")

    assert response.status_code == 404
    assert response.json()["error_code"] == "THUMBNAIL_UNAVAILABLE"
    assert await _audit_count(db_session, doc_id) == 0


@pytest.mark.asyncio
async def test_other_tenant_gets_plain_404_and_no_read(
    client_as, db_session, db_seed, storage
):
    doc_id = await _document(
        db_session, db_seed, storage, mime="image/png", content=_image_bytes("PNG")
    )
    other = {"tenant_id": uuid.uuid4(), "org_unit_id": uuid.uuid4()}
    async with client_as("tenant_admin", **other) as client:
        response = await client.get(f"{DOCUMENTS}/{doc_id}/thumbnail")

    assert response.status_code == 404
    assert "THUMBNAIL_UNAVAILABLE" not in response.text
    assert storage.reads == 0


@pytest.mark.asyncio
async def test_out_of_scope_manager_gets_404_and_no_read(
    client_as, db_session, db_seed, storage
):
    doc_id = await _document(
        db_session, db_seed, storage, mime="image/png", content=_image_bytes("PNG")
    )
    outside = {"tenant_id": db_seed["tenant_id"], "org_unit_id": uuid.uuid4()}
    async with client_as("manager", **outside) as client:
        response = await client.get(f"{DOCUMENTS}/{doc_id}/thumbnail")

    assert response.status_code in (403, 404)
    assert "THUMBNAIL_UNAVAILABLE" not in response.text
    assert storage.reads == 0


def test_cache_key_follows_the_file_version():
    class Doc:
        id = uuid.uuid4()
        current_version_id = uuid.uuid4()
        file_path = "a/b.pdf"
        file_size = 10

    before = thumbnail_service.cache_key(Doc)
    Doc.current_version_id = uuid.uuid4()
    assert thumbnail_service.cache_key(Doc) != before


def test_pixel_bomb_is_refused(monkeypatch):
    monkeypatch.setattr(thumbnail_service, "MAX_SOURCE_PIXELS", 100)
    with pytest.raises(thumbnail_service.ThumbnailUnavailableError):
        thumbnail_service.render(_image_bytes("PNG", size=(20, 20)), "image/png")


def test_cache_survives_an_unwritable_directory(tmp_path):
    blocker = tmp_path / "file"
    blocker.write_bytes(b"x")
    cache = thumbnail_service.ThumbnailCache(str(blocker))
    cache.put("ab" * 32, b"data")  # ne lève pas
    assert cache.get("ab" * 32) is None
