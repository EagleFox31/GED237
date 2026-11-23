"""REC-05 (recette Q, accepted by the PO for V1.0): a deactivated domain or activity
is no longer a classification target.

Deactivating a domain leaves its rules and activities active. Before the fix, an
active rule that pointed to it still classified new documents into a space the
users can no longer see, and the review suggestions inherited it.
"""

import uuid

import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.models.classification_activity import ClassificationActivity
from app.models.classification_domain import ClassificationDomain
from app.models.classification_rule import ClassificationRule
from app.models.document import Document
from app.services.classification_rule_engine import ClassificationRuleEngine

SIMULATE = "/api/v1/classification-rules/simulate"


def _sessions(test_engine):
    return async_sessionmaker(test_engine, class_=AsyncSession, expire_on_commit=False)


async def _taxonomy(test_engine, db_seed) -> dict:
    """An active domain, an inactive one, each with an active activity, plus an
    inactive activity under the active domain."""
    tenant_id = db_seed["tenant_id"]
    async with _sessions(test_engine)() as session:
        domains = {
            key: ClassificationDomain(
                tenant_id=tenant_id, code=key, name=key, is_active=active
            )
            for key, active in (("ouvert", True), ("ferme", False))
        }
        session.add_all(domains.values())
        await session.flush()
        activities = {
            key: ClassificationActivity(
                tenant_id=tenant_id,
                domain_id=domains[domain].id,
                code=key,
                name=key,
                is_active=active,
            )
            for key, domain, active in (
                ("courante", "ouvert", True),
                ("retiree", "ouvert", False),
                ("orpheline", "ferme", True),
            )
        }
        session.add_all(activities.values())
        await session.commit()
        return {
            **{key: row.id for key, row in domains.items()},
            **{key: row.id for key, row in activities.items()},
        }


async def _rule(test_engine, db_seed, *, code, priority, domain_id, activity_id):
    async with _sessions(test_engine)() as session:
        session.add(
            ClassificationRule(
                tenant_id=db_seed["tenant_id"],
                code=code,
                name=code,
                priority=priority,
                is_active=True,
                source_scope="service",
                source_org_unit_id=db_seed["org_unit_id"],
                target_scope="service",
                target_org_unit_id=db_seed["org_unit_id"],
                domain_id=domain_id,
                activity_id=activity_id,
                year_strategy="current",
            )
        )
        await session.commit()


def _simulation(db_seed) -> dict:
    return {
        "document_category_id": str(db_seed["category_id"]),
        "source_scope": "service",
        "source_org_unit_id": str(db_seed["org_unit_id"]),
        "filename": "note_service.pdf",
        "mime_type": "application/pdf",
    }


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("domain", "activity"),
    [("ferme", "orpheline"), ("ouvert", "retiree")],
    ids=["inactive-domain", "inactive-activity"],
)
async def test_rule_to_an_inactive_target_is_skipped_for_the_next_one(
    domain, activity, admin_client: AsyncClient, test_engine, db_seed
):
    ids = await _taxonomy(test_engine, db_seed)
    await _rule(
        test_engine,
        db_seed,
        code="vers-inactif",
        priority=10,
        domain_id=ids[domain],
        activity_id=ids[activity],
    )
    await _rule(
        test_engine,
        db_seed,
        code="vers-actif",
        priority=20,
        domain_id=ids["ouvert"],
        activity_id=ids["courante"],
    )

    response = await admin_client.post(SIMULATE, json=_simulation(db_seed))

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["status"] == "classified"
    assert body["classification_domain_id"] == str(ids["ouvert"])
    assert body["classification_activity_id"] == str(ids["courante"])
    skipped = next(d for d in body["diagnostics"] if d["rule_code"] == "vers-inactif")
    assert skipped["matched"] is False
    target = next(c for c in skipped["checks"] if c["key"] == "target_taxonomy")
    assert target["passed"] is False
    assert "désactivé" in target["detail"]  # domaine désactivé, activité désactivée


@pytest.mark.asyncio
async def test_only_rule_to_an_inactive_domain_leaves_the_document_unclassified(
    admin_client: AsyncClient, test_engine, db_seed
):
    ids = await _taxonomy(test_engine, db_seed)
    await _rule(
        test_engine,
        db_seed,
        code="vers-inactif",
        priority=10,
        domain_id=ids["ferme"],
        activity_id=ids["orpheline"],
    )

    response = await admin_client.post(SIMULATE, json=_simulation(db_seed))

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "no_rule"


