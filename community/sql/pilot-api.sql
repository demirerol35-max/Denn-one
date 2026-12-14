-- A3: isolated pilot API proposal, not a production migration.
-- Apply after pilot-schema.sql in a disposable Supabase-compatible database.
-- The API schema must NOT be added to PostgREST exposed schemas yet.
begin;
create role noor_community_rpc_owner nologin noinherit nobypassrls;
create schema noor_community_api;
revoke all on schema noor_community_api from public, anon, authenticated;
grant usage on schema noor_community_api to authenticated, noor_community_rpc_owner;
grant usage on schema noor_community, auth to noor_community_rpc_owner;
grant execute on function auth.uid() to noor_community_rpc_owner;
alter default privileges in schema noor_community_api revoke execute on functions from public;

-- Narrow owner grants and policies; no role/status changes, no deletion, no
-- access to reports, moderation, reactions or private religious data.
grant select on noor_community.members to noor_community_rpc_owner;
grant select, insert on noor_community.rules_acceptances to noor_community_rpc_owner;
grant select, insert on noor_community.profiles to noor_community_rpc_owner;
grant update(pseudonym) on noor_community.profiles to noor_community_rpc_owner;
grant select, insert on noor_community.posts to noor_community_rpc_owner;
create policy rpc_members_read on noor_community.members for select to noor_community_rpc_owner using (true);
create policy rpc_rules_read on noor_community.rules_acceptances for select to noor_community_rpc_owner using (true);
create policy rpc_rules_insert on noor_community.rules_acceptances for insert to noor_community_rpc_owner with check (true);
create policy rpc_profiles_read on noor_community.profiles for select to noor_community_rpc_owner using (true);
create policy rpc_profiles_insert on noor_community.profiles for insert to noor_community_rpc_owner with check (true);
create policy rpc_profiles_update on noor_community.profiles for update to noor_community_rpc_owner using (true) with check (true);
create policy rpc_posts_read on noor_community.posts for select to noor_community_rpc_owner using (true);
create policy rpc_posts_insert on noor_community.posts for insert to noor_community_rpc_owner with check (status='pending' and revision=1);

-- Internal helper, not callable by clients. Identity comes from auth.uid(),
-- never from a caller argument. All security definers use a fixed search_path.
create function noor_community_api.require_member(require_rules boolean)
returns uuid language plpgsql security definer set search_path = pg_catalog as $$
declare uid uuid := auth.uid();
begin
  if uid is null or not exists(select 1 from noor_community.members where user_id=uid and eligible and not suspended) then
    raise exception 'community access denied' using errcode='42501';
  end if;
  if require_rules and not exists(select 1 from noor_community.rules_acceptances where user_id=uid and rules_version='pilot-1') then
    raise exception 'community rules acceptance required' using errcode='42501';
  end if;
  return uid;
end $$;

create function noor_community_api.capabilities()
returns jsonb language plpgsql security definer set search_path = pg_catalog as $$
declare uid uuid := auth.uid(); allowed boolean; accepted boolean;
begin
  allowed := uid is not null and exists(select 1 from noor_community.members where user_id=uid and eligible and not suspended);
  accepted := allowed and exists(select 1 from noor_community.rules_acceptances where user_id=uid and rules_version='pilot-1');
  return jsonb_build_object('eligible',allowed,'rulesVersion',case when accepted then 'pilot-1' else null end,'canWrite',accepted);
end $$;

create function noor_community_api.accept_rules(version text)
returns void language plpgsql security definer set search_path = pg_catalog as $$
declare uid uuid := noor_community_api.require_member(false);
begin
  if version is distinct from 'pilot-1' then raise exception 'unsupported rules version' using errcode='22023'; end if;
  insert into noor_community.rules_acceptances(user_id,rules_version) values(uid,'pilot-1') on conflict do nothing;
end $$;

-- Conservative server-side checks for the text-only pilot; not a complete
-- personal-data detector, moderation system, or XSS protection.
create function noor_community_api.clean_text(value text, max_chars integer)
returns text language plpgsql immutable set search_path = pg_catalog as $$
declare cleaned text;
begin
  if value is null or octet_length(value) > max_chars*4 then raise exception 'invalid community text' using errcode='22023'; end if;
  cleaned := normalize(regexp_replace(replace(replace(value,E'\r\n',E'\n'),E'\r',E'\n'),'^[[:space:]]+|[[:space:]]+$','','g'), NFC);
  if char_length(cleaned) not between 1 and max_chars
    or replace(replace(cleaned,E'\n',''),E'\t','') ~ '[[:cntrl:]]'
    or cleaned ~* '([a-z][a-z0-9+.-]*://|www\.|mailto:|[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+)'
    or cleaned ~ U&'[\202A-\202E\2066-\2069]' then
    raise exception 'invalid community text' using errcode='22023';
  end if;
  return cleaned;
end $$;

create function noor_community_api.set_pseudonym(value text)
returns void language plpgsql security definer set search_path = pg_catalog as $$
declare uid uuid := noor_community_api.require_member(true); cleaned text := noor_community_api.clean_text(value,32);
begin
  if char_length(cleaned)<2 or cleaned !~ '^[[:alnum:]][[:alnum:] _.-]*$' then
    raise exception 'invalid pseudonym' using errcode='22023';
  end if;
  insert into noor_community.profiles(user_id,pseudonym) values(uid,cleaned)
  on conflict(user_id) do update set pseudonym=excluded.pseudonym;
end $$;

create function noor_community_api.create_post(category text, body text)
returns uuid language plpgsql security definer set search_path = pg_catalog as $$
declare uid uuid := noor_community_api.require_member(true); cleaned text := noor_community_api.clean_text(body,1500); new_id uuid;
begin
  if category is null or category not in ('reminder','question','mutual-aid','dua-request') then
    raise exception 'invalid category' using errcode='22023';
  end if;
  if not exists(select 1 from noor_community.profiles where user_id=uid) then
    raise exception 'pseudonym required' using errcode='42501';
  end if;
  -- Serialize this member's post submissions; limit is provisional for
  -- the pilot. Production concurrency, retries and abuse controls need review.
  perform pg_advisory_xact_lock(hashtextextended('noor-community-post:'||uid::text,0));
  perform noor_community_api.require_member(true);
  if (select count(*) from noor_community.posts where author_id=uid and created_at >= now()-interval '1 hour') >= 5 then
    raise exception 'post rate limit' using errcode='54000';
  end if;
  insert into noor_community.posts(author_id,category,body) values(uid,category,cleaned) returning id into new_id;
  return new_id;
end $$;

alter function noor_community_api.require_member(boolean) owner to noor_community_rpc_owner;
alter function noor_community_api.capabilities() owner to noor_community_rpc_owner;
alter function noor_community_api.accept_rules(text) owner to noor_community_rpc_owner;
alter function noor_community_api.clean_text(text,integer) owner to noor_community_rpc_owner;
alter function noor_community_api.set_pseudonym(text) owner to noor_community_rpc_owner;
alter function noor_community_api.create_post(text,text) owner to noor_community_rpc_owner;
revoke all on all functions in schema noor_community_api from public, anon, authenticated;
grant execute on function noor_community_api.capabilities(), noor_community_api.accept_rules(text), noor_community_api.set_pseudonym(text), noor_community_api.create_post(text,text) to authenticated;
commit;
