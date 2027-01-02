#!/usr/bin/env bash
# After verify-android-update.sh, in the same throw-away emulator: the updated
# application starts, stays alive and logs no crash. Never on a user's device.
set -euo pipefail
app=com.deenone.prayers
fail() { echo "::error::$1" >&2; exit 1; }
[[ "${GITHUB_ACTIONS:-}" == true && "${RUNNER_KIND:-}" == github-hosted ]] || fail 'Expected a hosted runner.'
serial="$(adb get-serialno)"
[[ "$serial" =~ ^emulator-[0-9]+$ ]] || fail 'Expected a single Android emulator.'
device() { adb -s "$serial" "$@"; }
device logcat -c
device shell monkey -p "$app" -c android.intent.category.LAUNCHER 1 > /dev/null
sleep 25
pid="$(device shell pidof "$app" | tr -d '\r')"
[[ "$pid" =~ ^[0-9]+ ]] || fail 'The updated application did not stay open.'
device logcat -d > start.log
if grep -A12 'FATAL EXCEPTION' start.log | grep -F "$app"; then fail 'The updated application crashed.'; fi
device shell run-as "$app" ls app_webview > /dev/null || fail 'The application page did not start.'
echo 'L’application mise à jour démarre et reste ouverte.' | tee -a "$GITHUB_STEP_SUMMARY"
