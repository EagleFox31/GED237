"""Service activity totals count each document once.

Recette rec10 (22/11): « Documents en cours 702 » for 351 documents. Each
unit's row is counted with its sub-units, so a parent's row already holds its
children's documents; adding the rows counted them twice.
"""

import uuid
from datetime import datetime, timedelta

import pytest

from app.models.document import Document
from app.models.org_unit import OrgUnit
from app.models.workflow import WorkflowStep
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


async def _document(db, db_seed, org_unit_id, *, waiting_days=None) -> None:
    document = Document(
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
        status="in_review" if waiting_days is not None else "draft",
        classification_status="classified",
    )
    db.add(document)
    await db.flush()
    if waiting_days is not None:
        db.add(
            WorkflowStep(
                document_id=document.id,
                step_order=1,
                label="Visa",
                status="current",
                assigned_to=db_seed["user_id"],
                created_at=datetime.utcnow() - timedelta(days=waiting_days),
            )
        )
        await db.flush()


async def _tree(db, db_seed) -> uuid.UUID:
    """Root (1 document) > B (2, one waiting 10 days) and C (1, waiting 1 day)."""
    tenant_id = db_seed["tenant_id"]
    root = await _unit(db, tenant_id, "ROOT")
    b = await _unit(db, tenant_id, "B", parent=root)
    c = await _unit(db, tenant_id, "C", parent=root)
    await _document(db, db_seed, root)
    await _document(db, db_seed, b)
    await _document(db, db_seed, b, waiting_days=10)
    await _document(db, db_seed, c, waiting_days=1)
    await db.commit()
    return root


async def _activity(db, db_seed, org_unit_id):
    return await ReportsService(db).get_service_activity(
        tenant_id=db_seed["tenant_id"],
        org_unit_id=org_unit_id,
        recursive=True,
        domain_id=None,
        activity_id=None,
        document_category_id=None,
    )


@pytest.mark.asyncio
@pytest.mark.parametrize("scoped", [True, False])
async def test_totals_count_each_document_once(db_session, db_seed, scoped):
    root = await _tree(db_session, db_seed)

    activity = await _activity(db_session, db_seed, root if scoped else None)

    rows = {item.label: item for item in activity.services}
    # Rows stay cumulative per branch: the root holds its sub-units.
    # Only the 2 documents in a circuit are in progress; drafts are not (PO, 23/11).
    assert rows["Service ROOT"].documents_in_progress == 2
    assert sum(item.documents_in_progress for item in activity.services) == 4
    # Totals: the 2 documents in a circuit, once each.
    assert activity.documents_in_progress_total == 2
    assert activity.estimated_delays_total == 1


@pytest.mark.asyncio
async def test_totals_follow_the_category_filter(db_session, db_seed):
    root = await _tree(db_session, db_seed)

    activity = await ReportsService(db_session).get_service_activity(
        tenant_id=db_seed["tenant_id"],
        org_unit_id=root,
        recursive=True,
        domain_id=None,
        activity_id=None,
        document_category_id=uuid.uuid4(),
    )

    assert activity.documents_in_progress_total == 0
    assert activity.estimated_delays_total == 0
