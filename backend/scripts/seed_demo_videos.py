"""
Load the « vidéos » batch: invoices that went through a validation circuit over several weeks,
and letters with no circuit (``"circuit": false``), dated on an absolute ``date``.

The manifest (frontend/e2e/data/demo-videos-manifest.json, profile ``demo-videos``) has the
seed-manifest schema plus a ``story`` per document. For each document missing from the database:

1. the e2e seeder creates it (category, circuit and routing rule are reference rows, key = code),
   routing through the real use case, without the "new task" notification, which would be dated now;
2. each action of the story goes through the parafeur's own use case
   (``SubmitWorkflowActionUseCase``), as the assignee of the current step;
3. the rows the batch wrote are then dated from the story, and only those:
   documents, document_versions, document_routing_decisions, workflow_steps, workflow_actions and
   the audit_logs rows of those documents. No product code is involved;
4. each step left open is announced to its assignee by the application's own listener
   (``on_workflow_assigned``, in-app notification, unread), once per step, dated when the step
   became current: the bell rings on the first screen.

Last, the batch is checked against ``expected``: counts, statuses, open steps per assignee, steps
open for more than 5 days, dates (document ≤ steps ≤ actions = audit, nothing left at "now") and
one notification per open step, none for a closed or vanished step.

Run after ``e2e_reset.sh demo`` (which empties the documents, hence recreates this batch):

    python scripts/seed_demo_videos.py --manifest /e2e-data/demo-videos-manifest.json

A second run on a loaded database creates nothing and runs the check again.
"""

from __future__ import annotations

import argparse
import asyncio
import os
import sys
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta, timezone
from typing import Any

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.dirname(__file__))

from sqlalchemy import select, update  # noqa: E402

from app.core.database import AsyncSessionLocal  # noqa: E402
from app.models.audit import AuditLog  # noqa: E402
from app.models.document import Document  # noqa: E402
from app.models.document_version import DocumentVersion  # noqa: E402
from app.models.notification import Notification  # noqa: E402
from app.models.routing_audit import DocumentRoutingDecision  # noqa: E402
from app.models.tenant import Tenant  # noqa: E402
from app.models.user import User  # noqa: E402
from app.models.workflow import OutcomeType, WorkflowAction, WorkflowStep  # noqa: E402
from app.schemas.workflow import WorkflowActionCreate  # noqa: E402
from app.services.gedrules_service import ApplyRoutingRulesToDocumentUseCase  # noqa: E402
from app.services.notifications.listeners import on_workflow_assigned  # noqa: E402
from app.services.workflow_service import (  # noqa: E402
    SubmitWorkflowActionUseCase,
    WorkflowActionPolicy,
)
from seed_e2e import ManifestError, Seeder, load_manifest  # noqa: E402

PROFILE = "demo-videos"
# Yaoundé time (UTC+1, no daylight saving): the story's "time" is what a user would read.
LOCAL = timezone(timedelta(hours=1))
# Routing follows the upload within the minute.
ROUTING_DELAY = timedelta(minutes=1)
# Nothing of the batch may be dated closer to the run than this: it proves no "now" is left.
PAST_MARGIN = timedelta(hours=1)
OPEN_STEP_STATUSES = ("current", "pending", "pending_assignment")
ASSIGNED = "WORKFLOW_ASSIGNED"
# The seed's key on a document (extra_data), repeated in the batch's notifications (meta_data).
SEED_KEY = "e2e_seed"
OUTCOMES = {"accepted": OutcomeType.accepted, "rejected": OutcomeType.rejected}


# ── timeline (pure) ─────────────────────────────────────────────────────────
@dataclass(frozen=True)
class Timeline:
    submitted: datetime  # aware, UTC
    actions: tuple[datetime, ...]  # aware, UTC, one per story action

    @property
    def last(self) -> datetime:
        return self.actions[-1] if self.actions else self.submitted + ROUTING_DELAY


def has_circuit(story: dict) -> bool:
    """A story goes through a circuit unless it says otherwise (``"circuit": false``)."""
    return story.get("circuit", True) is not False


