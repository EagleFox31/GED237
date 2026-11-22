"""The depositor's end-of-circuit notification speaks plain French.

Recette rec10 (22/11): « Le workflow pour votre document … » is jargon for an
end user.
"""

import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest

from app.services.notifications import listeners


class _Session:
    async def __aenter__(self):
        return None

    async def __aexit__(self, *_exc):
        return False


@pytest.mark.asyncio
async def test_completed_notification_says_the_document_is_validated(monkeypatch):
    sent = AsyncMock(return_value=True)
    monkeypatch.setattr(
        listeners.NotificationFactory,
        "get_notifier",
        staticmethod(lambda _kind: SimpleNamespace(send=sent)),
    )
    monkeypatch.setattr(listeners, "async_session_maker", _Session)

    await listeners.on_workflow_completed(
        {
            "owner_id": str(uuid.uuid4()),
            "tenant_id": str(uuid.uuid4()),
            "document_title": "Note de service",
        }
    )

    message = sent.await_args.kwargs["message"]
    assert message == "Votre document 'Note de service' a été validé."
    assert "workflow" not in message.lower()
