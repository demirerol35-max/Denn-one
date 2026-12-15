-- Application-side registry candidate. Never expose through public API schemas.
BEGIN;
CREATE SCHEMA IF NOT EXISTS community_channel_private;
REVOKE ALL ON SCHEMA community_channel_private FROM PUBLIC;
CREATE TABLE IF NOT EXISTS community_channel_private.channels (
 channel_digest text PRIMARY KEY CHECK(channel_digest ~ '^[0-9a-f]{64}$'),
 session_digest text CHECK(session_digest ~ '^[0-9a-f]{64}$'),
 post_id text CHECK(length(post_id) BETWEEN 1 AND 128),
 revision bigint CHECK(revision BETWEEN 1 AND 9007199254740991),
 key_digest text CHECK(key_digest ~ '^[0-9a-f]{64}$'),
 expires_at_ms bigint NOT NULL,
 consumed boolean NOT NULL DEFAULT false,
 CHECK ((consumed AND session_digest IS NULL AND post_id IS NULL AND revision IS NULL AND key_digest IS NULL)
 OR (NOT consumed AND session_digest IS NOT NULL AND post_id IS NOT NULL AND revision IS NOT NULL AND key_digest IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS channels_expiry_idx ON community_channel_private.channels(expires_at_ms);
REVOKE ALL ON ALL TABLES IN SCHEMA community_channel_private FROM PUBLIC;
-- Bound admission across processes. The provisional cap includes tombstones.
CREATE OR REPLACE FUNCTION community_channel_private.insert_once(p_channel text,p_session text,p_post text,p_revision bigint,p_key text,p_expiry bigint)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $$
DECLARE db_now bigint; n integer;
BEGIN
 IF p_channel IS NULL OR p_channel !~ '^[0-9a-f]{64}$'
 OR p_session IS NULL OR p_session !~ '^[0-9a-f]{64}$'
 OR p_key IS NULL OR p_key !~ '^[0-9a-f]{64}$'
 OR p_post IS NULL OR length(p_post) NOT BETWEEN 1 AND 128
 OR p_revision IS NULL OR p_revision NOT BETWEEN 1 AND 9007199254740991 THEN RETURN false; END IF;
 PERFORM pg_advisory_xact_lock(60151,2);
 db_now:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
 IF p_expiry IS NULL OR p_expiry<=db_now OR p_expiry>db_now+10000 THEN RETURN false; END IF;
 DELETE FROM community_channel_private.channels WHERE expires_at_ms<=db_now;
 IF (SELECT count(*) FROM community_channel_private.channels)>=3000 THEN RETURN false; END IF;
 INSERT INTO community_channel_private.channels(channel_digest,session_digest,post_id,revision,key_digest,expires_at_ms)
 VALUES(p_channel,p_session,p_post,p_revision,p_key,p_expiry) ON CONFLICT(channel_digest) DO NOTHING;
 GET DIAGNOSTICS n=ROW_COUNT;
 RETURN n=1;
END;
$$;
CREATE OR REPLACE FUNCTION community_channel_private.take_once(p_channel text)
RETURNS TABLE(channel_digest text,session_digest text,post_id text,revision bigint,key_digest text,expires_at_ms bigint)
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $$
DECLARE r community_channel_private.channels%ROWTYPE;
BEGIN
 IF p_channel IS NULL OR p_channel !~ '^[0-9a-f]{64}$' THEN RETURN; END IF;
 SELECT c.* INTO r FROM community_channel_private.channels c WHERE c.channel_digest=p_channel FOR UPDATE;
 IF NOT FOUND OR r.consumed OR r.expires_at_ms<=floor(extract(epoch FROM clock_timestamp())*1000)::bigint THEN RETURN; END IF;
 UPDATE community_channel_private.channels c SET consumed=true,session_digest=NULL,post_id=NULL,revision=NULL,key_digest=NULL
 WHERE c.channel_digest=p_channel;
 RETURN QUERY SELECT r.channel_digest,r.session_digest,r.post_id,r.revision,r.key_digest,r.expires_at_ms;
END;
$$;
-- Schedule separately on a private maintenance connection.
CREATE OR REPLACE FUNCTION community_channel_private.purge_expired()
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $$
BEGIN
 PERFORM pg_advisory_xact_lock(60151,2);
 DELETE FROM community_channel_private.channels WHERE expires_at_ms<=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
END;
$$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA community_channel_private FROM PUBLIC;
COMMIT;
