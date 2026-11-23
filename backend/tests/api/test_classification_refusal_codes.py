"""#594: the classification refusals carry a stable error_code.

The interface translates them by code instead of by the English text. The
HTTP status and the ``detail`` text stay what they were.
"""

import uuid

import pytest

from app.core.errors.classification import (
    ClassificationRefusal,
    classification_refusal,
)
from app.models.classification_activity import ClassificationActivity
from app.models.classification_domain import ClassificationDomain
from app.models.classification_review import ClassificationReview
from app.models.document import Document


async def _document(db, db_seed) -> Document:
    document = Document(
        id=uuid.uuid4(),
        tenant_id=db_seed["tenant_id"],
        org_unit_id=db_seed["org_unit_id"],
        owner_id=db_seed["user_id"],
        title="Document a classer",
        file_path=f"tenant/unit/{uuid.uuid4()}.pdf",
        file_type="pdf",
        mime_type="application/pdf",
        file_size=128,
        document_category_id=db_seed["category_id"],
        status="draft",
        processing_mode="archive",
        classification_status="needs_review",
    )
    db.add(document)
    await db.flush()
    return document


async def _plan(db, tenant_id):
    """Two domains, and an activity of the second one."""
    first, second = (
        ClassificationDomain(
            id=uuid.uuid4(), tenant_id=tenant_id, code=code, name=code, is_active=True
        )
        for code in ("marches", "rh")
    )
    db.add_all([first, second])
    await db.flush()
    activity = ClassificationActivity(
        id=uuid.uuid4(),
        tenant_id=tenant_id,
        domain_id=second.id,
        code="paie",
        name="Paie",
        is_active=True,
    )
    db.add(activity)
    await db.flush()
    return first, activity


def _assert_refusal(response, code: str, detail: str, status_code: int = 400):
    assert response.status_code == status_code, response.text
    body = response.json()
    assert body["error_code"] == code
    assert body["detail"] == detail


@pytest.mark.asyncio
async def test_panel_refuses_an_unknown_domain_with_its_code(
    admin_client, db_session, db_seed
):
    document = await _document(db_session, db_seed)
    await db_session.commit()

    response = await admin_client.patch(
        f"/api/v1/documents/{document.id}",
        json={"classification_domain_id": str(uuid.uuid4())},
    )

    _assert_refusal(
        response, "CLASSIFICATION_DOMAIN_INVALID", "Classification domain is invalid."
    )


@pytest.mark.asyncio
async def test_panel_refuses_an_activity_of_another_domain_with_its_code(
    admin_client, db_session, db_seed
):
    document = await _document(db_session, db_seed)
    domain, foreign_activity = await _plan(db_session, db_seed["tenant_id"])
    await db_session.commit()

    response = await admin_client.patch(
        f"/api/v1/documents/{document.id}",
        json={
            "classification_domain_id": str(domain.id),
            "classification_activity_id": str(foreign_activity.id),
        },
    )

    _assert_refusal(
        response,
        "CLASSIFICATION_ACTIVITY_DOMAIN_MISMATCH",
        "Classification activity does not belong to the selected domain.",
    )


async def _review(db, db_seed, *, status: str) -> ClassificationReview:
    document = await _document(db, db_seed)
    review = ClassificationReview(
        tenant_id=db_seed["tenant_id"], document_id=document.id, review_status=status
    )
    db.add(review)
    await db.commit()
    return review


def _resolution(domain_id) -> dict:
    return {
        "classification_domain_id": str(domain_id),
        "classification_activity_id": str(uuid.uuid4()),
        "classification_year": 2026,
        "classification_scope": "service",
        "comment": "Arbitrage",
        "relaunch_workflow": False,
    }


@pytest.mark.asyncio
async def test_review_refuses_an_unknown_domain_with_its_code(
    admin_client, db_session, db_seed
):
    review = await _review(db_session, db_seed, status="open")

    response = await admin_client.post(
        f"/api/v1/classification-reviews/{review.id}/resolve",
        json=_resolution(uuid.uuid4()),
    )

    _assert_refusal(
        response, "CLASSIFICATION_DOMAIN_INVALID", "Classification domain is invalid."
    )


@pytest.mark.asyncio
async def test_closed_review_is_refused_with_its_code(
    admin_client, db_session, db_seed
):
    review = await _review(db_session, db_seed, status="resolved")

    response = await admin_client.post(
        f"/api/v1/classification-reviews/{review.id}/resolve",
        json=_resolution(uuid.uuid4()),
    )

    _assert_refusal(response, "REVIEW_NOT_OPEN", "Classification review is not open.")


def test_a_refusal_keeps_a_status_other_than_400():
    error = classification_refusal(
        ClassificationRefusal.REVIEW_STAGED_FILE_MISSING, "gone", 409
    )
    assert error.status_code == 409
    assert error.detail == {"error": "REVIEW_STAGED_FILE_MISSING", "message": "gone"}


def test_codes_are_unique_and_upper_snake_case():
    values = [code.value for code in ClassificationRefusal]
    assert len(values) == len(set(values))
    assert all(v.replace("_", "").isalnum() and v == v.upper() for v in values)
