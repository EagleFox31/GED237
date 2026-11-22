"""The « vidéos » batch judges only its own "new task" notifications.

Contre-test Q (22/11): once #567 notifies the P8 slips of `demo`, a check reading every
notification of the tenant with a step_id would count them as left without an open step.
"""

import sys
import uuid
from datetime import datetime
from pathlib import Path
from types import SimpleNamespace

from app.models.notification import Notification

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

import seed_demo_videos as videos  # noqa: E402

CODES = ["DEMO-VID-FACT-01", "DEMO-VID-FACT-02"]


def _assigned(tenant_id, user_id, **meta) -> Notification:
    return Notification(
        tenant_id=tenant_id,
        user_id=user_id,
        event_type=videos.ASSIGNED,
        message="Vous avez une nouvelle tâche",
        channel="in_app",
        is_read=False,
        meta_data={
            "step_id": str(uuid.uuid4()),
            "document_id": str(uuid.uuid4()),
            **meta,
        },
    )


async def test_other_profiles_tasks_are_not_the_batch_s_to_count(db_session, db_seed):
    tenant, user = db_seed["tenant_id"], db_seed["user_id"]
    # Two P8 slips, notified with a step and a document, as an ASSIGNED event may carry them.
    db_session.add_all([_assigned(tenant, user), _assigned(tenant, user)])
    await db_session.commit()

    errors = await videos._notification_errors(
        db_session, SimpleNamespace(id=tenant), [], CODES
    )

    assert errors == []


async def test_a_batch_task_left_by_an_earlier_reset_is_still_reported(
    db_session, db_seed
):
    tenant, user = db_seed["tenant_id"], db_seed["user_id"]
    db_session.add(_assigned(tenant, user, **{videos.SEED_KEY: CODES[0]}))
    await db_session.commit()

    errors = await videos._notification_errors(
        db_session, SimpleNamespace(id=tenant), [], CODES
    )

    assert errors == ["notifications without an open step: 1"]


async def test_the_open_step_of_the_batch_is_matched_to_its_notification(
    db_session, db_seed
):
    tenant, user = db_seed["tenant_id"], db_seed["user_id"]
    when = datetime(2026, 11, 20, 9, 0)
    notification = _assigned(tenant, user, **{videos.SEED_KEY: CODES[1]})
    db_session.add(notification)
    await db_session.flush()
    notification.created_at = when
    await db_session.commit()
    step = SimpleNamespace(
        id=uuid.UUID(notification.meta_data["step_id"]),
        status="current",
        assigned_to=user,
        updated_at=when,
    )

    errors = await videos._notification_errors(
        db_session, SimpleNamespace(id=tenant), [step], CODES
    )

    assert errors == []
