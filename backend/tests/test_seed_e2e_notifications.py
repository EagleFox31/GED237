"""seed_e2e.py notifies the assignee of each step it opens, as the API does once started."""

import sys
from collections import Counter
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND / "scripts"))

import seed_e2e  # noqa: E402
from app.core.events.dispatcher import dispatcher  # noqa: E402
from app.services.notifications.listeners import on_workflow_assigned  # noqa: E402


def test_the_seed_listens_to_new_tasks_like_the_api(monkeypatch):
    # A process where nobody subscribed yet, as a script started outside the API.
    dispatcher.unsubscribe("WORKFLOW_ASSIGNED", on_workflow_assigned)

    async def fake_seed(manifest):
        # Routing runs inside seed(): the listener must be there by then.
        assert on_workflow_assigned in dispatcher._listeners["WORKFLOW_ASSIGNED"]
        return Counter()

    monkeypatch.setattr(seed_e2e, "seed", fake_seed)
    monkeypatch.setattr(seed_e2e, "load_manifest", lambda path, profile: {})
    monkeypatch.setattr(sys, "argv", ["seed_e2e.py", "--manifest", "unused.json"])

    assert seed_e2e.main() == 0
    # Subscribing again (second seed in the same process) never doubles the notification.
    seed_e2e.main()
    assert dispatcher._listeners["WORKFLOW_ASSIGNED"].count(on_workflow_assigned) == 1
