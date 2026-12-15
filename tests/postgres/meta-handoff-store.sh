#!/usr/bin/env bash
set -euo pipefail
[[ "$PGDATABASE" == meta_render_ci ]] || { echo "Refusing non-test database"; exit 1; }
psql -X -v ON_ERROR_STOP=1 -f community/server/meta-handoff-store.candidate.sql
psql -X -v ON_ERROR_STOP=1 <<'SQL'
CREATE ROLE handoff_ci_browser NOLOGIN;
CREATE ROLE handoff_ci_renderer NOLOGIN;
GRANT USAGE ON SCHEMA community_handoff_private TO handoff_ci_renderer;
GRANT SELECT, INSERT, UPDATE, DELETE ON community_handoff_private.documents TO handoff_ci_renderer;
GRANT EXECUTE ON FUNCTION community_handoff_private.insert_once(text,bigint,jsonb),community_handoff_private.take_once(text) TO handoff_ci_renderer;
DO $$ BEGIN
 IF has_schema_privilege('handoff_ci_browser','community_handoff_private','USAGE')
 OR has_table_privilege('handoff_ci_browser','community_handoff_private.documents','SELECT')
 OR has_function_privilege('handoff_ci_browser','community_handoff_private.take_once(text)','EXECUTE')
 OR has_function_privilege('handoff_ci_renderer','community_handoff_private.purge_expired()','EXECUTE')
 THEN RAISE EXCEPTION 'unexpected privileges'; END IF;
END $$;
SET ROLE handoff_ci_renderer;
DO $$
DECLARE exp bigint; n integer;
BEGIN
 exp:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint+9000;
 IF NOT community_handoff_private.insert_once(repeat('a',64),exp,'{"body":"fixture"}') THEN RAISE EXCEPTION 'insert failed'; END IF;
 IF community_handoff_private.insert_once(repeat('a',64),exp,'{}') THEN RAISE EXCEPTION 'duplicate accepted'; END IF;
 IF community_handoff_private.insert_once(repeat('b',64),exp+60000,'{}') THEN RAISE EXCEPTION 'long expiry accepted'; END IF;
 SELECT count(*) INTO n FROM community_handoff_private.take_once(repeat('b',64));
 IF n<>0 THEN RAISE EXCEPTION 'wrong proof'; END IF;
 SELECT count(*) INTO n FROM community_handoff_private.take_once(repeat('a',64)) WHERE document->>'body'='fixture';
 IF n<>1 THEN RAISE EXCEPTION 'claim failed'; END IF;
 IF EXISTS(SELECT 1 FROM community_handoff_private.take_once(repeat('a',64))) THEN RAISE EXCEPTION 'replay accepted'; END IF;
 IF community_handoff_private.insert_once(repeat('a',64),exp,'{}') THEN RAISE EXCEPTION 'tombstone bypass'; END IF;
END $$;
RESET ROLE;
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM community_handoff_private.documents WHERE channel_digest=repeat('a',64) AND consumed AND document IS NULL)
 THEN RAISE EXCEPTION 'document not erased'; END IF;
END $$;
INSERT INTO community_handoff_private.documents VALUES(repeat('e',64),1,'{}',false);
SET ROLE handoff_ci_renderer;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM community_handoff_private.take_once(repeat('e',64))) THEN RAISE EXCEPTION 'expired accepted'; END IF;
END $$;
RESET ROLE;
SELECT community_handoff_private.purge_expired();
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM community_handoff_private.documents WHERE channel_digest=repeat('e',64)) THEN RAISE EXCEPTION 'purge failed'; END IF;
END $$;
SQL
psql -X -v ON_ERROR_STOP=1 -Atqc "SET ROLE handoff_ci_renderer; SELECT community_handoff_private.insert_once(repeat('c',64),floor(extract(epoch FROM clock_timestamp())*1000)::bigint+9500,'{}')" | grep -qx t
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
pids=()
for i in {1..8}; do
 psql -X -v ON_ERROR_STOP=1 -Atqc "SET ROLE handoff_ci_renderer; SELECT count(*) FROM community_handoff_private.take_once(repeat('c',64))" > "$tmp/$i" &
 pids+=("$!")
done
for pid in "${pids[@]}"; do wait "$pid"; done
[[ $(grep -hxc 1 "$tmp/"* | awk '{sum+=$1} END{print sum}') == 1 ]]
[[ $(grep -hxc 0 "$tmp/"* | awk '{sum+=$1} END{print sum}') == 7 ]]
psql -X -v ON_ERROR_STOP=1 <<'SQL'
TRUNCATE community_handoff_private.documents;
INSERT INTO community_handoff_private.documents
SELECT lpad(to_hex(i),64,'0'),floor(extract(epoch FROM clock_timestamp())*1000)::bigint+9000,NULL,true
FROM generate_series(1,3000) i;
SET ROLE handoff_ci_renderer;
DO $$ BEGIN
 IF community_handoff_private.insert_once(repeat('f',64),floor(extract(epoch FROM clock_timestamp())*1000)::bigint+9000,'{}')
 THEN RAISE EXCEPTION 'capacity bypass'; END IF;
END $$;
RESET ROLE;
SQL
echo "PostgreSQL Meta private handoff checks passed"
