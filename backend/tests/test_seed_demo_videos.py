"""The « vidéos » batch manifest: clean titles, stories that match `expected` whatever the hour of
the reset (circuits are dated relative to the day of the run), letters without a circuit dated on
their own day, and file names that the demo classification rules file in the right service."""

import hashlib
import json
import os
import sys
from collections import Counter
from datetime import datetime, timedelta
from pathlib import Path

import pytest

BACKEND = Path(__file__).resolve().parents[1]
DATA = BACKEND.parent / "frontend" / "e2e" / "data"
MANIFEST = Path(os.getenv("DEMO_VIDEOS_MANIFEST", DATA / "demo-videos-manifest.json"))
DEMO_MANIFEST = Path(os.getenv("DEMO_MANIFEST", DATA / "demo-manifest.json"))
sys.path.insert(0, str(BACKEND / "scripts"))

import seed_demo_videos as videos  # noqa: E402
import seed_e2e  # noqa: E402
from seed_e2e import ManifestError  # noqa: E402

from app.services.classification_rule_engine import ClassificationRuleEngine  # noqa: E402

# Start, middle and end of a local day: the reset can run at any time.
RUN_TIMES = [
    datetime(2026, 11, 22, 0, 5, tzinfo=videos.LOCAL),
    datetime(2026, 11, 22, 12, 0, tzinfo=videos.LOCAL),
    datetime(2026, 11, 22, 23, 55, tzinfo=videos.LOCAL),
]
# Who holds a step of each role, and the service of each depositor (seed_db).
HOLDER = {"manager": "MGR001", "tenant_admin": "MINFI001"}
UNIT_OF = {"MINFI002": "MINFI-DAF", "UNIT001": "MINFI-DRH", "MINFI001": "MINFI-CAB"}
# The 30 invoices as #566 shipped them (sha256 of their sorted JSON): the letters and the
# circuits of the other services are added around them, never by changing them.
INVOICES_SHA256 = "96ef455c7f92d42dc25f3dd4824ddedc1a52a904c76a273ffd8ba9615b9375af"
LETTER_PREFIX = "Courrier de transmission - "


@pytest.fixture(scope="module")
def manifest():
    if not MANIFEST.exists():
        pytest.skip(
            "frontend/e2e/data/demo-videos-manifest.json not available in this checkout"
        )
    return json.loads(MANIFEST.read_text(encoding="utf-8"))


def _of(manifest: dict, category: str) -> list[dict]:
    return [d for d in manifest["documents"] if d["category"] == category]


def _holders(manifest: dict) -> dict[str, list[str]]:
    """Category → who holds each step of the circuit it is routed to, in order."""
    holders = {}
    for workflow in manifest["workflows"]:
        steps = sorted(workflow["steps"], key=lambda s: s["order"])
        for category in workflow["routing"]["categories"]:
            holders[category] = [HOLDER[s["role"]] for s in steps]
    return holders


def _state(item: dict, holders: dict[str, list[str]]) -> tuple[str, str | None]:
    """Document status and who holds the step left open."""
    story = item["story"]
    if not videos.has_circuit(story):
        return "draft", None
    circuit = holders[item["category"]]
    outcomes = [a["outcome"] for a in story.get("actions", [])]
    if outcomes and outcomes[-1] == "rejected":
        return "rejected", None
    if len(outcomes) == len(circuit):
        return "validated", None
    return "in_review", circuit[len(outcomes)]


@pytest.mark.parametrize("now", RUN_TIMES, ids=lambda n: n.strftime("%H:%M"))
def test_stories_end_in_the_past_and_match_expected(manifest, now):
    videos.check_stories(manifest, now)
    expected = manifest["expected"]
    holders = _holders(manifest)
    states = [_state(item, holders) for item in manifest["documents"]]
    assert len(states) == expected["documents"]
    assert dict(Counter(status for status, _ in states)) == expected["byStatus"]
    assert dict(Counter(who for _, who in states if who)) == expected["openSteps"]

    # Open steps are created at routing: a document is late when it was submitted too long ago.
    limit = now - timedelta(days=expected["delayedOverDays"])
    late = [
        item["code"]
        for item, (_, who) in zip(manifest["documents"], states)
        if who
        and videos.timeline(item["story"], now).submitted + videos.ROUTING_DELAY < limit
    ]
    assert len(late) == expected["delayed"], late
    # Decided documents are the majority, as asked for the videos.
    assert expected["byStatus"]["in_review"] < len(states) / 2


