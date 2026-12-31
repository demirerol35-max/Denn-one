#!/usr/bin/env bash
# Proves that the files of one draft release cannot be read by an anonymous
# visitor, by the workflow's read-only token, or by a second GitHub account that
# only has read access. Anything other than a clear refusal is a failure: a
# timeout, a rate limit, a redirect or a missing token proves nothing.
# It cannot tell a refused file from a deleted one. The workflow proves with the
# write permission, before and after, that the same files are there.
# Read-only: this script never creates, changes, publishes or deletes anything.
set -euo pipefail
API="${API:-https://api.github.com}" WEB="${WEB:-https://github.com}"
ROUNDS="${ROUNDS:-2}" PAUSE="${PAUSE:-20}" TRIES="${TRIES:-5}" WAIT="${WAIT:-30}"
stop() { printf '::error::Confidentiality not demonstrated: %s\n' "$1" >&2; exit 1; }
: "${REPO:?}" "${RELEASE_ID:?}" "${DRAFT_URL:?}" "${ASSETS:?}"
[[ -n "${READ_TOKEN:-}" ]] || stop 'read-only workflow token missing'
[[ -n "${READER_TOKEN:-}" ]] || stop 'token of the read-only account missing'
[[ "$REPO" =~ ^[A-Za-z0-9._-]+/[A-Za-z0-9._-]+$ && "$RELEASE_ID" =~ ^[0-9]+$ ]] || stop 'invalid release'
# After a withdrawal everything answers 404: only the draft of this very attempt counts.
[[ -n "${DRAFT_ATTEMPT:-}" && "$DRAFT_ATTEMPT" == "${GITHUB_RUN_ATTEMPT:-}" ]] || stop 'the draft belongs to another attempt, use Re-run all jobs'
[[ "$DRAFT_URL" == "$WEB/$REPO/releases/"* ]] || stop 'unexpected draft address'
[[ "$(jq 'type=="array" and length>0' <<< "$ASSETS")" == true ]] || stop 'no file to check'
dir="$(mktemp -d)"
trap 'rm -rf -- "$dir"' EXIT
unproven=0

# GitHub answers the workflow token with 403, not 404, where a permission is
# missing. That exact answer is a refusal. Any other 403 (rate limit, abuse
# protection, proxy) proves nothing, and the other identities must get 404.
header() { tr -d '\r' < "$dir/head" | sed -n "s/^$1: *//Ip" | tail -n 1; }
no_permission() {
  [[ "$1" == workflow && "$2" == "$API/"* && "$code" == 403 ]] || return 1
  [[ "$(jq -r '.message?' "$dir/body" 2>/dev/null)" == 'Resource not accessible by integration' ]] || return 1
  [[ -z "$(header retry-after)" && "$(header x-ratelimit-remaining)" =~ ^[1-9][0-9]*$ ]]
}

# request ACTOR URL [ACCEPT]: sets $code, keeps the headers and the body.
# Only transient answers are retried; redirects are never followed.
request() {
  local token='' wait="$WAIT" n
  case "$1" in workflow) token="$READ_TOKEN" ;; reader) token="$READER_TOKEN" ;; esac
  local args=(--silent --max-time 60 --max-filesize 2000000 -D "$dir/head" -o "$dir/body" -w '%{http_code}'
    -H 'Cache-Control: no-cache' -H "Accept: ${3:-application/vnd.github+json}")
  for ((n = 1; ; n++)); do
    : > "$dir/head"; : > "$dir/body"
    if [[ -n "$token" ]]; then code="$(curl "${args[@]}" -H @<(printf 'Authorization: Bearer %s\n' "$token") "$2")" || code=000
    else code="$(curl "${args[@]}" "$2")" || code=000; fi
    ! no_permission "$1" "$2" || return 0
    [[ "$code" == 000 || "$code" == 403 || "$code" == 429 || "$code" == 5?? ]] && ((n < TRIES)) || return 0
    sleep "$wait"
  done
}
refused() { # ACTOR WHAT URL [ACCEPT]
  request "$1" "$3" "${4:-}"
  if [[ "$code" == 404 ]] || no_permission "$1" "$3"; then
    printf 'refused  %-9s %s (HTTP %s)\n' "$1" "$2" "$code"
    return
  fi
  # Keep going to show every answer at once, but this run can no longer succeed.
  printf 'NOT PROVEN %s got HTTP %s for %s: %s\n' "$1" "$code" "$2" \
    "$(jq -r '.message? // empty' "$dir/body" 2>/dev/null | tr -cd '[:alnum:] .,' | cut -c1-120)" >&2
  unproven=$((unproven + 1)) TRIES=1
}

