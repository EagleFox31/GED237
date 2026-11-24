#!/usr/bin/env bash
# Decision of the "CI Gate" job (.github/workflows/ci.yml): reads the needs context as JSON in
# $NEEDS and exits non-zero when the pipeline must not be merged.
#
# - The change impact analysis and the reuse decision must have succeeded.
# - Any other job (backend, frontend, security, e2e, ...) passes when it succeeded, or when it was
#   skipped because the changed paths did not require it. Failure or cancellation fails the gate.
# A summary goes to $GITHUB_STEP_SUMMARY when it is set.
# Tests: scripts/test_ci_gate_check.sh.
set -euo pipefail

: "${NEEDS:?NEEDS must hold the needs context as JSON}"
SUMMARY="${GITHUB_STEP_SUMMARY:-/dev/null}"
field() { jq -r "$1" <<<"$NEEDS"; }

field 'to_entries[] | "\(.key): \(.value.result)"'

# If the analysis fails, every gated job is skipped and nothing was validated.
if [[ "$(field '.impact.result')" != "success" ]]; then
  echo "::error::Change impact analysis did not succeed"
  exit 1
fi

# The reuse decision must have run without error; its answer only matters for the summary.
if [[ "$(field '.reuse.result')" != "success" ]]; then
  echo "::error::Reuse decision did not succeed"
  exit 1
fi
skip="$(field '.reuse.outputs.skip // ""')"
reason="$(field '.reuse.outputs.reason // ""')"
if [[ "$skip" == "true" ]]; then
  echo "::notice::Backend, frontend and e2e not re-run: $reason"
  {
    echo "### CI reused, not re-run"
    echo "This push to main has the same content as the merged pull request head, whose CI Gate was already green."
    echo "Backend, frontend and e2e were skipped on purpose. Secrets, SAST, workflow lint and file checks ran."
    echo ""
    echo "Reason: $reason"
  } >>"$SUMMARY"
elif [[ "$skip" == "false" ]]; then
  echo "### Full run: $reason" >>"$SUMMARY"
fi

# Skipped means its gate was not required by this change; anything else but success fails.
failed="$(field '[to_entries[] | select(.value.result != "success" and .value.result != "skipped") | .key] | join(" ")')"
if [[ -n "$failed" ]]; then
  echo "::error::Jobs did not succeed: $failed"
  exit 1
fi

echo "All required pipelines passed"
