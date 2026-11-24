"""Reports: « en cours » counts circuits only, « À ranger » is a figure apart.

PO decision (23/11, option C of gestion-projet/innovateur/rapports-chiffre-en-cours.md):
a document is in progress when it is in a validation circuit (in_review) or sent
back for correction (returned). A draft, filed or not, is not in progress. The
documents not filed yet are shown as « À ranger ».
"""

import uuid
from datetime import datetime

import pytest

from app.models.document import Document
from app.models.org_unit import OrgUnit
from app.services.reports_service import ReportsService


async def _unit(db, tenant_id, code, parent=None) -> uuid.UUID:
    unit = OrgUnit(
        id=uuid.uuid4(),
        tenant_id=tenant_id,
        parent_id=parent,
        code=code,
        name=f"Service {code}",
        level=2 if parent else 1,
        is_active=True,
    )
    db.add(unit)
    await db.flush()
    return unit.id


async def _document(
    db, db_seed, org_unit_id, *, status, classification="classified", deleted=False
) -> None:
    db.add(
        Document(
            id=uuid.uuid4(),
            tenant_id=db_seed["tenant_id"],
            org_unit_id=org_unit_id,
            owner_id=db_seed["user_id"],
            title="Note",
            file_path=f"tenant/unit/{uuid.uuid4()}.pdf",
            file_type="pdf",
            mime_type="application/pdf",
            file_size=128,
            document_category_id=db_seed["category_id"],
            processing_mode="archive",
            status=status,
            classification_status=classification,
            deleted_at=datetime.utcnow() if deleted else None,
        )
    )
    await db.flush()


async def _dataset(db, db_seed) -> tuple[uuid.UUID, uuid.UUID]:
    """ROOT > B (the scope) and a sibling C holding only filed drafts.

    ROOT/B: a filed draft (simple archiving), a draft not filed yet, one
    document in a circuit, one returned for correction, one validated, and in
    the trash one document in a circuit and one not filed.
    C: two filed drafts.
    """
    tenant_id = db_seed["tenant_id"]
    root = await _unit(db, tenant_id, "ROOT")
    b = await _unit(db, tenant_id, "B", parent=root)
    c = await _unit(db, tenant_id, "C")

    await _document(db, db_seed, root, status="draft")
    await _document(db, db_seed, b, status="draft", classification="pending")
    await _document(db, db_seed, b, status="in_review")
    await _document(db, db_seed, b, status="returned", classification="needs_review")
    await _document(db, db_seed, root, status="validated")
    await _document(db, db_seed, b, status="in_review", deleted=True)
    await _document(
        db, db_seed, b, status="draft", classification="pending", deleted=True
    )
    await _document(db, db_seed, c, status="draft")
    await _document(db, db_seed, c, status="draft")
    await db.commit()
    return root, c


def _query(db_seed, org_unit_id, category_id=None) -> dict:
    return {
        "tenant_id": db_seed["tenant_id"],
        "org_unit_id": org_unit_id,
        "recursive": True,
        "domain_id": None,
        "activity_id": None,
        "document_category_id": category_id,
    }


@pytest.mark.asyncio
async def test_drafts_are_not_in_progress_in_the_service_rows_and_total(
    db_session, db_seed
):
    root, _ = await _dataset(db_session, db_seed)

    activity = await ReportsService(db_session).get_service_activity(
        **_query(db_seed, None)
    )

    rows = {item.label: item for item in activity.services}
    assert rows["Service ROOT"].documents_in_progress == 2
    assert rows["Service B"].documents_in_progress == 2
    assert rows["Service C"].documents_in_progress == 0
    assert activity.documents_in_progress_total == 2
    # C holds only filed drafts: it is not overloaded any more.
    assert activity.overloaded_services == 2


@pytest.mark.asyncio
async def test_summary_in_progress_matches_the_services_total(db_session, db_seed):
    root, _ = await _dataset(db_session, db_seed)
    service = ReportsService(db_session)

    for org_unit_id in (root, None):
        documents = await service.get_document_activity(**_query(db_seed, org_unit_id))
        services = await service.get_service_activity(**_query(db_seed, org_unit_id))
        assert documents.in_progress_documents == 2
        assert documents.in_progress_documents == services.documents_in_progress_total


@pytest.mark.asyncio
async def test_to_classify_is_the_unclassified_stock_in_scope(db_session, db_seed):
    root, _ = await _dataset(db_session, db_seed)
    service = ReportsService(db_session)

    scoped = await service.get_document_activity(**_query(db_seed, root))

    # The pending draft and the returned document to review; trash excluded.
    assert scoped.to_classify_documents == 2
    assert scoped.to_classify_documents == scoped.signals.unclassified_documents


@pytest.mark.asyncio
async def test_both_figures_follow_the_category_filter(db_session, db_seed):
    root, _ = await _dataset(db_session, db_seed)

    documents = await ReportsService(db_session).get_document_activity(
        **_query(db_seed, root, category_id=uuid.uuid4())
    )

    assert documents.in_progress_documents == 0
    assert documents.to_classify_documents == 0


@pytest.mark.asyncio
async def test_one_unit_without_sub_units_matches_the_services_total(
    db_session, db_seed
):
    # ROOT itself holds a filed draft and a validated document; the two
    # documents in progress sit in its sub-unit B, outside this request.
    root, _ = await _dataset(db_session, db_seed)
    service = ReportsService(db_session)
    query = {**_query(db_seed, root), "recursive": False}

    documents = await service.get_document_activity(**query)
    services = await service.get_service_activity(**query)

    assert documents.in_progress_documents == 0
    assert services.documents_in_progress_total == 0
    assert [(row.label, row.documents_in_progress) for row in services.services] == [
        ("Service ROOT", 0)
    ]
