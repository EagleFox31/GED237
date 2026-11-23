"""Selection of uat specs for a pull request, against the real impact map (no network, no browser).

Run from the repository root: python3 scripts/test_select_uat_specs.py
"""

import copy
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import select_uat_specs as s  # noqa: E402

CFG, IGNORE = s.load_map()
TRACKED = s.tracked_files()


def pick(*paths: str) -> str:
    return s.select(list(paths), CFG, IGNORE)


class Selection(unittest.TestCase):
    def test_reports_page_runs_manager_reports(self):
        # LESSON-2026-091: #580 changed this page and broke manager-reports, seen only at night.
        self.assertEqual(pick("frontend/profiles/tenant-admin/pages/ReportsPage.tsx"), "e2e/specs/uat/manager-reports.spec.ts")

    def test_unmapped_frontend_path_runs_everything(self):
        self.assertEqual(pick("frontend/profiles/tenant-admin/pages/NotInTheMap.tsx"), "all")

    def test_shared_code_runs_everything(self):
        self.assertEqual(pick("frontend/components/ui/DataTable.tsx"), "all")
        self.assertEqual(pick("frontend/lib/api.ts"), "all")
        self.assertEqual(pick("docker-compose.e2e.yml"), "all")

    def test_outside_scope_and_docs_run_nothing(self):
        self.assertEqual(pick("backend/app/main.py", "frontend/README.md", "DOCS/x.md"), "none")

    def test_changed_spec_runs_itself(self):
        self.assertEqual(pick("frontend/e2e/specs/uat/duplicates.spec.ts"), "e2e/specs/uat/duplicates.spec.ts")

    def test_nightly_only_spec_stays_at_night(self):
        self.assertEqual(pick("frontend/e2e/specs/uat/trash-empty.spec.ts"), "none")

    def test_deleted_spec_is_not_passed_to_playwright(self):
        self.assertEqual(pick("frontend/e2e/specs/uat/gone-for-good.spec.ts"), "none")

    def test_smoke_specs_and_unit_tests_run_no_uat(self):
        self.assertEqual(pick("frontend/e2e/specs/auth.spec.ts", "frontend/e2e/unit/x.spec.ts"), "none")

    def test_union_is_sorted_and_deduplicated(self):
        got = pick("frontend/components/WorkflowTasks.tsx", "frontend/profiles/collaborator/pages/DraftWorkspace.tsx")
        self.assertEqual(got, "e2e/specs/uat/atelier-resubmit.spec.ts e2e/specs/uat/task-badge.spec.ts e2e/specs/uat/validation-cycle.spec.ts")

    def test_glob_rules(self):
        self.assertTrue(s.glob_to_regex("frontend/**").match("frontend/a/b.ts"))
        self.assertTrue(s.glob_to_regex("frontend/**/*.ts").match("frontend/x.ts"))
        self.assertFalse(s.glob_to_regex("frontend/e2e/*.ts").match("frontend/e2e/specs/a.ts"))
        self.assertFalse(s.glob_to_regex("frontend/components/Header*").match("frontend/components/HeaderX/y.tsx"))


class MapGuard(unittest.TestCase):
    def test_real_map_is_clean(self):
        self.assertEqual(s.check(CFG, TRACKED), [])

    def test_mutation_spec_dropped_from_rules_is_reported(self):
        cfg = copy.deepcopy(CFG)
        for rule in cfg["rules"]:
            rule["specs"] = [n for n in rule["specs"] if n != "manager-reports"]
        self.assertIn("manager-reports.spec.ts: no uatSpecs rule lists it", "\n".join(s.check(cfg, TRACKED)))

    def test_mutation_renamed_page_is_reported(self):
        tracked = [p for p in TRACKED if "ReportsPage" not in p]
        self.assertIn("'frontend/profiles/tenant-admin/pages/ReportsPage*' matches no tracked file", "\n".join(s.check(CFG, tracked)))

    def test_mutation_unknown_spec_is_reported(self):
        cfg = copy.deepcopy(CFG)
        cfg["rules"][0]["specs"].append("no-such-journey")
        self.assertIn("no-such-journey.spec.ts, which does not exist", "\n".join(s.check(cfg, TRACKED)))


if __name__ == "__main__":
    unittest.main(verbosity=1)
