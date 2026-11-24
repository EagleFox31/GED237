"""Reports count the open classification reviews without opening the queue.

The « Décisions en attente » badge of the reports counts the open rows of
GET /classification-reviews, which the auditor cannot read. The document
activity signals give that number as ``open_reviews``: every open review of
the report's scope, whether it waits on an import or on a document. The scope
is the institution for its admin and the auditor, the unit for a manager.
"""

import uuid

import pytest

from app.models.classification_review import ClassificationReview
from app.models.document import Document
from app.models.import_job import ImportJob
from app.models.import_job_item import ImportJobItem
from app.models.org_unit import OrgUnit
from app.models.tenant import Tenant

REPORTS = "/api/v1/reports"


async def _import_review(db, tenant_id, created_by_id, unit, *, status="open"):
    job = ImportJob(
        tenant_id=tenant_id, created_by_id=created_by_id, target_org_unit_id=unit
    )
    db.add(job)
    await db.flush()
    item = ImportJobItem(
        import_job_id=job.id,
        original_filename="note.pdf",
        source_relative_path="note.pdf",
    )
    db.add(item)
    await db.flush()
    db.add(
        ClassificationReview(
            tenant_id=tenant_id, import_job_item_id=item.id, review_status=status
        )
    )


async def _document_review(
    db, db_seed, *, classification_status, status="open", unit=None
):
    document = Document(
        id=uuid.uuid4(),
        tenant_id=db_seed["tenant_id"],
        org_unit_id=unit or db_seed["org_unit_id"],
        owner_id=db_seed["user_id"],
        title="scan_0042",
        file_path=f"tenant/unit/{uuid.uuid4()}.pdf",
        file_type="pdf",
        mime_type="application/pdf",
        file_size=128,
        document_category_id=db_seed["category_id"],
        status="draft",
        processing_mode="archive",
        classification_status=classification_status,
    )
    db.add(document)
    await db.flush()
    db.add(
        ClassificationReview(
            tenant_id=db_seed["tenant_id"],
            document_id=document.id,
            review_status=status,
        )
    )


@pytest.fixture
async def reviews(db_session, db_seed):
    tenant, unit, user = (
        db_seed["tenant_id"],
        db_seed["org_unit_id"],
        db_seed["user_id"],
    )
    # Counted: one import and two documents waiting for a decision. One document
    # is no longer « needs_review », so documents_needing_review misses it.
    await _import_review(db_session, tenant, user, unit)
    await _document_review(db_session, db_seed, classification_status="needs_review")
    await _document_review(db_session, db_seed, classification_status="pending")
    # Not counted: closed reviews.
    await _import_review(db_session, tenant, user, unit, status="resolved")
    await _document_review(
        db_session, db_seed, classification_status="classified", status="cancelled"
    )
    # Not counted: another institution's open review.
    other = uuid.uuid4()
    db_session.add(
        Tenant(
            id=other,
            name="Autre institution",
            short_name="AUTRE",
            domain=f"autre-{other}.gov.cm",
            is_active=True,
        )
    )
    await db_session.flush()
    other_unit = OrgUnit(
        id=uuid.uuid4(),
        tenant_id=other,
        code="AUTRE-DIR",
        name="Service AUTRE",
        level=1,
        is_active=True,
    )
    db_session.add(other_unit)
    await db_session.flush()
    await _import_review(db_session, other, user, other_unit.id)
    await db_session.commit()
    return {"tenant": tenant, "other": other}


async def _open_reviews(client) -> int:
    response = await client.get(f"{REPORTS}/document-activity")
    assert response.status_code == 200, response.text
    signals = response.json()["signals"]
    assert "open_reviews" in signals, signals
    return signals["open_reviews"]


@pytest.mark.asyncio
async def test_counter_equals_the_queue_the_badge_counts(client_as, reviews):
    async with client_as("tenant_admin", tenant_id=reviews["tenant"]) as client:
        queue = await client.get("/api/v1/classification-reviews")
        assert queue.status_code == 200, queue.text
        assert len(queue.json()) == 3
        assert await _open_reviews(client) == 3


@pytest.mark.asyncio
async def test_auditor_gets_the_number_without_reading_the_queue(client_as, reviews):
    async with client_as("auditor", tenant_id=reviews["tenant"]) as client:
        assert await _open_reviews(client) == 3
        queue = await client.get("/api/v1/classification-reviews")
        assert queue.status_code == 403, queue.text


@pytest.mark.asyncio
async def test_another_institution_counts_only_its_own(client_as, reviews):
    async with client_as("tenant_admin", tenant_id=reviews["other"]) as client:
        assert await _open_reviews(client) == 1


@pytest.fixture
async def second_unit(db_session, db_seed, reviews):
    """A sibling unit of the seeded one, with one import and one document."""
    unit = OrgUnit(
        id=uuid.uuid4(),
        tenant_id=db_seed["tenant_id"],
        code="SECOND-DIR",
        name="Service SECOND",
        level=1,
        is_active=True,
    )
    db_session.add(unit)
    await db_session.flush()
    await _import_review(db_session, db_seed["tenant_id"], db_seed["user_id"], unit.id)
    await _document_review(
        db_session, db_seed, classification_status="needs_review", unit=unit.id
    )
    await db_session.commit()
    return {
        "tenant": db_seed["tenant_id"],
        "seeded": db_seed["org_unit_id"],
        "second": unit.id,
    }


@pytest.mark.asyncio
async def test_manager_counts_only_the_reviews_of_their_unit(client_as, second_unit):
    tenant = second_unit["tenant"]
    async with client_as(
        "manager", tenant_id=tenant, org_unit_id=second_unit["seeded"]
    ) as client:
        assert await _open_reviews(client) == 3
    async with client_as(
        "manager", tenant_id=tenant, org_unit_id=second_unit["second"]
    ) as client:
        assert await _open_reviews(client) == 2


@pytest.mark.asyncio
@pytest.mark.parametrize("role", ["tenant_admin", "auditor"])
async def test_institution_roles_count_every_unit_or_the_one_they_aim_at(
    client_as, second_unit, role
):
    async with client_as(role, tenant_id=second_unit["tenant"]) as client:
        assert await _open_reviews(client) == 5
        response = await client.get(
            f"{REPORTS}/document-activity",
            params={"org_unit_id": str(second_unit["second"])},
        )
        assert response.status_code == 200, response.text
        assert response.json()["signals"]["open_reviews"] == 2