@pytest.mark.asyncio
async def test_upload_is_not_classified_into_an_inactive_domain(test_engine, db_seed):
    ids = await _taxonomy(test_engine, db_seed)
    await _rule(
        test_engine,
        db_seed,
        code="vers-inactif",
        priority=10,
        domain_id=ids["ferme"],
        activity_id=ids["orpheline"],
    )
    await _rule(
        test_engine,
        db_seed,
        code="vers-actif",
        priority=20,
        domain_id=ids["ouvert"],
        activity_id=ids["courante"],
    )
    document_id = uuid.uuid4()
    async with _sessions(test_engine)() as session:
        session.add(
            Document(
                id=document_id,
                tenant_id=db_seed["tenant_id"],
                org_unit_id=db_seed["org_unit_id"],
                owner_id=db_seed["user_id"],
                title="note_service",
                file_path="tenant/unit/note_service.pdf",
                file_type="pdf",
                mime_type="application/pdf",
                file_size=128,
                document_category_id=db_seed["category_id"],
                status="draft",
                processing_mode="archive",
            )
        )
        await session.commit()

    async with _sessions(test_engine)() as session:
        document = await session.get(Document, document_id)
        await ClassificationRuleEngine(session).classify_document(
            document=document,
            source_scope="service",
            source_user_id=db_seed["user_id"],
            filename="note_service.pdf",
            mime_type="application/pdf",
        )
        await session.commit()

    async with _sessions(test_engine)() as session:
        document = await session.get(Document, document_id)
        assert document.classification_domain_id == ids["ouvert"]
        assert document.classification_activity_id == ids["courante"]


@pytest.mark.asyncio
async def test_rule_without_domain_still_applies(
    admin_client: AsyncClient, test_engine, db_seed
):
    await _rule(
        test_engine,
        db_seed,
        code="sans-domaine",
        priority=10,
        domain_id=None,
        activity_id=None,
    )

    response = await admin_client.post(SIMULATE, json=_simulation(db_seed))

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "classified"


async def _draft_document(test_engine, db_seed) -> uuid.UUID:
    document_id = uuid.uuid4()
    async with _sessions(test_engine)() as session:
        session.add(
            Document(
                id=document_id,
                tenant_id=db_seed["tenant_id"],
                org_unit_id=db_seed["org_unit_id"],
                owner_id=db_seed["user_id"],
                title="courrier",
                file_path="tenant/unit/courrier.pdf",
                file_type="pdf",
                mime_type="application/pdf",
                file_size=128,
                document_category_id=db_seed["category_id"],
                status="draft",
                processing_mode="archive",
            )
        )
        await session.commit()
    return document_id


@pytest.mark.asyncio
async def test_manual_classification_refuses_an_activity_of_an_inactive_domain(
    admin_client: AsyncClient, test_engine, db_seed
):
    ids = await _taxonomy(test_engine, db_seed)
    document_id = await _draft_document(test_engine, db_seed)

    response = await admin_client.patch(
        f"/api/v1/documents/{document_id}",
        json={
            "classification_activity_id": str(ids["orpheline"]),
            "classification_status": "pending",
        },
    )

    assert response.status_code == 400, response.text
    assert response.json()["detail"] == (
        "Classification activity belongs to a deactivated domain."
    )
    async with _sessions(test_engine)() as session:
        document = await session.get(Document, document_id)
        assert document.classification_activity_id is None


@pytest.mark.asyncio
async def test_manual_classification_accepts_an_activity_of_an_active_domain(
    admin_client: AsyncClient, test_engine, db_seed
):
    ids = await _taxonomy(test_engine, db_seed)
    document_id = await _draft_document(test_engine, db_seed)

    response = await admin_client.patch(
        f"/api/v1/documents/{document_id}",
        json={
            "classification_domain_id": str(ids["ouvert"]),
            "classification_activity_id": str(ids["courante"]),
            "classification_status": "pending",
        },
    )

    assert response.status_code == 200, response.text
    async with _sessions(test_engine)() as session:
        document = await session.get(Document, document_id)
        assert document.classification_activity_id == ids["courante"]
