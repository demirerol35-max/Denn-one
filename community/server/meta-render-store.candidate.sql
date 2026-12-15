-- A15q candidate only: apply via reviewed database migration, never the public API.
-- Provision a dedicated trusted server role separately. No browser role grants.
BEGIN;
CREATE SCHEMA IF NOT EXISTS community_render_private;
REVOKE ALL ON SCHEMA community_render_private FROM PUBLIC;
CREATE TABLE IF NOT EXISTS community_render_private.grants (
  digest text PRIMARY KEY CHECK (digest ~ '^[0-9a-f]{64}$'),
  session_digest text NOT NULL CHECK (session_digest ~ '^[0-9a-f]{64}$'),
  post_id text NOT NULL CHECK (char_length(post_id) BETWEEN 1 AND 128),
  revision bigint NOT NULL CHECK (revision BETWEEN 1 AND 9007199254740991),
  key_digest text NOT NULL CHECK (key_digest ~ '^[0-9a-f]{64}$'),
  expires_at_ms bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS meta_grants_expiry_idx ON community_render_private.grants(expires_at_ms);
CREATE TABLE IF NOT EXISTS community_render_private.quota (
  session_digest text NOT NULL CHECK (session_digest ~ '^[0-9a-f]{64}$'),
  action text NOT NULL CHECK (action IN ('issue','take')),
  bucket timestamptz NOT NULL,
  attempts integer NOT NULL CHECK (attempts BETWEEN 1 AND 30),
  PRIMARY KEY(session_digest,action,bucket)
);
CREATE INDEX IF NOT EXISTS meta_quota_bucket_idx ON community_render_private.quota(bucket);
REVOKE ALL ON ALL TABLES IN SCHEMA community_render_private FROM PUBLIC;

-- Shared budget across all verified sessions, after the per-session budget.
-- Conservative candidate limits; capacity tuning and gateway limits remain required.
CREATE TABLE IF NOT EXISTS community_render_private.global_quota (
  action text NOT NULL CHECK (action IN ('issue','take')),
  bucket timestamptz NOT NULL,
  attempts integer NOT NULL CHECK (attempts BETWEEN 1 AND 1200),
  PRIMARY KEY(action,bucket)
);
CREATE INDEX IF NOT EXISTS meta_global_quota_bucket_idx ON community_render_private.global_quota(bucket);
REVOKE ALL ON community_render_private.global_quota FROM PUBLIC;
CREATE OR REPLACE FUNCTION community_render_private.charge_global(p_action text)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE charged integer; cap integer;
BEGIN
  IF p_action = 'issue' THEN cap := 300;
  ELSIF p_action = 'take' THEN cap := 1200;
  ELSE RETURN false; END IF;
  INSERT INTO community_render_private.global_quota AS q(action,bucket,attempts)
  VALUES(p_action,date_trunc('minute',clock_timestamp()),1)
  ON CONFLICT(action,bucket) DO UPDATE SET attempts=q.attempts+1
  WHERE q.attempts < cap RETURNING attempts INTO charged;
  RETURN charged IS NOT NULL;
END;
$$;

-- An atomic upsert serializes concurrent attempts per session/action/minute.
-- Fixed-window quotas are not a substitute for gateway/global abuse limits.
CREATE OR REPLACE FUNCTION community_render_private.charge(p_session text,p_action text)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE charged integer; cap integer;
BEGIN
  IF p_session IS NULL OR p_session !~ '^[0-9a-f]{64}$' THEN RETURN false; END IF;
  IF p_action = 'issue' THEN cap := 10;
  ELSIF p_action = 'take' THEN cap := 30;
  ELSE RETURN false; END IF;
  INSERT INTO community_render_private.quota AS q(session_digest,action,bucket,attempts)
  VALUES(p_session,p_action,date_trunc('minute',clock_timestamp()),1)
  ON CONFLICT(session_digest,action,bucket) DO UPDATE SET attempts=q.attempts+1
  WHERE q.attempts < cap RETURNING attempts INTO charged;
  RETURN charged IS NOT NULL;
END;
$$;

CREATE OR REPLACE FUNCTION community_render_private.issue_grant(
  p_digest text,p_session text,p_id text,p_revision bigint,p_key text,p_expiry bigint
) RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE db_now bigint; inserted integer;
BEGIN
  IF NOT community_render_private.charge(p_session,'issue') THEN RETURN false; END IF;
  IF NOT community_render_private.charge_global('issue') THEN RETURN false; END IF;
  db_now := floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
  IF p_expiry IS NULL OR p_expiry <= db_now OR p_expiry > db_now+30000 THEN RETURN false; END IF;
  INSERT INTO community_render_private.grants(digest,session_digest,post_id,revision,key_digest,expires_at_ms)
  VALUES(p_digest,p_session,p_id,p_revision,p_key,p_expiry)
  ON CONFLICT(digest) DO NOTHING;
  GET DIAGNOSTICS inserted = ROW_COUNT;
  RETURN inserted = 1;
END;
$$;

-- DELETE ... RETURNING is the single atomic consume. Wrong sessions do not
-- burn another session's grant, but every well-formed attempt is charged.
CREATE OR REPLACE FUNCTION community_render_private.take_grant(p_digest text,p_session text)
RETURNS TABLE(digest text,session_digest text,post_id text,revision bigint,key_digest text,expires_at_ms bigint)
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
BEGIN
  IF NOT community_render_private.charge(p_session,'take') THEN RETURN; END IF;
  IF NOT community_render_private.charge_global('take') THEN RETURN; END IF;
  RETURN QUERY DELETE FROM community_render_private.grants AS g
    WHERE g.digest=p_digest AND g.session_digest=p_session
      AND g.expires_at_ms > floor(extract(epoch FROM clock_timestamp())*1000)::bigint
    RETURNING g.digest,g.session_digest,g.post_id,g.revision,g.key_digest,g.expires_at_ms;
END;
$$;

-- Schedule separately, using a trusted maintenance role, once production is ready.
CREATE OR REPLACE FUNCTION community_render_private.purge_expired()
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
BEGIN
  DELETE FROM community_render_private.grants
    WHERE expires_at_ms <= floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
  DELETE FROM community_render_private.quota WHERE bucket < date_trunc('minute',clock_timestamp())-interval '2 minutes';
  DELETE FROM community_render_private.global_quota WHERE bucket < date_trunc('minute',clock_timestamp())-interval '2 minutes';
END;
$$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA community_render_private FROM PUBLIC;
COMMIT;
