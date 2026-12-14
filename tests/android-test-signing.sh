#!/usr/bin/env bash
# Offline provisioning tests. Test keys live only in an isolated temporary HOME.
set -euo pipefail
umask 077
root="$(cd "$(dirname "$0")/.." && pwd)"
sandbox="$(mktemp -d)"
trap 'rm -rf -- "$sandbox"' EXIT
export HOME="$sandbox"
export PATH="$sandbox:$PATH"
key="$HOME/.noor-al-imene-signing/debug.keystore"
setup="$root/scripts/setup-android-test-signing.sh"
cat > "$sandbox/gh" <<'MOCK'
#!/usr/bin/env bash
set -euo pipefail
cd "$HOME"
case "$1 $2 $3" in
  'api --paginate repos/demirerol35-max/Denn-one/actions/variables?per_page=100')
    [[ ! -e fail-var ]] || exit 1
    [[ ! -e pin ]] || printf 'sha:%s\n' "$(cat pin)"
    ;;
  'api --paginate repos/demirerol35-max/Denn-one/actions/secrets?per_page=100')
    [[ ! -e fail-secret ]] || exit 1
    [[ ! -e stored ]] || printf 'present\n'
    ;;
  'api --method POST')
    [[ "$4" == repos/demirerol35-max/Denn-one/actions/variables && "$6" == name=NOOR_TEST_CERT_SHA256 && "$8" =~ ^value=[0-9a-f]{64}$ ]]
    [[ ! -e pin && ! -e fail-create ]]
    printf '%s' "${8#value=}" > pin
    [[ ! -e changed ]] || printf '%064d' 1 > pin
    echo create >> calls
    ;;
  'secret set NOOR_TEST_KEYSTORE_B64')
    [[ "$4" == --repo && "$5" == demirerol35-max/Denn-one && -s pin && ! -e fail-write ]]
    base64 -d > stored
    echo upload >> calls
    ;;
  *) exit 99 ;;
esac
MOCK
chmod +x "$sandbox/gh"
cd "$sandbox"
reject() {
  if bash "$setup" "$@" >log 2>&1; then echo 'Expected setup refusal' >&2; exit 1; fi
}
reject unrelated/repository
for f in fail-var fail-secret stored pin; do
  touch "$f"
  reject
  [[ ! -e "$key" && ! -e calls ]]
  rm "$f"
done
printf '%064d' 1 > pin
reject
[[ ! -e "$key" && ! -e calls ]]
rm pin
touch fail-create
reject
[[ -s "$key" && ! -e calls && ! -e stored ]]
cp "$key" original
rm fail-create
touch changed
reject
[[ ! -e stored && "$(cat calls)" == create ]]
rm changed pin calls
touch fail-write
reject
[[ -s pin && ! -e stored && "$(cat calls)" == create ]]
rm fail-write
bash "$setup" >log 2>&1
cmp original stored
cmp original "$key"
[[ "$(cat calls)" == $'create\nupload' ]]
bash "$setup" >log 2>&1
[[ "$(cat calls)" == $'create\nupload' ]]
printf '%064d' 1 > pin
reject
rm pin
reject
cmp original stored
[[ "$(cat calls)" == $'create\nupload' ]]
echo 'OK: read failures, missing or different identity, changed pin, interrupted setup, safe retry, no replacement'