def timeline(story: dict, now: datetime) -> Timeline:
    """Dates of a story: an absolute local ``date``, or ``daysAgo`` the local day of ``now``."""
    hour, minute = (int(part) for part in story["time"].split(":"))
    if "date" in story:
        day = date.fromisoformat(story["date"])
    else:
        day = now.astimezone(LOCAL).date() - timedelta(days=story["daysAgo"])
    submitted = datetime.combine(day, time(hour, minute), LOCAL).astimezone(
        timezone.utc
    )
    moments, current = [], submitted + ROUTING_DELAY
    for action in story.get("actions", []):
        current = current + timedelta(hours=action["afterHours"])
        moments.append(current)
    return Timeline(submitted=submitted, actions=tuple(moments))


def check_stories(manifest: dict, now: datetime) -> None:
    """Every story must end in the past, whatever the hour of the run, and stop at a decision."""
    for item in manifest["documents"]:
        story = item["story"]
        actions = story.get("actions", [])
        if ("date" in story) == ("daysAgo" in story):
            raise ManifestError(
                f"{item['code']}: story needs date or daysAgo, not both"
            )
        if not has_circuit(story) and actions:
            raise ManifestError(f"{item['code']}: no action without a circuit")
        if any(a["outcome"] not in OUTCOMES for a in actions):
            raise ManifestError(
                f"{item['code']}: outcome must be one of {sorted(OUTCOMES)}"
            )
        if any(a["outcome"] == "rejected" for a in actions[:-1]):
            raise ManifestError(f"{item['code']}: no action after a rejection")
        if timeline(story, now).last > now - PAST_MARGIN:
            raise ManifestError(
                f"{item['code']}: story ends less than {PAST_MARGIN} ago"
            )


def _naive(moment: datetime) -> datetime:
    """UTC without zone, for the TIMESTAMP columns (written with utcnow() by the product)."""
    return moment.astimezone(timezone.utc).replace(tzinfo=None)


# ── side effects the batch must not have ────────────────────────────────────
class _Silent:
    """Event dispatcher that drops events: notifications would be dated now."""

    async def dispatch(self, *_args: Any, **_kwargs: Any) -> None:
        return None


async def _route_quietly(db, document_id) -> None:
    document = await db.get(Document, document_id)
    routed, message = await ApplyRoutingRulesToDocumentUseCase(db).execute(document)
    if not routed:
        raise ManifestError(f"document {document.title!r} not routed: {message}")
    await db.commit()


async def _route_none(db, document_id) -> None:
    """The same use case as the upload: a document without a circuit must stay unrouted."""
    document = await db.get(Document, document_id)
    routed, _ = await ApplyRoutingRulesToDocumentUseCase(db).execute(document)
    if routed:
        raise ManifestError(f"document {document.title!r} routed, story has no circuit")
    await db.commit()


async def _notification_of(db, code: str, step_id) -> Notification | None:
    return (
        await db.execute(
            select(Notification)
            .where(
                Notification.event_type == ASSIGNED,
                Notification.meta_data[SEED_KEY].astext == code,
                Notification.meta_data["step_id"].astext == str(step_id),
            )
            .execution_options(populate_existing=True)
        )
    ).scalar_one_or_none()


