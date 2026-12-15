#!/usr/bin/env bash
set -euo pipefail
[[ "$PGDATABASE" == meta_render_ci ]] || { echo "Refusing non-test database"; exit 1; }
psql -X -v ON_ERROR_STOP=1 -f community/server/meta-channel-store.candidate.sql
psql -X -v ON_ERROR_STOP=1 <<'SQL'
CREATE ROLE channel_ci_browser NOLOGIN;
CREATE ROLE channel_ci_app NOLOGIN;
GRANT USAGE ON SCHEMA community_channel_private TO channel_ci_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON community_channel_private.channels TO channel_ci_app;
GRANT EXECUTE ON FUNCTION community_channel_private.insert_once(text,text,text,bigint,text,bigint),community_channel_private.take_once(text) TO channel_ci_app;
DO $$ BEGIN
 IF has_schema_privilege('channel_ci_browser','community_channel_private','USAGE')
 OR has_table_privilege('channel_ci_browser','community_channel_private.channels','SELECT')
 OR has_function_privilege('channel_ci_browser','community_channel_private.take_once(text)','EXECUTE')
 OR has_function_privilege('channel_ci_app','community_channel_private.purge_expired()','EXECUTE')
 THEN RAISE EXCEPTION 'unexpected privileges'; END IF;
END $$;
SET ROLE channel_ci_app;
DO $$
DECLARE exp bigint; n integer;
BEGIN
 exp:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint+9000;
 IF NOT community_channel_private.insert_once(repeat('a',64),repeat('b',64),'fixture',2,repeat('c',64),exp) THEN RAISE EXCEPTION 'insert failed'; END IF;
 IF community_channel_private.insert_once(repeat('a',64),repeat('b',64),'fixture',2,repeat('c',64),exp) THEN RAISE EXCEPTION 'duplicate accepted'; END IF;
 IF community_channel_private.insert_once(repeat('d',64),repeat('b',64),'fixture',2,repeat('c',64),exp+60000) THEN RAISE EXCEPTION 'excessive TTL'; END IF;
 IF community_channel_private.insert_once(repeat('d',64),'raw','fixture',2,repeat('c',64),exp) THEN RAISE EXCEPTION 'raw session accepted'; END IF;
 IF EXISTS(SELECT 1 FROM community_channel_private.take_once(repeat('d',64))) THEN RAISE EXCEPTION 'wrong channel'; END IF;
 SELECT count(*) INTO n FROM community_channel_private.take_once(repeat('a',64)) WHERE session_digest=repeat('b',64) AND post_id='fixture' AND revision=2 AND key_digest=repeat('c',64);
 IF n<>1 THEN RAISE EXCEPTION 'binding mismatch'; END IF;
 IF EXISTS(SELECT 1 FROM community_channel_private.take_once(repeat('a',64))) THEN RAISE EXCEPTION 'replay accepted'; END IF;
 IF community_channel_private.insert_once(repeat('a',64),repeat('b',64),'fixture',2,repeat('c',64),exp) THEN RAISE EXCEPTION 'tombstone bypass'; END IF;
END $$;
RESET ROLE;
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM community_channel_private.channels WHERE channel_digest=repeat('a',64) AND consumed AND session_digest IS NULL AND post_id IS NULL AND revision IS NULL AND key_digest IS NULL)
 THEN RAISE EXCEPTION 'binding not erased'; END IF;
END $$;
INSERT INTO community_channel_private.channels VALUES(repeat('e',64),repeat('b',64),'expired',1,repeat('c',64),1,false);
SET ROLE channel_ci_app;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM community_channel_private.take_once(repeat('e',64))) THEN RAISE EXCEPTION 'expired accepted'; END IF;
END $$;
RESET ROLE;
SELECT community_channel_private.purge_expired();
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM community_channel_private.channels WHERE channel_digest=repeat('e',64)) THEN RAISE EXCEPTION 'purge failed'; END IF;
END $$;
SQL
psql -X -v ON_ERROR_STOP=1 -Atqc "SET ROLE channel_ci_app; SELECT community_channel_private.insert_once(repeat('f',64),repeat('b',64),'race',1,repeat('c',64),floor(extract(epoch FROM clock_timestamp())*1000)::bigint+9500)" | grep -qx t
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
pids=()
for i in {1..8}; do
 psql -X -v ON_ERROR_STOP=1 -Atqc "SET ROLE channel_ci_app; SELECT count(*) FROM community_channel_private.take_once(repeat('f',64))" > "$tmp/$i" &
 pids+=("$!")
done
for pid in "${pids[@]}"; do wait "$pid"; done
[[ $(grep -hxc 1 "$tmp/"* | awk '{sum+=$1} END{print sum}') == 1 ]]
[[ $(grep -hxc 0 "$tmp/"* | awk '{sum+=$1} END{print sum}') == 7 ]]
psql -X -v ON_ERROR_STOP=1 <<'SQL'
TRUNCATE community_channel_private.channels;
INSERT INTO community_channel_private.channels(channel_digest,expires_at_ms,consumed)
SELECT lpad(to_hex(i),64,'0'),floor(extract(epoch FROM clock_timestamp())*1000)::bigint+9000,true FROM generate_series(1,3000) i;
SET ROLE channel_ci_app;
DO $$ BEGIN
 IF community_channel_private.insert_once(repeat('a',64),repeat('b',64),'capacity',1,repeat('c',64),floor(extract(epoch FROM clock_timestamp())*1000)::bigint+9000)
 THEN RAISE EXCEPTION 'capacity bypass'; END IF;
END $$;
RESET ROLE;
SQL
echo "PostgreSQL Meta channel registry checks passed"
