"""The demo reset empties the bells of the demo tenants, and only theirs.

Recette rec10 (22/11): after `e2e_reset.sh demo`, MGR001, MINFI001 and MINFI002 still
had unread notifications, since notifications only reference the tenant and the user.
"""

import sys
import uuid
from pathlib import Path
from types import SimpleNamespace

import pytest
from sqlalchemy import func, select

from app.core.security import hash_password
from app.models.notification import Notification
from app.models.tenant import Tenant
from app.models.user import User

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

import seed_demo  # noqa: E402


async def _demo_tenant_user(db) -> tuple[uuid.UUID, uuid.UUID]:
    tenant = Tenant(
        id=uuid.uuid4(),
        name="Ministère de démonstration",
        short_name="DEMOMIN",
        domain=f"demo-{uuid.uuid4()}.gov.cm",
        is_active=True,
    )
    db.add(tenant)
    await db.flush()
    user = User(
        id=uuid.uuid4(),
        tenant_id=tenant.id,
        role_id=3,
        matricule="DEMO001",
        email="demo001@demomin.gov.cm",
        first_name="Agent",
        last_name="Demo",
        password_hash=hash_password("testpassword123"),
        is_active=True,
    )
    db.add(user)
    await db.flush()
    return tenant.id, user.id


def _notification(tenant_id, user_id, *, read=False) -> Notification:
    return Notification(
        tenant_id=tenant_id,
        user_id=user_id,
        event_type="WORKFLOW_ASSIGNED",
        message="Vous avez une nouvelle tâche",
        channel="in_app",
        is_read=read,
        meta_data={},
    )


async def _count(db, tenant_id) -> int:
    return await db.scalar(
        select(func.count(Notification.id)).where(Notification.tenant_id == tenant_id)
    )


@pytest.mark.asyncio
async def test_purge_empties_demo_bells_only(db_session, db_seed):
    demo_tenant, demo_user = await _demo_tenant_user(db_session)
    db_session.add_all(
        [
            _notification(demo_tenant, demo_user),
            _notification(demo_tenant, demo_user, read=True),
            _notification(db_seed["tenant_id"], db_seed["user_id"]),
        ]
    )
    await db_session.commit()

    demo = seed_demo.Demo(manifest={}, corpus=Path("."))
    demo.tenants = {"DEMOMIN": SimpleNamespace(id=demo_tenant)}

    first = await demo.purge(db_session)
    assert first["notifications"] == 2
    assert await _count(db_session, demo_tenant) == 0
    # Another institution keeps its notifications.
    assert await _count(db_session, db_seed["tenant_id"]) == 1

    # Replayable: a second reset deletes nothing more.
    second = await demo.purge(db_session)
    assert second["notifications"] == 0
    assert await _count(db_session, db_seed["tenant_id"]) == 1
