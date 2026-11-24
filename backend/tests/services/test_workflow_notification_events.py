"""Workflow events must reach the listeners that write the notifications.

Recette rec10 (22/11), release 7f0df321:
- a circuit started by a routing rule left its first assignee without a notification;
- the depositor was never told that the document had been validated.
"""

import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest

import app.services.gedrules_listeners as gedrules_listeners
from app.core.events.dispatcher import dispatcher as global_dispatcher
from app.models.workflow import ActionType, OutcomeType
from app.schemas.workflow import WorkflowActionCreate
from app.services.notifications import listeners as notification_listeners
from app.services.workflow_service import SubmitWorkflowActionUseCase


class _Result:
    def __init__(self, scalar):
        self._scalar = scalar

    def scalar_one_or_none(self):
        return self._scalar

    def scalars(self):
        return SimpleNamespace(all=lambda: list(self._scalar or []))


class _DB:
    """Returns the queued results in order and counts commits."""

    def __init__(self, *scalars):
        self._results = [_Result(s) for s in scalars]
        self.commits = 0

    async def execute(self, _statement):
        return self._results.pop(0)

    def add(self, _obj):
        pass

    async def commit(self):
        self.commits += 1

    async def flush(self):
        pass

    async def refresh(self, _obj):
        pass


def _routing_returns(monkeypatch, success: bool):
    use_case = SimpleNamespace(execute=AsyncMock(return_value=(success, "msg")))
    monkeypatch.setattr(
        gedrules_listeners, "ApplyRoutingRulesToDocumentUseCase", lambda _db: use_case
    )
    dispatch = AsyncMock()
    monkeypatch.setattr(gedrules_listeners.dispatcher, "dispatch", dispatch)
    return dispatch


@pytest.mark.asyncio
async def test_rule_routing_notifies_the_first_assignee(monkeypatch):
    dispatch = _routing_returns(monkeypatch, success=True)
    document = SimpleNamespace(id=uuid.uuid4(), tenant_id=uuid.uuid4(), title="Note")
    first = SimpleNamespace(assigned_to=uuid.uuid4(), label="Visa Chef de service")
    db = _DB(document, first)

    await gedrules_listeners._run_routing(db, document.id)

    assert db.commits == 1
    dispatch.assert_awaited_once_with(
        "WORKFLOW_ASSIGNED",
        {
            "user_id": str(first.assigned_to),
            "tenant_id": str(document.tenant_id),
            "document_title": document.title,
            "step_name": first.label,
        },
    )


@pytest.mark.asyncio
async def test_rule_routing_without_assignee_or_rule_notifies_nobody(monkeypatch):
    # Every step waits for a manual assignment: no current step to announce.
    dispatch = _routing_returns(monkeypatch, success=True)
    document = SimpleNamespace(id=uuid.uuid4(), tenant_id=uuid.uuid4(), title="Note")
    await gedrules_listeners._run_routing(_DB(document, None), document.id)
    dispatch.assert_not_awaited()

    # No rule matched: nothing committed, nothing announced.
    dispatch = _routing_returns(monkeypatch, success=False)
    db = _DB(document)
    await gedrules_listeners._run_routing(db, document.id)
    assert db.commits == 0
    dispatch.assert_not_awaited()


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "outcome, comment, status, event, expected_words",
    [
        (OutcomeType.accepted, None, "validated", "WORKFLOW_COMPLETED", ["approuvé"]),
        (
            OutcomeType.rejected,
            "Hors délai",
            "rejected",
            "WORKFLOW_REJECTED",
            ["rejeté", "Motif : Hors délai"],
        ),
        (
            OutcomeType.returned,
            "Signature manquante",
            "returned",
            "WORKFLOW_RETURNED",
            ["correction", "Motif : Signature manquante"],
        ),
    ],
)
async def test_end_of_circuit_notifies_the_depositor(
    monkeypatch, outcome, comment, status, event, expected_words
):
    """Validated, rejected or returned: the depositor gets a notification."""
    actor = SimpleNamespace(id=uuid.uuid4(), tenant_id=uuid.uuid4())
    version_id = uuid.uuid4()
    document = SimpleNamespace(
        id=uuid.uuid4(),
        tenant_id=actor.tenant_id,
        owner_id=uuid.uuid4(),
        current_version_id=version_id,
        status="in_review",
        title="Note",
    )
    last_step = SimpleNamespace(
        id=uuid.uuid4(),
        document_id=document.id,
        step_order=1,
        label="Visa final",
        status="current",
        assigned_to=actor.id,
        expected_action_type=ActionType.visa,
        completed_at=None,
        comment=None,
    )
    action = WorkflowActionCreate(
        action_type=ActionType.visa,
        outcome=outcome,
        document_version_id=version_id,
        comment=comment,
    )
    dispatcher = SimpleNamespace(dispatch=AsyncMock())
    use_case = SubmitWorkflowActionUseCase(
        SimpleNamespace(check_can_perform_action=AsyncMock()),
        event_dispatcher=dispatcher,
    )
    # Third query: next step (validation) or the pending steps to cancel.
    third = None if outcome == OutcomeType.accepted else []
    await use_case.execute(
        step_id=last_step.id,
        action=action,
        actor=actor,
        db=_DB(last_step, document, third),
    )

    assert document.status == status
    sent_event, payload = dispatcher.dispatch.await_args.args
    assert sent_event == event

    # A notification listener is subscribed to that exact name...
    notification_listeners.register_all_listeners()  # idempotent, as at app start
    subscribed = [
        listener
        for listener in global_dispatcher._listeners.get(sent_event, [])
        if listener.__module__ == notification_listeners.__name__
    ]
    assert len(subscribed) == 1

    # ...and the payload carries what it needs to write the depositor's notification.
    sent = AsyncMock(return_value=True)
    monkeypatch.setattr(
        notification_listeners.NotificationFactory,
        "get_notifier",
        staticmethod(lambda _kind: SimpleNamespace(send=sent)),
    )

    class _Session:
        async def __aenter__(self):
            return None

        async def __aexit__(self, *_exc):
            return False

    monkeypatch.setattr(notification_listeners, "async_session_maker", _Session)
    await subscribed[0](payload)

    sent.assert_awaited_once()
    kwargs = sent.await_args.kwargs
    assert kwargs["user_id"] == str(document.owner_id)
    assert kwargs["tenant_id"] == str(document.tenant_id)
    assert kwargs["event_type"] == event
    for word in ["'Note'", *expected_words]:
        assert word in kwargs["message"]
    # The depositor reads plain French: no internal word such as "workflow".
    assert "workflow" not in kwargs["message"].lower()
    if event == "WORKFLOW_COMPLETED":
        assert kwargs["message"] == "Votre document 'Note' a été approuvé."


@pytest.mark.asyncio
async def test_depositor_acting_on_own_document_is_not_notified(monkeypatch):
    sent = AsyncMock(return_value=True)
    monkeypatch.setattr(
        notification_listeners.NotificationFactory,
        "get_notifier",
        staticmethod(lambda _kind: SimpleNamespace(send=sent)),
    )
    owner = str(uuid.uuid4())
    await notification_listeners.on_workflow_returned(
        {"owner_id": owner, "actor_id": owner, "tenant_id": str(uuid.uuid4())}
    )
    sent.assert_not_awaited()
