"""Reports: « Documents classés » and « Validations » are two separate figures.

PO decision (23/11): the classified stock (349 on the demo dataset) and the
documents that passed or are passing through a circuit are shown apart. The
existing figures (« en cours », processing rate) keep their rule.
"""

import uuid
from datetime import datetime

import pytest

from app.models.document import Document
from app.models.org_unit import OrgUnit
from app.models.tenant import Tenant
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


async def _document(
    db,
    db_seed,
    org_unit_id,
    *,
    tenant_id=None,
    classification="classified",
    status="draft",
    steps=(),
    deleted=False,
) -> None:
    document = Document(
        id=uuid.uuid4(),
        tenant_id=tenant_id or db_seed["tenant_id"],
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
    db.add(document)
    await db.flush()
    for order, step_status in enumerate(steps, start=1):
        db.add(
            WorkflowStep(
                document_id=document.id,
                step_order=order,
                label=f"Etape {order}",
                status=step_status,
                assigned_to=db_seed["user_id"],
            )
        )
    await db.flush()


async def _dataset(db, db_seed) -> tuple[uuid.UUID, uuid.UUID]:
    """Root > B, plus a sibling root C and a second tenant.

    In ROOT/B (the scope):
    - 3 classified documents, one of them in a circuit of two steps
      (completed then current);
    - 1 classified document rejected by its circuit;
    - 1 classified document in the trash, with a circuit step;
    - 1 document to review, validated by its circuit.
    Outside the scope: 1 classified document in C with a circuit step, and
    1 in the second tenant with a circuit step.
    """
    tenant_id = db_seed["tenant_id"]
    root = await _unit(db, tenant_id, "ROOT")
    b = await _unit(db, tenant_id, "B", parent=root)
    c = await _unit(db, tenant_id, "C")

    await _document(db, db_seed, root)
    await _document(db, db_seed, b)
    await _document(db, db_seed, b, status="in_review", steps=("completed", "current"))
    await _document(db, db_seed, b, status="rejected", steps=("rejected",))
    await _document(db, db_seed, b, steps=("current",), deleted=True)
    await _document(
        db,
        db_seed,
        root,
        classification="needs_review",
        status="validated",
        steps=("completed",),
    )
    await _document(db, db_seed, c, status="in_review", steps=("current",))

    other_tenant = Tenant(
        id=uuid.uuid4(),
        name="Other Ministry",
        short_name="OTHER",
        domain=f"other-{uuid.uuid4()}.gov.cm",
        is_active=True,
    )
    db.add(other_tenant)
    await db.flush()
    other_unit = await _unit(db, other_tenant.id, "OTHER")
    await _document(
        db,
        db_seed,
        other_unit,
        tenant_id=other_tenant.id,
        status="in_review",
        steps=("current",),
    )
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
async def test_classified_documents_count_the_classified_stock_in_scope(
    db_session, db_seed
):
    root, _ = await _dataset(db_session, db_seed)
    service = ReportsService(db_session)

    scoped = await service.get_document_activity(**_query(db_seed, root))
    tenant_wide = await service.get_document_activity(**_query(db_seed, None))

    # Trash, « to review » and other units or tenants are left out.
    assert scoped.classified_documents == 4
    assert tenant_wide.classified_documents == 5
    # The existing figures keep their rule.
    assert scoped.total_active_documents == 5
    assert scoped.validated_documents == 1
    assert scoped.reviewed_documents == 1


@pytest.mark.asyncio
async def test_validation_documents_count_each_document_in_a_circuit_once(
    db_session, db_seed
):
    root, _ = await _dataset(db_session, db_seed)
    service = ReportsService(db_session)

    scoped = await service.get_workflow_activity(**_query(db_seed, root))
    tenant_wide = await service.get_workflow_activity(**_query(db_seed, None))

    # Two steps on one document count once; open, rejected and validated
    # circuits all count; the trash and the other tenant do not.
    assert scoped.validation_documents == 3
    assert tenant_wide.validation_documents == 4
    # The existing figures keep their rule.
    assert scoped.open_workflows == 1
    assert scoped.completed_workflows == 2


@pytest.mark.asyncio
async def test_both_figures_follow_the_category_filter(db_session, db_seed):
    root, _ = await _dataset(db_session, db_seed)
    service = ReportsService(db_session)
    query = _query(db_seed, root, category_id=uuid.uuid4())

    documents = await service.get_document_activity(**query)
    workflows = await service.get_workflow_activity(**query)

    assert documents.classified_documents == 0
    assert workflows.validation_documents == 0
