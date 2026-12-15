-- Isolated renderer database candidate. Do not apply to a public API schema.
BEGIN;
CREATE SCHEMA IF NOT EXISTS community_handoff_private;
REVOKE ALL ON SCHEMA community_handoff_private FROM PUBLIC;
CREATE TABLE IF NOT EXISTS community_handoff_private.documents (
 channel_digest text PRIMARY KEY CHECK(channel_digest ~ '^[0-9a-f]{64}$'),
 expires_at_ms bigint NOT NULL,
 document jsonb,
 consumed boolean NOT NULL DEFAULT false,
 CHECK ((consumed AND document IS NULL) OR (NOT consumed AND document IS NOT NULL)),
 CHECK (document IS NULL OR (jsonb_typeof(document)='object' AND octet_length(document::text)<=16384))
);
CREATE INDEX IF NOT EXISTS handoff_expiry_idx ON community_handoff_private.documents(expires_at_ms);
REVOKE ALL ON ALL TABLES IN SCHEMA community_handoff_private FROM PUBLIC;

-- Serialize admission and purge so a flood cannot grow the table without bound.
-- The 3000-row limit includes unexpired tombstones; tune before production.
CREATE OR REPLACE FUNCTION community_handoff_private.insert_once(p_digest text,p_expiry bigint,p_document jsonb)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $$
DECLARE db_now bigint; n integer;
BEGIN
 IF p_digest IS NULL OR p_digest !~ '^[0-9a-f]{64}$' OR p_document IS NULL
 OR jsonb_typeof(p_document)<>'object' OR octet_length(p_document::text)>16384 THEN RETURN false; END IF;
 PERFORM pg_advisory_xact_lock(60151,1);
 db_now:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
 IF p_expiry IS NULL OR p_expiry<=db_now OR p_expiry>db_now+10000 THEN RETURN false; END IF;
 DELETE FROM community_handoff_private.documents WHERE expires_at_ms<=db_now;
 IF (SELECT count(*) FROM community_handoff_private.documents)>=3000 THEN RETURN false; END IF;
 INSERT INTO community_handoff_private.documents(channel_digest,expires_at_ms,document)
 VALUES(p_digest,p_expiry,p_document) ON CONFLICT(channel_digest) DO NOTHING;
 GET DIAGNOSTICS n=ROW_COUNT;
 RETURN n=1;
END;
$$;

-- Row lock serializes claims. Erase the document immediately, keep a tombstone
-- until the signed envelope expires so a replay cannot recreate the document.
CREATE OR REPLACE FUNCTION community_handoff_private.take_once(p_digest text)
RETURNS TABLE(channel_digest text,expires_at_ms bigint,document jsonb)
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $$
DECLARE r community_handoff_private.documents%ROWTYPE;
BEGIN
 IF p_digest IS NULL OR p_digest !~ '^[0-9a-f]{64}$' THEN RETURN; END IF;
 SELECT d.* INTO r FROM community_handoff_private.documents d
 WHERE d.channel_digest=p_digest FOR UPDATE;
 IF NOT FOUND OR r.consumed OR r.expires_at_ms<=floor(extract(epoch FROM clock_timestamp())*1000)::bigint THEN RETURN; END IF;
 UPDATE community_handoff_private.documents d SET consumed=true,document=NULL
 WHERE d.channel_digest=p_digest;
 RETURN QUERY SELECT r.channel_digest,r.expires_at_ms,r.document;
END;
$$;

-- Schedule on a private maintenance connection to remove idle expired rows.
CREATE OR REPLACE FUNCTION community_handoff_private.purge_expired()
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $$
BEGIN
 PERFORM pg_advisory_xact_lock(60151,1);
 DELETE FROM community_handoff_private.documents
 WHERE expires_at_ms<=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
END;
$$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA community_handoff_private FROM PUBLIC;
COMMIT;
