#!/usr/bin/env bash
# Run on a trusted local machine with JDK, gh and a logged-in repository admin.
# Never add this key to Git. Test signing only.
set -euo pipefail
umask 077
export GH_HOST=github.com
repo=demirerol35-max/Denn-one
dir="${HOME:?}/.noor-al-imene-signing"
key="$dir/debug.keystore"
pin=NOOR_TEST_CERT_SHA256
secret=NOOR_TEST_KEYSTORE_B64
stop() { printf '%s\n' "$1" >&2; exit 1; }
[[ $# -le 1 && "${1-$repo}" == "$repo" ]] || stop "This test key is reserved for $repo."
[[ ! -L "$dir" && ! -L "$key" ]] || stop 'Refusing a symbolic link in the signing path.'
mkdir -p "$dir"
chmod 700 "$dir"
mkdir "$dir/.setup-lock" || stop 'Another setup may be running. Check the signing directory.'
trap 'rmdir "$dir/.setup-lock"' EXIT

# Check all pages. Any GitHub read error aborts before creating or sending a key.
# A prefix distinguishes a malformed empty variable from a missing variable.
read_settings() {
  existing="$(gh api --paginate "repos/$repo/actions/variables?per_page=100" --jq '.variables[] | select((.name | ascii_upcase) == "NOOR_TEST_CERT_SHA256") | "sha:" + .value')"
  present="$(gh api --paginate "repos/$repo/actions/secrets?per_page=100" --jq '.secrets[] | select((.name | ascii_upcase) == "NOOR_TEST_KEYSTORE_B64") | "present"')"
  [[ -z "$existing" || "$existing" =~ ^sha:[0-9a-f]{64}$ ]] || stop 'Invalid existing certificate. Verify the original signing identity.'
  [[ -z "$present" || "$present" == present ]] || stop 'Unexpected GitHub secret metadata.'
  [[ -z "$present" || -n "$existing" ]] || stop 'Existing secret without certificate. Restore its original fingerprint first.'
}
read_settings
if [[ ! -e "$key" ]]; then
  [[ -z "$existing" ]] || stop 'Restore the original key from your backup. No key created.'
  keytool -genkeypair -keystore "$key" -storetype JKS -storepass android -keypass android -alias androiddebugkey -keyalg RSA -keysize 3072 -validity 11000 -dname "CN=Noor Al-Imene Android Test"
fi
[[ -f "$key" ]] || stop 'Expected a regular keystore file.'
chmod 600 "$key"
fingerprint="$(keytool -exportcert -alias androiddebugkey -keystore "$key" -storepass android | openssl dgst -sha256 -r | cut -d' ' -f1)"
[[ "$fingerprint" =~ ^[0-9a-f]{64}$ ]] || stop 'Invalid certificate.'
[[ -z "$existing" || "$existing" == "sha:$fingerprint" ]] || stop 'Refusing to change the signing identity. Restore the original key.'
keytool -certreq -alias androiddebugkey -keystore "$key" -storepass android -keypass android >/dev/null
if [[ -z "$existing" ]]; then
  # Create only. Concurrent creation must not overwrite an existing pin.
  gh api --method POST "repos/$repo/actions/variables" -f "name=$pin" -f "value=$fingerprint" >/dev/null
fi
read_settings
[[ "$existing" == "sha:$fingerprint" ]] || stop 'Certificate was not confirmed. No key sent.'
if [[ -z "$present" ]]; then
  base64 < "$key" | tr -d '\r\n' | gh secret set "$secret" --repo "$repo"
  read_settings
  [[ "$present" == present && "$existing" == "sha:$fingerprint" ]] || stop 'GitHub settings not confirmed. Keep the local key and check the repository.'
else
  printf '%s\n' 'Existing secret left untouched. Only the signing job can verify its contents.'
fi
printf 'Test certificate: %s\nPrivate key stored locally at %s (back it up securely).\n' "$fingerprint" "$key"
printf '%s\n' 'Run Android build and tests twice on review/duas-audio-v86 to check continuity.'
