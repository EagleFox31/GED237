"""A step without assignee does not survive a return or a rejection.

Before the fix only "pending" steps were closed when a circuit stopped: a later
"pending_assignment" step stayed open, showed in the admin's assignments to make,
and once assigned it turned "pending" and blocked the next submission.
"""

import io
import uuid

import pytest
from httpx import AsyncClient
from sqlalchemy import select

from app.models.workflow import WorkflowStep


async def _circuit(client: AsyncClient, db_session, me: str) -> dict:
    upload = await client.post(
        "/api/v1/documents/upload",
        files={"file": ("Note.txt", io.BytesIO(b"Note"), "text/plain")},
        data={"title": "Note"},
    )
    assert upload.status_code == 201, upload.text
    doc = upload.json()
    submit = await client.post(
        f"/api/v1/workflows/document/{doc['id']}/steps",
        json=[
            {
                "document_id": doc["id"],
                "step_order": 1,
                "label": "Visa",
                "assigned_to": me,
            }
        ],
    )
    assert submit.status_code == 201, submit.text
    # A later step the routing found no one for (as the rules engine writes it).
    db_session.add(
        WorkflowStep(
            document_id=uuid.UUID(doc["id"]),
            step_order=2,
            label="Signature",
            expected_action_type="final_signature",
            status="pending_assignment",
        )
    )
    await db_session.commit()
    return doc


async def _act(client: AsyncClient, doc: dict, outcome: str) -> None:
    pending = (await client.get("/api/v1/workflows/pending")).json()
    step = next(t for t in pending if t["document_id"] == doc["id"])
    resp = await client.post(
        f"/api/v1/workflows/step/{step['id']}/actions",
        json={
            "action_type": "visa",
            "outcome": outcome,
            "document_version_id": doc["current_version_id"],
            "comment": "Pièce manquante",
        },
    )
    assert resp.status_code == 200, resp.text


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("outcome", "closed_as"), [("returned", "cancelled"), ("rejected", "rejected")]
)
async def test_unassigned_step_is_closed_when_the_circuit_stops(
    auth_client: AsyncClient, db_seed, db_session, outcome, closed_as
):
    me = str(db_seed["user_id"])
    doc = await _circuit(auth_client, db_session, me)

    await _act(auth_client, doc, outcome)

    db_session.expire_all()
    later = (
        await db_session.execute(
            select(WorkflowStep).where(
                WorkflowStep.document_id == uuid.UUID(doc["id"]),
                WorkflowStep.step_order == 2,
            )
        )
    ).scalar_one()
    # Closed, so the admin's assignments to make (status "pending_assignment")
    # no longer list it.
    assert later.status == closed_as

    # The author can submit the document again.
    again = await auth_client.post(
        f"/api/v1/workflows/document/{doc['id']}/steps",
        json=[
            {
                "document_id": doc["id"],
                "step_order": 1,
                "label": "Visa",
                "assigned_to": me,
            }
        ],
    )
    assert again.status_code == 201, again.text