# ── loader ──────────────────────────────────────────────────────────────────
class VideoBatch:
    def __init__(self, db, tenant: Tenant, manifest: dict, now: datetime):
        self.db = db
        self.manifest = manifest
        self.now = now
        self.seeder = Seeder(db, tenant)
        self.seeder.route = _route_quietly
        self.tenant = tenant

    async def load(self) -> None:
        await self.seeder.categories(self.manifest.get("categories", []))
        await self.seeder.workflows(self.manifest.get("workflows", []))
        await self.db.commit()
        for item in self.manifest["documents"]:
            if await self._document(item["code"]) is not None:
                self.seeder._log("unchanged", f"document {item['code']}")
                continue
            self.seeder.route = (
                _route_quietly if has_circuit(item["story"]) else _route_none
            )
            await self.seeder.documents([item])
            document = await self._document(item["code"])
            await self._play(document, item["story"])
            await self._backdate(document, timeline(item["story"], self.now))
        # Every run, unchanged documents included: a run stopped before this point is completed.
        for item in self.manifest["documents"]:
            await self._announce(await self._document(item["code"]))

    async def _announce(self, document: Document) -> None:
        """The "new task" notification of each current step, as the application sends it."""
        code = document.extra_data[SEED_KEY]
        for step in await self._steps(document.id):
            if step.status != "current" or step.assigned_to is None:
                continue
            if await _notification_of(self.db, code, step.id) is not None:
                self.seeder._log("unchanged", f"notification {document.title!r}")
                continue
            # The application's payload (gedrules_listeners._announce_first_step), plus the
            # document, so the bell opens it, the step, and the document's code: the batch owns
            # only the notifications that carry one of its codes.
            await on_workflow_assigned(
                {
                    "user_id": str(step.assigned_to),
                    "tenant_id": str(document.tenant_id),
                    "document_title": document.title,
                    "step_name": step.label,
                    "document_id": str(document.id),
                    "step_id": str(step.id),
                    SEED_KEY: code,
                }
            )
            notification = await _notification_of(self.db, code, step.id)
            if notification is None:
                raise ManifestError(f"{document.title!r}: notification not saved")
            # A step's last write is the moment it became current (_backdate).
            await self.db.execute(
                update(Notification)
                .where(Notification.id == notification.id)
                .values(created_at=step.updated_at, updated_at=step.updated_at)
            )
            await self.db.commit()
            self.seeder._log("created", f"notification {document.title!r}")

    async def _document(self, code: str) -> Document | None:
        return (
            await self.db.execute(
                select(Document).where(
                    Document.tenant_id == self.tenant.id,
                    Document.extra_data[SEED_KEY].astext == code,
                )
            )
        ).scalar_one_or_none()

    async def _steps(self, document_id) -> list[WorkflowStep]:
        return list(
            (
                await self.db.execute(
                    select(WorkflowStep)
                    .where(WorkflowStep.document_id == document_id)
                    .order_by(WorkflowStep.step_order)
                    .execution_options(populate_existing=True)
                )
            ).scalars()
        )

    async def _play(self, document: Document, story: dict) -> None:
        use_case = SubmitWorkflowActionUseCase(
            policy=WorkflowActionPolicy(), event_dispatcher=_Silent()
        )
        for action in story.get("actions", []):
            step = next(
                (s for s in await self._steps(document.id) if s.status == "current"),
                None,
            )
            if step is None or step.assigned_to is None:
                raise ManifestError(f"{document.title!r}: no assigned step to act on")
            actor = await self.db.get(User, step.assigned_to)
            await self.db.refresh(document)
            await use_case.execute(
                step_id=step.id,
                action=WorkflowActionCreate(
                    action_type=step.expected_action_type,
                    outcome=OUTCOMES[action["outcome"]],
                    document_version_id=document.current_version_id,
                    comment=action.get("comment"),
                ),
                actor=actor,
                db=self.db,
            )

    async def _backdate(self, document: Document, line: Timeline) -> None:
        """Date the rows this document's story wrote; every write names its document."""
        db, submitted = self.db, _naive(line.submitted)
        routed = _naive(line.submitted + ROUTING_DELAY)
        await db.execute(
            update(Document)
            .where(Document.id == document.id)
            .values(created_at=submitted, updated_at=_naive(line.last))
        )
        await db.execute(
            update(DocumentVersion)
            .where(DocumentVersion.document_id == document.id)
            .values(uploaded_at=line.submitted)
        )
        await db.execute(
            update(DocumentRoutingDecision)
            .where(DocumentRoutingDecision.document_id == document.id)
            .values(created_at=routed, updated_at=routed)
        )
        steps = await self._steps(document.id)
        actions = {
            a.workflow_step_id: a
            for a in (
                await db.execute(
                    select(WorkflowAction).where(
                        WorkflowAction.workflow_step_id.in_([s.id for s in steps])
                    )
                )
            ).scalars()
        }
        acted = [s for s in steps if s.id in actions]
        if len(acted) != len(line.actions):
            raise ManifestError(
                f"{document.title!r}: {len(acted)} actions, story has {len(line.actions)}"
            )
        for step, moment in zip(acted, line.actions):
            done = _naive(moment)
            await db.execute(
                update(WorkflowStep)
                .where(WorkflowStep.id == step.id)
                .values(created_at=routed, updated_at=done, completed_at=done)
            )
            await db.execute(
                update(WorkflowAction)
                .where(WorkflowAction.id == actions[step.id].id)
                .values(performed_at=moment, created_at=done, updated_at=done)
            )
            await db.execute(
                update(AuditLog)
                .where(
                    AuditLog.record_id == document.id,
                    AuditLog.new_data["step_id"].astext == str(step.id),
                )
                .values(created_at=done)
            )
        # Steps not acted on: opened at routing, last touched by the previous action.
        touched = _naive(line.actions[-1]) if line.actions else routed
        for step in steps:
            if step.id not in actions:
                await db.execute(
                    update(WorkflowStep)
                    .where(WorkflowStep.id == step.id)
                    .values(created_at=routed, updated_at=touched)
                )
        await db.commit()


