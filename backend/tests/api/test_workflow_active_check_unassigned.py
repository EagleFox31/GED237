"""A step waiting for assignment keeps the circuit active.

The "circuit already active" check looked at "pending" and "current" only. A
document whose open steps were all "pending_assignment" (rows left by a rejection
before the steps were closed with it) could get a second circuit, whose steps
then mixed with the old ones by step order.
"""

import io
import uuid

import pytest
from httpx import AsyncClient
from sqlalchemy import select

from app.models.document import Document
from app.models.workflow import WorkflowStep


async def _upload(client: AsyncClient) -> dict:
    resp = await client.post(
        "/api/v1/documents/upload",
        files={"file": ("Bordereau.txt", io.BytesIO(b"Bordereau"), "text/plain")},
        data={"title": "Bordereau"},  # no category: no automatic routing
    )
    assert resp.status_code == 201, resp.text
    return resp.json()


def _steps_payload(doc: dict, me: str) -> list:
    return [
        {
            "document_id": doc["id"],
            "step_order": order,
            "label": f"Étape {order}",
            "assigned_to": me,
        }
        for order in (1, 2)
    ]


async def _steps(db_session, doc: dict) -> list:
    db_session.expire_all()
    return (
        (
            await db_session.execute(
                select(WorkflowStep)
                .where(WorkflowStep.document_id == uuid.UUID(doc["id"]))
                .order_by(WorkflowStep.step_order, WorkflowStep.created_at)
            )
        )
        .scalars()
        .all()
    )


@pytest.mark.asyncio
@pytest.mark.parametrize("closed_status", ["rejected", "returned"])
async def test_step_waiting_for_assignment_blocks_a_second_circuit(
    admin_client: AsyncClient, db_seed, db_session, closed_status
):
    me = str(db_seed["user_id"])
    doc = await _upload(admin_client)
    url = f"/api/v1/workflows/document/{doc['id']}/steps"
    resp = await admin_client.post(url, json=_steps_payload(doc, me))
    assert resp.status_code == 201, resp.text

    # State left by a decision taken before unassigned steps were closed with it.
    first, second = await _steps(db_session, doc)
    first.status = closed_status
    second.assigned_to = None
    second.status = "pending_assignment"
    document = await db_session.get(Document, uuid.UUID(doc["id"]))
    document.status = closed_status
    await db_session.commit()

    resp = await admin_client.post(url, json=_steps_payload(doc, me))

    assert resp.status_code == 409, resp.text
    assert resp.json()["detail"] == "This document already has an active workflow"
    steps = await _steps(db_session, doc)
    assert [s.status for s in steps] == [closed_status, "pending_assignment"]
