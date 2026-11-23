"""Reports: « En attente de… » counts only the steps to act on now.

PO decision (23/11): a step the circuit has not reached yet ("pending") is not
waiting for anyone; the assignee sees it only once the previous step is done.
A step without assignee ("pending_assignment") is counted under its own label
« En attente d'affectation », and only when the circuit has reached it.
"""

import uuid
from datetime import datetime, timedelta

import pytest
from sqlalchemy import select

from app.models.document import Document
from app.models.workflow import WorkflowStep
from app.services.reports_service import ReportsService


async def _document(db, db_seed, *, status="in_review") -> uuid.UUID:
    document = Document(
        id=uuid.uuid4(),
        tenant_id=db_seed["tenant_id"],
        org_unit_id=db_seed["org_unit_id"],
        owner_id=db_seed["user_id"],
        title="Bordereau",
        file_path=f"tenant/unit/{uuid.uuid4()}.pdf",
        file_type="pdf",
        mime_type="application/pdf",
        file_size=128,
        document_category_id=db_seed["category_id"],
        processing_mode="archive",
        status=status,
        classification_status="classified",
    )
    db.add(document)
    await db.flush()
    return document.id


async def _step(db, db_seed, document_id, order, action, status, *, days=10):
    db.add(
        WorkflowStep(
            document_id=document_id,
            step_order=order,
            label=f"Étape {action}",
            expected_action_type=action,
            status=status,
            assigned_to=None if status == "pending_assignment" else db_seed["user_id"],
            created_at=datetime.utcnow() - timedelta(days=days),
        )
    )
    await db.flush()


async def _bordereau(db, db_seed) -> uuid.UUID:
    """Circuit « à viser » then « à signer », before the visa."""
    document_id = await _document(db, db_seed)
    await _step(db, db_seed, document_id, 1, "visa", "current")
    await _step(db, db_seed, document_id, 2, "final_signature", "pending")
    await db.commit()
    return document_id


async def _activity(db, db_seed):
    return await ReportsService(db).get_workflow_activity(
        tenant_id=db_seed["tenant_id"],
        org_unit_id=None,
        recursive=False,
        domain_id=None,
        activity_id=None,
        document_category_id=None,
    )


def _pending(activity) -> dict:
    return {item.key: item.value for item in activity.pending_actions}


@pytest.mark.asyncio
async def test_before_the_visa_one_opinion_and_no_signature_waits(db_session, db_seed):
    await _bordereau(db_session, db_seed)

    activity = await _activity(db_session, db_seed)

    assert _pending(activity) == {"visa": 1}
    assert {item.label: item.value for item in activity.by_step} == {"Étape visa": 1}
    assert activity.active_steps == 1
    assert activity.open_workflows == 1
    assert activity.blocked_workflows_estimated == 1


@pytest.mark.asyncio
async def test_after_the_visa_the_signature_waits(db_session, db_seed):
    document_id = await _bordereau(db_session, db_seed)
    steps = (
        (
            await db_session.execute(
                select(WorkflowStep)
                .where(WorkflowStep.document_id == document_id)
                .order_by(WorkflowStep.step_order)
            )
        )
        .scalars()
        .all()
    )
    # Same transition as WorkflowService on an accepted visa.
    steps[0].status = "completed"
    steps[0].completed_at = datetime.utcnow()
    steps[1].status = "current"
    await db_session.commit()

    activity = await _activity(db_session, db_seed)

    assert _pending(activity) == {"final_signature": 1}
    assert activity.active_steps == 1
    assert activity.open_workflows == 1


@pytest.mark.asyncio
async def test_assignment_counts_only_when_the_circuit_reached_it(db_session, db_seed):
    # Reached: the first open step has no assignee.
    reached = await _document(db_session, db_seed)
    await _step(db_session, db_seed, reached, 1, "visa", "completed")
    await _step(db_session, db_seed, reached, 2, "approval", "pending_assignment")
    # Not reached: behind a visa still to do.
    behind = await _document(db_session, db_seed)
    await _step(db_session, db_seed, behind, 1, "visa", "current")
    await _step(db_session, db_seed, behind, 2, "approval", "pending_assignment")
    # Leftover after a return: the circuit stopped, only "pending" was cancelled.
    stopped = await _document(db_session, db_seed, status="returned")
    await _step(db_session, db_seed, stopped, 1, "visa", "returned")
    await _step(db_session, db_seed, stopped, 2, "approval", "pending_assignment")
    await db_session.commit()

    activity = await _activity(db_session, db_seed)

    assert _pending(activity) == {"visa": 1, "pending_assignment": 1}
    labels = {item.key: item.label for item in activity.pending_actions}
    assert labels["pending_assignment"] == "En attente d'affectation"
    assert activity.active_steps == 2
    # The returned document has no circuit running any more.
    assert activity.open_workflows == 2
    assert activity.blocked_workflows_estimated == 2
