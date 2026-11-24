#!/usr/bin/env bash
# Tests of scripts/ci_gate_check.sh with hand-written needs contexts: no network, only bash and jq.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SCRIPT="$ROOT/scripts/ci_gate_check.sh"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
fail() { echo "TEST FAILED: $1" >&2; sed 's/^/  | /' "$T/out" >&2; exit 1; }

# needs <e2e> [backend] [impact] [reuse] [skip]: a needs context with every job of the gate.
needs() {
  local e2e="$1" backend="${2:-success}" impact="${3:-success}" reuse="${4:-success}" skip="${5:-false}"
  cat <<JSON
{"impact":{"result":"$impact","outputs":{"gates":"[]"}},
 "reuse":{"result":"$reuse","outputs":{"skip":"$skip","reason":"test"}},
 "backend":{"result":"$backend","outputs":{}},"frontend":{"result":"success","outputs":{}},
 "security":{"result":"success","outputs":{}},"e2e":{"result":"$e2e","outputs":{}},
 "workflows":{"result":"success","outputs":{}},"tracked-files":{"result":"success","outputs":{}}}
JSON
}
# check <expected exit code> <label> <expected output> <needs json>
check() {
  local rc=0
  NEEDS="$4" GITHUB_STEP_SUMMARY="$T/summary" bash "$SCRIPT" >"$T/out" 2>&1 || rc=$?
  [ "$rc" = "$1" ] || fail "$2 (exit $rc, expected $1)"
  grep -q -- "$3" "$T/out" || fail "$2 (no « $3 » in the output)"
}

check 0 "e2e green" "All required pipelines passed" "$(needs success)"
check 1 "e2e red fails the gate" "Jobs did not succeed: e2e" "$(needs failure)"
check 0 "e2e not required by the change (skipped)" "All required pipelines passed" "$(needs skipped)"
check 1 "e2e cancelled fails the gate" "Jobs did not succeed: e2e" "$(needs cancelled)"
check 1 "backend red and e2e red are both named" "Jobs did not succeed: backend e2e" "$(needs failure failure)"
check 1 "impact analysis failed" "Change impact analysis did not succeed" "$(needs skipped skipped failure)"
check 1 "reuse decision failed" "Reuse decision did not succeed" "$(needs success success success failure)"

: >"$T/summary"
check 0 "reused tree on main: e2e skipped on purpose" "not re-run: test" "$(needs skipped skipped success success true)"
grep -q "### CI reused, not re-run" "$T/summary" || fail "reused tree: no summary"

# The decision only sees what the gate job waits for: e2e must be in its needs.
: >"$T/out"
gate_needs="$(awk '/^  gate:/{g=1} g && /^    needs:/{print; exit}' "$ROOT/.github/workflows/ci.yml")"
echo "$gate_needs" | grep -qE '[[ ,]e2e[],]' || fail "e2e is not in the needs of the gate job: $gate_needs"
grep -A8 '^  gate:' "$ROOT/.github/workflows/ci.yml" | grep -q 'if: always()' || fail "gate job without if: always()"

rc=0; env -u NEEDS bash "$SCRIPT" >"$T/out" 2>&1 || rc=$?
[ "$rc" != 0 ] || fail "missing NEEDS accepted"

echo "OK: ci_gate_check.sh (e2e red fails, e2e skipped passes, cancelled fails, impact and reuse)"
