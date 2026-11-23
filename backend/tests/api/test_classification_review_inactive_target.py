"""#591: a review opened on a classified document does not suggest a dead target.

The review copies the document's classification as its suggestion. A domain or
an activity deactivated since then is no longer a target anywhere else (#586),
and accepting it is refused, so the review leaves that part of the suggestion
empty. An activity of a deactivated domain counts as deactivated.
"""

import uuid

import pytest

from app.models.classification_activity import ClassificationActivity
from app.models.classification_domain import ClassificationDomain
from app.models.document import Document
from app.services.classification_review_service import ClassificationReviewService


async def _classified_document(db, db_seed):
    domain = ClassificationDomain(
        id=uuid.uuid4(),
        tenant_id=db_seed["tenant_id"],
        code="marches",
        name="Marches",
        is_active=True,
    )
    activity = ClassificationActivity(
        id=uuid.uuid4(),
        tenant_id=db_seed["tenant_id"],
        domain_id=domain.id,
        code="reparation",
        name="Reparation",
        is_active=True,
    )
    document = Document(
        id=uuid.uuid4(),
        tenant_id=db_seed["tenant_id"],
        org_unit_id=db_seed["org_unit_id"],
        owner_id=db_seed["user_id"],
        title="Document deja classe",
        file_path=f"tenant/unit/{uuid.uuid4()}.pdf",
        file_type="pdf",
        mime_type="application/pdf",
        file_size=128,
        document_category_id=db_seed["category_id"],
        status="draft",
        processing_mode="archive",
        classification_status="needs_review",
        classification_domain_id=domain.id,
        classification_activity_id=activity.id,
        classification_year=2026,
    )
    db.add(domain)
    db.add(activity)
    await db.flush()
    db.add(document)
    await db.flush()
    return domain, activity, document


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("deactivated", "keeps_domain"),
    [("domain", False), ("activity", True)],
)
async def test_review_does_not_suggest_a_deactivated_target(
    db_session, db_seed, deactivated, keeps_domain
):
    domain, activity, document = await _classified_document(db_session, db_seed)
    (domain if deactivated == "domain" else activity).is_active = False
    await db_session.flush()

    review = await ClassificationReviewService(
        db_session
    ).ensure_open_review_for_document(document=document)

    assert review.review_status == "open"
    assert review.suggested_activity_id is None
    assert review.suggested_domain_id == (domain.id if keeps_domain else None)
    # The rest of the suggestion is still the document's.
    assert review.suggested_year == 2026
    # The document itself keeps its classification.
    assert document.classification_domain_id == domain.id
    assert document.classification_activity_id == activity.id


@pytest.mark.asyncio
async def test_review_still_suggests_an_active_target(db_session, db_seed):
    domain, activity, document = await _classified_document(db_session, db_seed)

    review = await ClassificationReviewService(
        db_session
    ).ensure_open_review_for_document(document=document)

    assert review.suggested_domain_id == domain.id
    assert review.suggested_activity_id == activity.id