# ── check ───────────────────────────────────────────────────────────────────
async def verify(db, tenant: Tenant, manifest: dict, now: datetime) -> list[str]:
    """Differences between the database and ``expected``; empty when the batch is right."""
    expected, errors = manifest["expected"], []
    codes = [item["code"] for item in manifest["documents"]]
    documents = list(
        (
            await db.execute(
                select(Document).where(
                    Document.tenant_id == tenant.id,
                    Document.deleted_at.is_(None),
                    Document.extra_data[SEED_KEY].astext.in_(codes),
                )
            )
        ).scalars()
    )
    if len(documents) != expected["documents"]:
        errors.append(f"documents: {len(documents)} != {expected['documents']}")
    statuses: dict[str, int] = {}
    for document in documents:
        statuses[document.status] = statuses.get(document.status, 0) + 1
    if statuses != expected["byStatus"]:
        errors.append(f"statuses: {statuses} != {expected['byStatus']}")
    # The demo rules « Factures » and « Courrier entrant » file them: none may add to the
    # reviews counted by `demo`.
    unfiled = [d.title for d in documents if d.classification_status != "classified"]
    if unfiled:
        errors.append(f"not classified: {unfiled}")

    ids = [d.id for d in documents]
    steps = list(
        (
            await db.execute(
                select(WorkflowStep).where(WorkflowStep.document_id.in_(ids))
            )
        ).scalars()
    )
    matricules = {
        u.id: u.matricule
        for u in (
            await db.execute(
                select(User).where(User.id.in_({s.assigned_to for s in steps}))
            )
        ).scalars()
    }
    open_steps: dict[str, int] = {}
    for step in steps:
        if step.status == "current":
            who = matricules.get(step.assigned_to, "?")
            open_steps[who] = open_steps.get(who, 0) + 1
    if open_steps != expected["openSteps"]:
        errors.append(f"open steps: {open_steps} != {expected['openSteps']}")
    # Same rule as the reports: an open step created more than N days ago.
    threshold = _naive(now) - timedelta(days=expected["delayedOverDays"])
    delayed = {
        s.document_id
        for s in steps
        if s.status in OPEN_STEP_STATUSES and s.created_at < threshold
    }
    if len(delayed) != expected["delayed"]:
        errors.append(f"delayed: {len(delayed)} != {expected['delayed']}")

    circuits = {
        item["code"]: has_circuit(item["story"]) for item in manifest["documents"]
    }
    errors += await _date_errors(
        db, documents, steps, _naive(now - PAST_MARGIN), circuits
    )
    errors += await _notification_errors(db, tenant, steps, codes)
    return errors


async def _notification_errors(
    db, tenant: Tenant, steps, codes: list[str]
) -> list[str]:
    """One unread "new task" per current step, dated when it became current; no other one.

    Only the batch's notifications (one of its codes) are judged: another profile's tasks,
    such as the P8 slips of `demo`, are not this batch's to count.
    """
    errors: list[str] = []
    notifications = list(
        (
            await db.execute(
                select(Notification).where(
                    Notification.tenant_id == tenant.id,
                    Notification.event_type == ASSIGNED,
                    Notification.meta_data[SEED_KEY].astext.in_(codes),
                )
            )
        ).scalars()
    )
    by_step: dict[str, list[Notification]] = {}
    for notification in notifications:
        by_step.setdefault(str(notification.meta_data.get("step_id")), []).append(
            notification
        )
    current = {str(s.id): s for s in steps if s.status == "current"}
    for step_id, step in current.items():
        found = by_step.get(step_id, [])
        if len(found) != 1:
            errors.append(f"step {step_id}: {len(found)} notifications, 1 expected")
            continue
        notification = found[0]
        if notification.user_id != step.assigned_to or notification.is_read:
            errors.append(f"step {step_id}: notification not unread for the assignee")
        if notification.created_at != step.updated_at:
            errors.append(
                f"step {step_id}: notified {notification.created_at}, current since {step.updated_at}"
            )
    # A closed step, or one a reset deleted, must not leave a task in the bell.
    stray = set(by_step) - set(current)
    if stray:
        errors.append(f"notifications without an open step: {len(stray)}")
    return errors


