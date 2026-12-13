#!/usr/bin/env bash
# Run on a trusted local machine with JDK, gh and a logged-in repository admin.
# Never add this key to Git. Test signing only; not a production upload key.
set -euo pipefail
umask 077
repo="${1:-demirerol35-max/Denn-one}"
dir="${HOME}/.noor-al-imene-signing"
key="$dir/debug.keystore"
mkdir -p "$dir"
if [[ ! -f "$key" ]]; then
  keytool -genkeypair -keystore "$key" -storetype JKS -storepass android -keypass android -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Noor Al-Imene Test,O=Noor Al-Imene,C=FR"
fi
fingerprint="$(keytool -exportcert -alias androiddebugkey -keystore "$key" -storepass android | sha256sum | cut -d' ' -f1)"
[[ "$fingerprint" =~ ^[0-9a-f]{64}$ ]]
existing="$(gh variable get NOOR_TEST_CERT_SHA256 --repo "$repo" 2>/dev/null || true)"
if [[ -n "$existing" && "$existing" != "$fingerprint" ]]; then
  echo "Refusing to replace an existing signing identity. Restore the original key." >&2
  exit 1
fi
base64 -w0 "$key" | gh secret set NOOR_TEST_KEYSTORE_B64 --repo "$repo"
gh variable set NOOR_TEST_CERT_SHA256 --repo "$repo" --body "$fingerprint"
printf 'Test certificate: %s\nPrivate key stored locally at %s (back it up securely).\n' "$fingerprint" "$key"
