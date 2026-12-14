#!/usr/bin/env bash
# Check two signed, extracted CI artifacts. Never install on a user's device.
set -euo pipefail
app=com.deenone.prayers
fail() { echo "::error::$1" >&2; exit 1; }
[[ $# == 2 ]] || fail 'Expected directories for the previous and current signed APK.'
old="$1"
new="$2"
tools="${ANDROID_SDK_ROOT:?}/build-tools/35.0.0"
[[ "${TEST_CERT_SHA256:-}" =~ ^[0-9a-f]{64}$ ]] || fail 'Missing test certificate pin.'
check_build() {
  local dir="$1" code signer hash manifest
  code="$2"
  local sha="$3"
  [[ "$code" =~ ^[1-9][0-9]{0,9}$ && "$sha" =~ ^[a-f0-9]{40}$ ]] || fail 'Invalid build reference.'
  if [[ "$CHECK_MODE" == persistent-test ]]; then
    manifest="$dir/validation.json"
    hash="$(sha256sum "$dir/app-debug.apk" | cut -d' ' -f1)"
    [[ "$(cat "$dir/SHA256SUMS")" == "$hash  app-debug.apk" ]] || fail 'APK checksum mismatch.'
    jq -e --arg pin "$TEST_CERT_SHA256" --arg branch "${GITHUB_REF_NAME:?}" --arg sha "$sha" --argjson version "$code" '
      .branch == $branch and .signingMode == "persistent-test" and
      .signingCertificateSha256 == $pin and .versionCode == $version and .commit == $sha
    ' "$manifest" >/dev/null || fail 'Invalid provenance or test certificate in manifest.'
  elif [[ "$CHECK_MODE" != rehearsal ]]; then
    fail 'Unknown verification mode.'
  fi
  signer="$("$tools/apksigner" verify --print-certs "$dir/app-debug.apk" |
    sed -n 's/^Signer #[0-9]* certificate SHA-256 digest: //p')"
  [[ "$signer" == "$TEST_CERT_SHA256" ]] || fail 'APK certificate mismatch.'
  "$tools/aapt" dump badging "$dir/app-debug.apk" |
    grep -F "package: name='$app' versionCode='$code'" >/dev/null || fail 'Wrong package or Android version code.'
  printf '%s\n' "$code"
}
# Inherit errexit for failed tools inside command substitutions.
shopt -s inherit_errexit
before="$(check_build "$old" "$OLD_CODE" "$OLD_SHA")"
after="$(check_build "$new" "$NEW_CODE" "$NEW_SHA")"
(( before < after )) || fail 'Version code did not increase.'
echo "$CHECK_MODE · Verified signed update for $app from $before to $after."

# Only operate inside the fresh Android emulator in this GitHub Actions job.
[[ "${GITHUB_ACTIONS:-}" == true && "${RUNNER_KIND:-}" == github-hosted ]] || fail 'Expected a hosted runner.'
serial="$(adb get-serialno)"
[[ "$serial" =~ ^emulator-[0-9]+$ ]] || fail 'Expected a single Android emulator.'
device() { adb -s "$serial" "$@"; }
[[ "$(device shell getprop ro.boot.qemu | tr -d '\r')" == 1 ||
   "$(device shell getprop ro.kernel.qemu | tr -d '\r')" == 1 ]] || fail 'Expected the CI emulator.'
packages="$(device shell pm list packages "$app" | tr -d '\r')"
[[ -z "$packages" ]] || fail 'A clean emulator is required.'
installed_code() {
  device shell dumpsys package "$app" | tr -d '\r' |
    sed -n 's/^[[:space:]]*versionCode=\([0-9]*\) .*/\1/p' | sed -n 1p
}
device install "$old/app-debug.apk"
[[ "$(installed_code)" == "$before" ]] || fail 'Baseline installation failed.'
marker="noor-${GITHUB_RUN_ID:?}-${GITHUB_RUN_ATTEMPT:?}"
device shell "run-as $app sh -c 'echo $marker > noor-update-check'"
read_marker() { device shell run-as "$app" cat noor-update-check | tr -d '\r'; }
[[ "$(read_marker)" == "$marker" ]] || fail 'Failed to write the test marker.'
device install -r "$new/app-debug.apk"
[[ "$(installed_code)" == "$after" ]] || fail 'Upgrade did not install the new version.'
[[ "$(read_marker)" == "$marker" ]] || fail 'App-private test marker did not survive the update.'
echo "Android update $before -> $after preserved the private test marker without uninstalling."
printf 'Android 16 · %s · Mise à jour %s → %s réussie. Donnée de test conservée sans désinstallation.\n' "$CHECK_MODE" "$before" "$after" >> "$GITHUB_STEP_SUMMARY"