async def _date_errors(
    db, documents, steps, latest: datetime, circuits: dict[str, bool]
) -> list[str]:
    errors: list[str] = []
    ids = [d.id for d in documents]
    versions = (
        await db.execute(
            select(DocumentVersion).where(DocumentVersion.document_id.in_(ids))
        )
    ).scalars()
    uploaded = {v.document_id: _naive(v.uploaded_at) for v in versions}
    actions = {
        a.workflow_step_id: a
        for a in (
            await db.execute(
                select(WorkflowAction).where(
                    WorkflowAction.workflow_step_id.in_([s.id for s in steps])
                )
            )
        ).scalars()
    }
    audits = list(
        (
            await db.execute(
                select(AuditLog).where(
                    AuditLog.table_name == "documents", AuditLog.record_id.in_(ids)
                )
            )
        ).scalars()
    )
    audit_by_step = {(a.new_data or {}).get("step_id"): a for a in audits}
    by_document: dict[Any, list[WorkflowStep]] = {}
    for step in steps:
        by_document.setdefault(step.document_id, []).append(step)

    for document in documents:
        label, created = document.title, document.created_at
        if created > latest or document.updated_at > latest:
            errors.append(f"{label}: document dated after {latest}")
        if uploaded.get(document.id) != created:
            errors.append(
                f"{label}: version uploaded {uploaded.get(document.id)}, document {created}"
            )
        own_steps = by_document.get(document.id, [])
        if bool(own_steps) != circuits.get(document.extra_data.get(SEED_KEY), True):
            errors.append(
                f"{label}: circuit {'found' if own_steps else 'missing'}, story says otherwise"
            )
        for step in own_steps:
            if step.created_at < created or step.updated_at > latest:
                errors.append(
                    f"{label}: step {step.step_order} outside [{created}, {latest}]"
                )
            action = actions.get(step.id)
            if action is None:
                if step.completed_at is not None:
                    errors.append(
                        f"{label}: step {step.step_order} completed without action"
                    )
                continue
            done = step.completed_at
            audit = audit_by_step.get(str(step.id))
            if done is None or not (step.created_at < done <= latest):
                errors.append(f"{label}: step {step.step_order} completed at {done}")
            if _naive(action.performed_at) != done:
                errors.append(f"{label}: action {action.performed_at} != step {done}")
            if audit is None or audit.created_at != done:
                errors.append(f"{label}: audit of step {step.step_order} not at {done}")
    if len(audits) != len(actions):
        errors.append(f"audit rows: {len(audits)} for {len(actions)} actions")
    return errors


# ── entry point ─────────────────────────────────────────────────────────────
async def run(manifest: dict) -> list[str]:
    now = datetime.now(timezone.utc)
    check_stories(manifest, now)
    async with AsyncSessionLocal() as db:
        tenant = (
            await db.execute(
                select(Tenant).where(Tenant.short_name == manifest["tenant"])
            )
        ).scalar_one_or_none()
        if tenant is None:
            raise ManifestError(
                f"tenant {manifest['tenant']!r} not found: run e2e_reset.sh demo first"
            )
        batch = VideoBatch(db, tenant, manifest, now)
        await batch.load()
        print(
            "  "
            + ", ".join(
                f"{batch.seeder.stats[k]} {k}"
                for k in ("created", "updated", "unchanged")
            )
        )
        return await verify(db, tenant, manifest, now)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--manifest", required=True)
    args = parser.parse_args()
    print(f"=== Videos batch: {args.manifest} ===")
    try:
        errors = asyncio.run(run(load_manifest(args.manifest, PROFILE)))
    except ManifestError as exc:
        print(f"[ERROR] {exc}", file=sys.stderr)
        return 1
    for error in errors:
        print(f"[MISMATCH] {error}", file=sys.stderr)
    if errors:
        return 1
    print("=== Videos batch matches expected ===")
    return 0


if __name__ == "__main__":
    sys.exit(main())
