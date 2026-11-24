"""#536: GET /workflows/stats leaves out the documents in the trash.

A circuit on a trashed document no longer counts, and counts again once the
document is restored, like the other counters (#218).
"""

import uuid

import pytest

from app.models.document import Document
from app.models.workflow import WorkflowStep

WORKFLOW_STATS = "/api/v1/workflows/stats"


async def _document_with_circuit(db, db_seed) -> Document:
    """A document with one step to act on and one step already done."""
    document = Document(
        id=uuid.uuid4(),
        tenant_id=db_seed["tenant_id"],
        org_unit_id=db_seed["org_unit_id"],
        owner_id=db_seed["user_id"],
        title="Circuit",
        file_path=f"x/{uuid.uuid4()}.pdf",
    )
    db.add(document)
    await db.flush()
    db.add_all(
        [
            WorkflowStep(
                id=uuid.uuid4(),
                document_id=document.id,
                step_order=order,
                label=label,
                status=step_status,
            )
            for order, label, step_status in (
                (1, "Visa", "completed"),
                (2, "Signature", "current"),
            )
        ]
    )
    await db.commit()
    return document


async def _counters(client) -> tuple[int, int]:
    response = await client.get(WORKFLOW_STATS)
    assert response.status_code == 200, response.text
    body = response.json()
    return body["active_workflow_steps"], body["completed_workflow_steps"]


@pytest.mark.asyncio
async def test_trashed_document_leaves_the_counters_until_restored(
    admin_client, db_session, db_seed
):
    document = await _document_with_circuit(db_session, db_seed)
    assert await _counters(admin_client) == (1, 1)

    trashed = await admin_client.post(f"/api/v1/documents/{document.id}/trash")
    assert trashed.status_code == 200, trashed.text
    assert await _counters(admin_client) == (0, 0)

    restored = await admin_client.post(f"/api/v1/documents/{document.id}/restore")
    assert restored.status_code == 200, restored.text
    assert await _counters(admin_client) == (1, 1)