def test_the_30_invoices_are_unchanged(manifest):
    invoices = _of(manifest, "DEMO-CAT-FACT")
    text = json.dumps(invoices, sort_keys=True, ensure_ascii=False)
    assert len(invoices) == 30
    assert hashlib.sha256(text.encode("utf-8")).hexdigest() == INVOICES_SHA256


def test_titles_are_clean_and_searches_find_one_kind(manifest):
    documents = manifest["documents"]
    titles = [d["title"] for d in documents]
    assert len(set(titles)) == len(titles)
    assert len({d["code"] for d in documents}) == len(documents)
    for title in titles:
        assert "_" not in title and title == " ".join(title.split()), title
    for document in _of(manifest, "DEMO-CAT-FACT"):
        title = document["title"]
        assert title.startswith("Facture - "), title
        # A search for "facture" must only bring invoices back.
        assert not {"devis", "proforma"} & set(title.lower().split()), title
        # The file name carries "facture": the demo rule « Factures » classifies it (DAF).
        assert "facture" in document["code"].lower()
    # Video 2: « transmission » finds the 8 letters and nothing else of the batch.
    found = [d["code"] for d in documents if "transmission" in d["title"].lower()]
    assert found == [d["code"] for d in _of(manifest, "DEMO-CAT-COUR")]
    assert not [
        t for t in titles if "facture" in t.lower() and not t.startswith("Facture")
    ]


def test_letters_have_no_circuit_and_their_own_date(manifest):
    letters = _of(manifest, "DEMO-CAT-COUR")
    assert [d["code"] for d in letters] == [
        f"DEMO-COURRIER-{n:02d}" for n in range(1, 9)
    ]
    routed = {c for w in manifest["workflows"] for c in w["routing"]["categories"]}
    assert "DEMO-CAT-COUR" not in routed
    for letter in letters:
        story = letter["story"]
        assert story["circuit"] is False and not story.get("actions")
        assert "daysAgo" not in story
        day = story["date"]
        assert letter["title"].startswith(LETTER_PREFIX)
        assert letter["owner"] == "MINFI002" and "orgUnit" not in letter
        # The file name carries « courrier » and the year that files it (yearStrategy).
        assert letter["filename"] == f"courrier-transmission-{day}.pdf"
        # A readable page: dated like the story, signed by a function, marked as fictitious.
        body = letter["body"]
        assert body[0] == "Date : " + "/".join(reversed(day.split("-")))
        assert body[-1] == "Données fictives de démonstration"
        assert "Le Directeur des Affaires Financières" in body


def test_every_service_of_the_videos_has_a_task_open(manifest):
    """Video 4: the Services tab shows a service only when it has documents in progress."""
    holders = _holders(manifest)
    open_by_unit = Counter(
        item.get("orgUnit") or UNIT_OF[item["owner"]]
        for item in manifest["documents"]
        if _state(item, holders)[0] == "in_review"
    )
    assert set(open_by_unit) == {"MINFI-DAF", "MINFI-DRH", "MINFI-DSI"}
    # No reader deposits: READ001 can only read.
    assert "READ001" not in {item["owner"] for item in manifest["documents"]}


def test_no_depositor_holds_a_step_of_his_own_circuit(manifest):
    """RoutingPlanBuilder skips a step held by the owner (self_approval_prevented):
    the story would then have no step to act on."""
    holders = _holders(manifest)
    for item in manifest["documents"]:
        if videos.has_circuit(item["story"]):
            assert item["owner"] not in holders[item["category"]], item["code"]


