"""The « vidéos » batch manifest: clean invoice titles, and stories that match `expected`
whatever the hour of the reset (they are dated relative to the day of the run)."""

import json
import os
import sys
from collections import Counter
from datetime import datetime, timedelta
from pathlib import Path

import pytest

BACKEND = Path(__file__).resolve().parents[1]
MANIFEST = Path(
    os.getenv(
        "DEMO_VIDEOS_MANIFEST",
        BACKEND.parent / "frontend" / "e2e" / "data" / "demo-videos-manifest.json",
    )
)
sys.path.insert(0, str(BACKEND / "scripts"))

import seed_demo_videos as videos  # noqa: E402
from seed_e2e import ManifestError  # noqa: E402

# Start, middle and end of a local day: the reset can run at any time.
RUN_TIMES = [
    datetime(2026, 11, 22, 0, 5, tzinfo=videos.LOCAL),
    datetime(2026, 11, 22, 12, 0, tzinfo=videos.LOCAL),
    datetime(2026, 11, 22, 23, 55, tzinfo=videos.LOCAL),
]


@pytest.fixture(scope="module")
def manifest():
    if not MANIFEST.exists():
        pytest.skip(
            "frontend/e2e/data/demo-videos-manifest.json not available in this checkout"
        )
    return json.loads(MANIFEST.read_text(encoding="utf-8"))


def _state(story: dict) -> tuple[str, str | None]:
    """Document status and the step left open, from the two-step invoice circuit."""
    outcomes = [a["outcome"] for a in story.get("actions", [])]
    if outcomes and outcomes[-1] == "rejected":
        return "rejected", None
    if len(outcomes) == 2:
        return "validated", None
    return "in_review", ("visa" if not outcomes else "signature")


@pytest.mark.parametrize("now", RUN_TIMES, ids=lambda n: n.strftime("%H:%M"))
def test_stories_end_in_the_past_and_match_expected(manifest, now):
    videos.check_stories(manifest, now)
    expected = manifest["expected"]
    states = [_state(item["story"]) for item in manifest["documents"]]
    assert len(states) == expected["documents"]
    assert dict(Counter(status for status, _ in states)) == expected["byStatus"]
    open_at = Counter(step for _, step in states if step)
    assert {"MGR001": open_at["visa"], "MINFI001": open_at["signature"]} == expected[
        "openSteps"
    ]

    # Open steps are created at routing: a document is late when it was submitted too long ago.
    limit = now - timedelta(days=expected["delayedOverDays"])
    late = [
        item["code"]
        for item, (_, step) in zip(manifest["documents"], states)
        if step
        and videos.timeline(item["story"], now).submitted + videos.ROUTING_DELAY < limit
    ]
    assert len(late) == expected["delayed"], late
    # Decided documents are the majority, as asked for the videos.
    assert expected["byStatus"]["in_review"] < len(states) / 2


def test_invoice_titles_are_clean(manifest):
    documents = manifest["documents"]
    titles = [d["title"] for d in documents]
    assert len(set(titles)) == len(titles)
    assert len({d["code"] for d in documents}) == len(documents)
    for document in documents:
        title = document["title"]
        assert title.startswith("Facture - "), title
        # A search for "facture" must only bring invoices back.
        assert not {"devis", "proforma"} & set(title.lower().split()), title
        assert "_" not in title and title == " ".join(title.split()), title
        # The file name carries "facture": the demo rule « Factures » classifies it (DAF).
        assert "facture" in document["code"].lower()


def test_timeline_is_ordered_and_local():
    story = {
        "daysAgo": 3,
        "time": "09:30",
        "actions": [{"afterHours": 2}, {"afterHours": 5}],
    }
    line = videos.timeline(story, RUN_TIMES[1])
    assert line.submitted.astimezone(videos.LOCAL) == datetime(
        2026, 11, 19, 9, 30, tzinfo=videos.LOCAL
    )
    assert line.submitted < line.actions[0] < line.actions[1] == line.last
    assert line.actions[1] - line.submitted == videos.ROUTING_DELAY + timedelta(hours=7)


@pytest.mark.parametrize(
    "story",
    [
        {"daysAgo": 0, "time": "23:00"},
        {
            "daysAgo": 1,
            "time": "09:00",
            "actions": [{"afterHours": 30, "outcome": "accepted"}],
        },
        {
            "daysAgo": 9,
            "time": "09:00",
            "actions": [{"afterHours": 1, "outcome": "returned"}],
        },
        {
            "daysAgo": 9,
            "time": "09:00",
            "actions": [
                {"afterHours": 1, "outcome": "rejected"},
                {"afterHours": 1, "outcome": "accepted"},
            ],
        },
    ],
    ids=["ends-now", "ends-in-future", "unknown-outcome", "after-rejection"],
)
def test_check_refuses_a_story_that_cannot_be_dated(story):
    with pytest.raises(ManifestError):
        videos.check_stories(
            {"documents": [{"code": "X", "story": story}]}, RUN_TIMES[1]
        )
