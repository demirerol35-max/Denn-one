#!/usr/bin/env bash
# Retry only dependency throttling during compilation. Instrumentation tests run
# once in the following CI step and are never retried or ignored here.
set -euo pipefail
build_log=$(mktemp)
trap 'rm -f "$build_log"' EXIT
for attempt in 1 2 3; do
  if gradle --no-daemon --console=plain :app:assembleDebug :app:assembleDebugAndroidTest :app:compileDebugUnitTestKotlin 2>&1 | tee "$build_log"; then
    exit 0
  else
    build_status=$?
  fi
  if ! grep -Eq 'Received status code 429|HTTP (error )?429' "$build_log" || [ "$attempt" -eq 3 ]; then
    exit "$build_status"
  fi
  retry_delay=$((attempt * 15))
  echo "Dependency server throttled the build; retry $((attempt + 1))/3 in ${retry_delay}s."
  sleep "$retry_delay"
done