def _first_rule(rules: list[dict], filename: str, unit: str) -> dict | None:
    """The demo rule that classifies a PDF, as ClassificationRuleEngine orders and matches."""
    for rule in sorted(rules, key=lambda r: r["priority"]):
        if not rule.get("isActive", True):
            continue
        if rule["sourceOrgUnits"] and unit not in rule["sourceOrgUnits"]:
            continue
        if rule.get("mimeTypePattern") not in (None, "application/pdf"):
            continue
        if ClassificationRuleEngine._matches_filename_pattern(
            filename, rule["filenamePattern"]
        ):
            return rule
    return None


def test_file_names_are_classified_in_their_service(manifest):
    if not DEMO_MANIFEST.exists():
        pytest.skip(
            "frontend/e2e/data/demo-manifest.json not available in this checkout"
        )
    rules = json.loads(DEMO_MANIFEST.read_text(encoding="utf-8"))["rules"]
    expected_rule = {
        "DEMO-CAT-FACT": "demo_rule_05",
        "DEMO-CAT-COUR": "demo_rule_09",
        "DEMO-CAT-ACTE": "demo_rule_03",
        "DEMO-CAT-INTER": "demo_rule_08",
    }
    for item in manifest["documents"]:
        unit = item.get("orgUnit") or UNIT_OF[item["owner"]]
        filename = item.get("filename", f"{item['code'].lower()}.pdf")
        rule = _first_rule(rules, filename, unit)
        assert rule and rule["code"] == expected_rule[item["category"]], (
            filename,
            rule,
        )
        # Filed in the document's own service (rule 9 keeps the service that imports).
        assert rule["targetOrgUnit"] in (None, unit), (filename, rule["targetOrgUnit"])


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


@pytest.mark.parametrize("now", RUN_TIMES, ids=lambda n: n.strftime("%H:%M"))
def test_timeline_reads_an_absolute_date(now):
    story = {"date": "2024-03-14", "time": "09:00", "circuit": False}
    line = videos.timeline(story, now)
    assert line.submitted.astimezone(videos.LOCAL) == datetime(
        2024, 3, 14, 9, 0, tzinfo=videos.LOCAL
    )
    assert line.last == line.submitted + videos.ROUTING_DELAY and not line.actions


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
        {"time": "09:00"},
        {"daysAgo": 9, "date": "2024-03-14", "time": "09:00"},
        {"date": "2026-11-22", "time": "23:00", "circuit": False},
        {
            "date": "2024-03-14",
            "time": "09:00",
            "circuit": False,
            "actions": [{"afterHours": 1, "outcome": "accepted"}],
        },
    ],
    ids=[
        "ends-now",
        "ends-in-future",
        "unknown-outcome",
        "after-rejection",
        "no-day",
        "two-days",
        "date-in-future",
        "actions-without-circuit",
    ],
)
def test_check_refuses_a_story_that_cannot_be_dated(story):
    with pytest.raises(ManifestError):
        videos.check_stories(
            {"documents": [{"code": "X", "story": story}]}, RUN_TIMES[1]
        )


def test_a_pdf_without_lines_keeps_its_historical_bytes():
    """Every other manifest uploads one line of text: its checksum must not move."""
    data = seed_e2e._pdf_upload("x.pdf", "Titre (1) \\ é").file.read()
    assert b"BT /F1 14 Tf 72 720 Td (Titre \\(1\\) \\\\ \xe9) Tj ET" in data
    assert b"WinAnsiEncoding" not in data
    assert hashlib.sha256(data).hexdigest() == PDF_SHA256


def test_a_pdf_with_lines_writes_each_line_in_winansi():
    data = seed_e2e._pdf_upload(
        "x.pdf", "ignored", lines=["Objet : arrêté", "Fin"]
    ).file.read()
    assert b"/Encoding /WinAnsiEncoding" in data
    assert b"(Objet : arr\xeat\xe9) ' (Fin) '" in data
    assert b"ignored" not in data


# Bytes of _pdf_upload("x.pdf", "Titre (1) \\ é") before the multi-line page was added.
PDF_SHA256 = "aee445a0aa521bb9c10ee9f2ed979438f9c3da0b385e5804626d4b2186668a7c"
