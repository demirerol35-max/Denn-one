#!/usr/bin/env bash
# Disposable database only. Never point this script at a production instance.
set -euo pipefail
: "${PGDATABASE:?Set PGDATABASE to the disposable test database}"
[[ "$PGDATABASE" == meta_render_ci ]] || { echo "Refusing non-test database"; exit 1; }
psql -X -v ON_ERROR_STOP=1 -f community/server/meta-render-store.candidate.sql
psql -X -v ON_ERROR_STOP=1 <<'SQL'
CREATE ROLE meta_ci_browser NOLOGIN;
CREATE ROLE meta_ci_server NOLOGIN;
GRANT USAGE ON SCHEMA community_render_private TO meta_ci_server;
GRANT SELECT, INSERT, DELETE ON community_render_private.grants TO meta_ci_server;
GRANT SELECT, INSERT, UPDATE ON community_render_private.quota TO meta_ci_server;
GRANT EXECUTE ON FUNCTION community_render_private.charge(text,text),
 community_render_private.issue_grant(text,text,text,bigint,text,bigint),
 community_render_private.take_grant(text,text) TO meta_ci_server;
-- Allow the candidate's new global budget when present.
DO $$
BEGIN
 IF to_regclass('community_render_private.global_quota') IS NOT NULL THEN
  GRANT SELECT, INSERT, UPDATE ON community_render_private.global_quota TO meta_ci_server;
  GRANT EXECUTE ON FUNCTION community_render_private.charge_global(text) TO meta_ci_server;
 END IF;
END $$;
DO $$
BEGIN
 IF has_schema_privilege('meta_ci_browser','community_render_private','USAGE')
 OR has_table_privilege('meta_ci_browser','community_render_private.grants','SELECT')
 OR has_function_privilege('meta_ci_browser','community_render_private.take_grant(text,text)','EXECUTE')
 OR has_function_privilege('meta_ci_server','community_render_private.purge_expired()','EXECUTE')
 THEN RAISE EXCEPTION 'Unexpected role privileges'; END IF;
END $$;
SET ROLE meta_ci_server;
DO $$
DECLARE exp bigint; n integer;
BEGIN
 exp := floor(extract(epoch FROM clock_timestamp())*1000)::bigint+20000;
 IF NOT community_render_private.issue_grant(repeat('a',64),repeat('b',64),'fixture',1,repeat('c',64),exp)
 THEN RAISE EXCEPTION 'issue failed'; END IF;
 IF community_render_private.issue_grant(repeat('a',64),repeat('b',64),'fixture',1,repeat('c',64),exp)
 THEN RAISE EXCEPTION 'duplicate accepted'; END IF;
 SELECT count(*) INTO n FROM community_render_private.take_grant(repeat('a',64),repeat('d',64));
 IF n<>0 THEN RAISE EXCEPTION 'wrong session consumed'; END IF;
 SELECT count(*) INTO n FROM community_render_private.take_grant(repeat('a',64),repeat('b',64));
 IF n<>1 THEN RAISE EXCEPTION 'correct session failed'; END IF;
 SELECT count(*) INTO n FROM community_render_private.take_grant(repeat('a',64),repeat('b',64));
 IF n<>0 THEN RAISE EXCEPTION 'replay accepted'; END IF;
 IF community_render_private.issue_grant(repeat('e',64),repeat('b',64),'fixture',1,repeat('c',64),exp+60000)
 THEN RAISE EXCEPTION 'excessive TTL accepted'; END IF;
END $$;
RESET ROLE;
-- Simulate an already expired database record, with no sleep.
INSERT INTO community_render_private.grants VALUES(repeat('e',64),repeat('f',64),'expired',1,repeat('c',64),1);
SET ROLE meta_ci_server;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM community_render_private.take_grant(repeat('e',64),repeat('f',64)))
 THEN RAISE EXCEPTION 'expired grant accepted'; END IF;
END $$;
RESET ROLE;
SELECT community_render_private.purge_expired();
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM community_render_private.grants WHERE digest=repeat('e',64))
 THEN RAISE EXCEPTION 'purge failed'; END IF;
END $$;
SQL
# Use a fresh quota window for deterministic exact counts.
second=$(psql -X -Atqc "SELECT floor(extract(second FROM clock_timestamp()))::int")
if (( second >= 45 )); then sleep "$((61-second))"; fi
psql -X -v ON_ERROR_STOP=1 <<'SQL'
SET ROLE meta_ci_server;
DO $$
DECLARE i integer; result boolean; exp bigint; n integer;
BEGIN
 FOR i IN 1..11 LOOP
  exp := floor(extract(epoch FROM clock_timestamp())*1000)::bigint+20000;
  result:=community_render_private.issue_grant(lpad(to_hex(i),64,'0'),repeat('1',64),'quota',1,repeat('c',64),exp);
  IF result IS DISTINCT FROM (i<=10) THEN RAISE EXCEPTION 'issue quota mismatch at %',i; END IF;
 END LOOP;
 FOR i IN 1..30 LOOP
  SELECT count(*) INTO n FROM community_render_private.take_grant(repeat('9',64),repeat('2',64));
  IF n<>0 THEN RAISE EXCEPTION 'missing grant returned'; END IF;
 END LOOP;
 exp := floor(extract(epoch FROM clock_timestamp())*1000)::bigint+20000;
 IF NOT community_render_private.issue_grant(repeat('3',64),repeat('2',64),'quota',1,repeat('c',64),exp)
 THEN RAISE EXCEPTION 'issue fixture failed'; END IF;
 SELECT count(*) INTO n FROM community_render_private.take_grant(repeat('3',64),repeat('2',64));
 IF n<>0 THEN RAISE EXCEPTION 'take quota bypass'; END IF;
END $$;
RESET ROLE;
-- The denied attempt must not burn the grant.
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM community_render_private.grants WHERE digest=repeat('3',64))
 THEN RAISE EXCEPTION 'quota denial burned grant'; END IF;
END $$;
SQL
# Eight distinct connections race for the same grant.
psql -X -v ON_ERROR_STOP=1 -Atqc "SET ROLE meta_ci_server; SELECT community_render_private.issue_grant(repeat('4',64),repeat('5',64),'race',1,repeat('6',64),floor(extract(epoch FROM clock_timestamp())*1000)::bigint+25000)" | grep -qx t
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
pids=()
for i in {1..8}; do
 psql -X -v ON_ERROR_STOP=1 -Atqc "SET ROLE meta_ci_server; SELECT count(*) FROM community_render_private.take_grant(repeat('4',64),repeat('5',64))" > "$tmp/$i" &
 pids+=("$!")
done
for pid in "${pids[@]}"; do wait "$pid"; done
[[ $(grep -hxc 1 "$tmp/"* | awk '{sum+=$1} END{print sum}') == 1 ]]
[[ $(grep -hxc 0 "$tmp/"* | awk '{sum+=$1} END{print sum}') == 7 ]]
echo "PostgreSQL Meta grant checks passed"
