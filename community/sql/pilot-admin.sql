-- A6: owner-managed moderator assignments, isolated test proposal only.
-- Apply after pilot-review.sql. Never expose this schema before independent
-- security review and verified identity/MFA integration with Supabase.
begin;
create role noor_community_admin_owner nologin noinherit nobypassrls;
grant usage on schema noor_community, noor_community_api, auth to noor_community_admin_owner;
grant execute on function auth.uid(),auth.jwt() to noor_community_admin_owner;

-- Founder identities are provisioned out of band by a trusted operator.
-- There is deliberately no RPC to appoint or remove a founder.
create table noor_community.founders (
  user_id uuid primary key references noor_community.members(user_id) on delete restrict,
  created_at timestamptz not null default now()
);
create table noor_community.moderator_role_audit (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references noor_community.members(user_id) on delete set null,
  target_id uuid references noor_community.members(user_id) on delete set null,
  enabled boolean not null,
  reason text not null check (char_length(btrim(reason)) between 1 and 500),
  created_at timestamptz not null default now()
);
alter table noor_community.founders enable row level security;
alter table noor_community.founders force row level security;
alter table noor_community.moderator_role_audit enable row level security;
alter table noor_community.moderator_role_audit force row level security;
revoke all on noor_community.founders,noor_community.moderator_role_audit from public,anon,authenticated;
grant select on noor_community.founders,noor_community.members to noor_community_admin_owner;
grant update(moderator) on noor_community.members to noor_community_admin_owner;
grant insert on noor_community.moderator_role_audit to noor_community_admin_owner;
create policy admin_founder_read on noor_community.founders for select to noor_community_admin_owner using (true);
create policy admin_member_read on noor_community.members for select to noor_community_admin_owner using (true);
create policy admin_member_update on noor_community.members for update to noor_community_admin_owner
 using (not exists(select 1 from noor_community.founders f where f.user_id=members.user_id))
 with check (not exists(select 1 from noor_community.founders f where f.user_id=members.user_id));
create policy admin_audit_insert on noor_community.moderator_role_audit for insert to noor_community_admin_owner with check (true);

create function noor_community_api.require_founder()
returns uuid language plpgsql security definer set search_path=pg_catalog as $admin$
declare uid uuid := auth.uid();
begin
  if uid is null or (auth.jwt()->>'aal') is distinct from 'aal2' or not exists(
    select 1 from noor_community.founders f join noor_community.members m on m.user_id=f.user_id
      where f.user_id=uid and m.eligible and not m.suspended
  ) then raise exception 'founder MFA access required' using errcode='42501'; end if;
  return uid;
end $admin$;
alter function noor_community_api.require_founder() owner to noor_community_admin_owner;
revoke all on function noor_community_api.require_founder() from public,anon,authenticated;

create function noor_community_api.set_moderator(target uuid, enabled boolean, reason text)
returns boolean language plpgsql security definer set search_path=pg_catalog as $admin$
declare uid uuid := noor_community_api.require_founder(); cleaned text := btrim(reason); changed uuid;
begin
  if target is null or enabled is null or cleaned is null or char_length(cleaned) not between 1 and 500
    or octet_length(cleaned)>2000 then raise exception 'invalid role change' using errcode='22023'; end if;
  if target=uid or exists(select 1 from noor_community.founders where user_id=target) then
    raise exception 'founder role protected' using errcode='42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('noor-community-role:'||target::text,0));
  perform noor_community_api.require_founder();
  if not exists(select 1 from noor_community.members where user_id=target and (not enabled or (eligible and not suspended))) then
    raise exception 'member not eligible for role change' using errcode='42501';
  end if;
  update noor_community.members m set moderator=enabled
    where m.user_id=target and m.moderator is distinct from enabled and (not enabled or (m.eligible and not m.suspended))
    returning m.user_id into changed;
  if changed is null then return false; end if;
  insert into noor_community.moderator_role_audit(actor_id,target_id,enabled,reason)
    values(uid,changed,enabled,cleaned);
  return true;
end $admin$;
alter function noor_community_api.set_moderator(uuid,boolean,text) owner to noor_community_admin_owner;
revoke all on function noor_community_api.set_moderator(uuid,boolean,text) from public,anon,authenticated;
grant execute on function noor_community_api.set_moderator(uuid,boolean,text) to authenticated;
commit;