# Each identity must be what it claims, and must work: a dead token would also
# be refused everywhere.
for actor in anonymous workflow reader; do
  request "$actor" "$API/repos/$REPO"
  [[ "$code" == 200 ]] || stop "$actor cannot read the public repository (HTTP $code)"
  [[ "$(jq -r '.private' "$dir/body")" == false ]] || stop 'the repository is not public'
  [[ "$(jq -r '.permissions.push // false' "$dir/body")" == false ]] || stop "$actor has write access"
  if [[ "$actor" == reader ]]; then
    [[ "$(jq -c '[.permissions|.pull,.push,.triage,.maintain,.admin]' "$dir/body")" == '[true,false,false,false,false]' ]] || stop 'the second account is not limited to reading'
    # A classic token without any scope acts as the bare account.
    scopes="$(tr -d '\r' < "$dir/head" | sed -n 's/^[Xx]-[Oo][Aa]uth-[Ss]copes: *//p')"
    grep -qi '^x-oauth-scopes:' "$dir/head" && [[ -z "$scopes" ]] || stop 'the second account needs a classic token without any scope'
    request reader "$API/user"
    [[ "$code" == 200 ]] || stop "the second account cannot be identified (HTTP $code)"
    owner="${REPO%%/*}" login="$(jq -r '.login // empty' "$dir/body")"
    [[ -n "$login" && "${login,,}" != "${owner,,}" ]] || stop 'the second account is the owner'
  fi
done
request anonymous "$WEB/$REPO"
[[ "$code" == 200 ]] || stop "the website does not answer (HTTP $code)"

for ((round = 1; round <= ROUNDS; round++)); do
  ((round == 1)) || sleep "$PAUSE"
  for actor in anonymous workflow reader; do
    request "$actor" "$API/repos/$REPO/releases?per_page=100"
    [[ "$code" == 200 ]] || stop "$actor cannot list published releases (HTTP $code)"
    [[ "$(jq --argjson id "$RELEASE_ID" '[.[]|select(.id==$id or .draft==true)]|length' "$dir/body")" == 0 ]] || stop "$actor sees the draft in the list"
    refused "$actor" 'draft page' "$DRAFT_URL"
    refused "$actor" 'draft through the API' "$API/repos/$REPO/releases/$RELEASE_ID"
    refused "$actor" 'file list through the API' "$API/repos/$REPO/releases/$RELEASE_ID/assets"
    while IFS=$'\t' read -r id name url; do
      [[ "$id" =~ ^[0-9]+$ && "$url" == "$WEB/$REPO/releases/download/"* ]] || stop 'unexpected file address'
      refused "$actor" "$name, direct link" "$url" '*/*'
      refused "$actor" "$name, API details" "$API/repos/$REPO/releases/assets/$id"
      refused "$actor" "$name, API download" "$API/repos/$REPO/releases/assets/$id" application/octet-stream
    done < <(jq -r '.[]|[.id,.name,.url]|@tsv' <<< "$ASSETS")
  done
  ((unproven == 0)) || stop "$unproven answers were not a clear refusal"
done
echo 'Refused to the three identities. A deleted draft would be refused too: the presence of the files must be proven separately.'
