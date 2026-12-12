"""A step without assignee never becomes "current".

A "current" step is shown only to its assignee (« Validations », /workflows/pending),
so without one it reached no one and left the admin's assignments to make. It now
waits as "pending_assignment" until the admin assigns it, then becomes "current".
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


async def _submit(client: AsyncClient, doc: dict, assignees: list) -> None:
    steps = [
        {
            "document_id": doc["id"],
            "step_order": order,
            "label": f"Étape {order}",
            "assigned_to": assignee,
        }
        for order, assignee in enumerate(assignees, start=1)
    ]
    resp = await client.post(
        f"/api/v1/workflows/document/{doc['id']}/steps", json=steps
    )
    assert resp.status_code == 201, resp.text


async def _steps(db_session, doc: dict) -> list:
    db_session.expire_all()
    return (
        (
            await db_session.execute(
                select(WorkflowStep)
                .where(WorkflowStep.document_id == uuid.UUID(doc["id"]))
                .order_by(WorkflowStep.step_order)
            )
        )
        .scalars()
        .all()
    )


async def _to_assign(client: AsyncClient, doc: dict) -> list:
    resp = await client.get("/api/v1/workflows/pending-assignments")
    assert resp.status_code == 200, resp.text
    return [item["id"] for item in resp.json() if item["document_id"] == doc["id"]]


@pytest.mark.asyncio
async def test_unassigned_next_step_waits_for_the_admin_after_a_visa(
    admin_client: AsyncClient, db_seed, db_session
):
    me = str(db_seed["user_id"])
    doc = await _upload(admin_client)
    await _submit(admin_client, doc, [me, me])
    # The signatory left: the routing would write the step without assignee.
    second = (await _steps(db_session, doc))[1]
    second.assigned_to = None
    second.status = "pending_assignment"
    await db_session.commit()

    pending = (await admin_client.get("/api/v1/workflows/pending")).json()
    visa = next(t for t in pending if t["document_id"] == doc["id"])
    resp = await admin_client.post(
        f"/api/v1/workflows/step/{visa['id']}/actions",
        json={
            "action_type": "visa",
            "outcome": "accepted",
            "document_version_id": doc["current_version_id"],
        },
    )
    assert resp.status_code == 200, resp.text

    steps = await _steps(db_session, doc)
    assert [s.status for s in steps] == ["completed", "pending_assignment"]
    assert (await db_session.get(Document, uuid.UUID(doc["id"]))).status == "in_review"
    assert await _to_assign(admin_client, doc) == [str(steps[1].id)]

    assign = await admin_client.post(
        f"/api/v1/workflows/steps/{steps[1].id}/assign", json={"assigned_to": me}
    )
    assert assign.status_code == 200, assign.text
    assert assign.json()["status"] == "current"
    pending = (await admin_client.get("/api/v1/workflows/pending")).json()
    assert str(steps[1].id) in {t["id"] for t in pending}


@pytest.mark.asyncio
async def test_submitted_step_without_assignee_waits_for_the_admin(
    admin_client: AsyncClient, db_seed, db_session
):
    me = str(db_seed["user_id"])
    doc = await _upload(admin_client)

    await _submit(admin_client, doc, [None, me])

    steps = await _steps(db_session, doc)
    assert [s.status for s in steps] == ["pending_assignment", "pending"]
    assert await _to_assign(admin_client, doc) == [str(steps[0].id)]

    assign = await admin_client.post(
        f"/api/v1/workflows/steps/{steps[0].id}/assign", json={"assigned_to": me}
    )
    assert assign.status_code == 200, assign.text
    assert assign.json()["status"] == "current"
