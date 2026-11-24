#!/usr/bin/env bash
# Tests for scripts/check-lesson-ids.sh, on throwaway trees. No network, no docker.
set -euo pipefail

here=$(cd "$(dirname "$0")" && pwd)
check="$here/check-lesson-ids.sh"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
fails=0

tree() { # tree <name>: empty register and lessons/ folder
  mkdir -p "$work/$1/DOCS/engineering/lessons"
  printf '# Register\n\n## Leçons\n\n' > "$work/$1/DOCS/engineering/lessons-learned.md"
}
expect() { # expect <0|1> <name> <what>
  local rc=0
  bash "$check" "$work/$2" > "$work/$2.out" 2>&1 || rc=$?
  if [ "$rc" = "$1" ]; then echo "ok   $3"; else echo "FAIL $3 (exit $rc)"; cat "$work/$2.out"; fails=$((fails + 1)); fi
}

tree ok
printf '## LESSON-2026-001 — a\n\n### LESSON-2026-002 — b\n' >> "$work/ok/DOCS/engineering/lessons-learned.md"
printf '# LESSON-2026-003 — c\n' > "$work/ok/DOCS/engineering/lessons/LESSON-2026-003.md"
expect 0 ok "distinct numbers pass"

tree reg-and-folder
printf '### LESSON-2026-084 — register\n' >> "$work/reg-and-folder/DOCS/engineering/lessons-learned.md"
printf '# LESSON-2026-084 — folder\n' > "$work/reg-and-folder/DOCS/engineering/lessons/LESSON-2026-084.md"
expect 1 reg-and-folder "same number in the register and in lessons/ fails"
grep -q 'LESSON-2026-084:' "$work/reg-and-folder.out" || { echo "FAIL duplicate not named"; fails=$((fails + 1)); }

tree in-register
printf '## LESSON-2026-010 — a\n\n## LESSON-2026-010 — b\n' >> "$work/in-register/DOCS/engineering/lessons-learned.md"
expect 1 in-register "same number twice in the register fails"

tree name
printf '# LESSON-2026-005 — c\n' > "$work/name/DOCS/engineering/lessons/LESSON-2026-006.md"
expect 1 name "file name differing from its heading fails"

tree mention
printf '## LESSON-2026-020 — a\n\nVoir LESSON-2026-020 et LESSON-2026-021.\n' >> "$work/mention/DOCS/engineering/lessons-learned.md"
printf '# LESSON-2026-021 — b\n\nLiens : LESSON-2026-020.\n' > "$work/mention/DOCS/engineering/lessons/LESSON-2026-021.md"
expect 0 mention "a number cited in a text is not a definition"

[ "$fails" = 0 ] && echo "all passed" || { echo "$fails failed"; exit 1; }
