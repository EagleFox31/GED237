"""REC-05: the Spaces filters (domains, activities) are readable by every role
that can browse the spaces, without opening the classification rules.

SC-LEC-02: a manager browses service > domain > activity > year. Before the fix,
both GET routes required ``classification_rules:read``, which only the admins
hold, so the filters were empty for manager, collaborator, reader and auditor.
"""

import uuid

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.classification_activity import ClassificationActivity
from app.models.classification_domain import ClassificationDomain
from app.models.tenant import Tenant

BASE = "/api/v1/classification-rules"
SPACE_READERS = ["manager", "collaborator", "reader", "auditor"]
RULE_ADMINS = ["tenant_admin", "unit_admin"]


async def _seed_taxonomy(db_session: AsyncSession, tenant_id) -> dict:
    """Active and inactive entries in the user's tenant, one active in another tenant."""
    foreign_tenant_id = uuid.uuid4()
    db_session.add(
        Tenant(
            id=foreign_tenant_id,
            name="Foreign Ministry",
            short_name="FOREIGN",
            domain=f"foreign-{foreign_tenant_id}.gov.cm",
            is_active=True,
        )
    )
    await db_session.flush()

    def domain(tenant, code, active=True):
        row = ClassificationDomain(
            tenant_id=tenant, code=code, name=code, is_active=active
        )
        db_session.add(row)
        return row

    rh = domain(tenant_id, "rh")
    old = domain(tenant_id, "ancien", active=False)
    foreign = domain(foreign_tenant_id, "etranger")
    await db_session.flush()

    for tenant, dom, code, active in (
        (tenant_id, rh, "paie", True),
        (tenant_id, rh, "archive", False),
        (foreign_tenant_id, foreign, "etrangere", True),
    ):
        db_session.add(
            ClassificationActivity(
                tenant_id=tenant,
                domain_id=dom.id,
                code=code,
                name=code,
                is_active=active,
            )
        )
    await db_session.commit()
    return {"rh": rh, "old": old}


def _codes(response) -> set[str]:
    assert response.status_code == 200, response.text
    return {row["code"] for row in response.json()}


@pytest.mark.asyncio
@pytest.mark.parametrize("role", SPACE_READERS)
async def test_space_readers_read_active_taxonomy_of_their_tenant(
    role, client_as, db_seed, db_session: AsyncSession
):
    await _seed_taxonomy(db_session, db_seed["tenant_id"])
    async with client_as(
        role, tenant_id=db_seed["tenant_id"], org_unit_id=db_seed["org_unit_id"]
    ) as client:
        assert _codes(await client.get(f"{BASE}/domains")) == {"rh"}
        assert _codes(await client.get(f"{BASE}/activities")) == {"paie"}


@pytest.mark.asyncio
@pytest.mark.parametrize("role", SPACE_READERS)
async def test_space_readers_get_neither_inactive_entries_nor_rules(
    role, client_as, db_seed, db_session: AsyncSession
):
    seeded = await _seed_taxonomy(db_session, db_seed["tenant_id"])
    async with client_as(
        role, tenant_id=db_seed["tenant_id"], org_unit_id=db_seed["org_unit_id"]
    ) as client:
        for path in (
            f"{BASE}/domains?include_inactive=true",
            f"{BASE}/activities?include_inactive=true",
            f"{BASE}/rules",
            f"{BASE}/rules/export",
        ):
            response = await client.get(path)
            assert response.status_code == 403, f"{path}: {response.status_code}"

        writes = (
            client.post(f"{BASE}/domains", json={"code": "x", "name": "X"}),
            client.patch(f"{BASE}/domains/{seeded['rh'].id}", json={"name": "Y"}),
            client.delete(f"{BASE}/domains/{seeded['rh'].id}"),
            client.post(
                f"{BASE}/activities",
                json={"domain_id": str(seeded["rh"].id), "code": "x", "name": "X"},
            ),
        )
        for call in writes:
            response = await call
            assert response.status_code == 403, response.text


@pytest.mark.asyncio
@pytest.mark.parametrize("role", RULE_ADMINS)
async def test_rule_admins_still_read_inactive_entries(
    role, client_as, db_seed, db_session: AsyncSession
):
    await _seed_taxonomy(db_session, db_seed["tenant_id"])
    async with client_as(
        role, tenant_id=db_seed["tenant_id"], org_unit_id=db_seed["org_unit_id"]
    ) as client:
        assert _codes(await client.get(f"{BASE}/domains")) == {"rh"}
        assert _codes(await client.get(f"{BASE}/domains?include_inactive=true")) == {
            "rh",
            "ancien",
        }
        assert _codes(await client.get(f"{BASE}/activities?include_inactive=true")) == {
            "paie",
            "archive",
        }


@pytest.mark.asyncio
async def test_tenant_admin_still_writes_the_taxonomy(client_as, db_seed):
    async with client_as(
        "tenant_admin",
        tenant_id=db_seed["tenant_id"],
        org_unit_id=db_seed["org_unit_id"],
    ) as client:
        created = await client.post(
            f"{BASE}/domains", json={"code": "rec05", "name": "REC-05"}
        )
        assert created.status_code == 201, created.text


async def _seed_active_activity_under_inactive_domain(
    db_session: AsyncSession, tenant_id
) -> ClassificationDomain:
    """REC-05 (recette Q): deactivating a domain leaves its activities active."""
    closed = ClassificationDomain(
        tenant_id=tenant_id, code="ferme", name="ferme", is_active=False
    )
    db_session.add(closed)
    await db_session.flush()
    db_session.add(
        ClassificationActivity(
            tenant_id=tenant_id,
            domain_id=closed.id,
            code="orpheline",
            name="orpheline",
            is_active=True,
        )
    )
    await db_session.commit()
    return closed


@pytest.mark.asyncio
@pytest.mark.parametrize("role", SPACE_READERS + RULE_ADMINS)
async def test_active_activity_of_an_inactive_domain_is_not_listed(
    role, client_as, db_seed, db_session: AsyncSession
):
    await _seed_taxonomy(db_session, db_seed["tenant_id"])
    closed = await _seed_active_activity_under_inactive_domain(
        db_session, db_seed["tenant_id"]
    )
    async with client_as(
        role, tenant_id=db_seed["tenant_id"], org_unit_id=db_seed["org_unit_id"]
    ) as client:
        assert _codes(await client.get(f"{BASE}/activities")) == {"paie"}
        assert (
            _codes(await client.get(f"{BASE}/activities?domain_id={closed.id}"))
            == set()
        )


@pytest.mark.asyncio
@pytest.mark.parametrize("role", RULE_ADMINS)
async def test_rule_admins_still_see_activities_of_inactive_domains(
    role, client_as, db_seed, db_session: AsyncSession
):
    await _seed_taxonomy(db_session, db_seed["tenant_id"])
    closed = await _seed_active_activity_under_inactive_domain(
        db_session, db_seed["tenant_id"]
    )
    async with client_as(
        role, tenant_id=db_seed["tenant_id"], org_unit_id=db_seed["org_unit_id"]
    ) as client:
        assert _codes(await client.get(f"{BASE}/activities?include_inactive=true")) == {
            "paie",
            "archive",
            "orpheline",
        }
        assert _codes(
            await client.get(
                f"{BASE}/activities?domain_id={closed.id}&include_inactive=true"
            )
        ) == {"orpheline"}
