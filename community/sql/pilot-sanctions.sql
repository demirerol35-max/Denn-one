-- A11b: founder decisions and community-only restrictions with automatic expiry.
-- Apply after A11a. Isolated PostgreSQL proposal only; never deploy automatically.
begin;
alter table noor_community.members add column community_banned boolean not null default false;
alter table noor_community.members add column community_suspended_until timestamptz;
alter table noor_community.members add constraint community_restriction_exclusive
  check (not community_banned or community_suspended_until is null);
alter table noor_community.sanction_proposals drop constraint sanction_proposals_status_check;
alter table noor_community.sanction_proposals add constraint sanction_proposals_status_check
  check (status in ('pending','approved','rejected'));
create role noor_community_sanction_owner nologin noinherit nobypassrls;
grant usage on schema noor_community,noor_community_api,auth to noor_community_sanction_owner;
grant execute on function auth.uid(),noor_community_api.require_founder() to noor_community_sanction_owner;
grant select on noor_community.members,noor_community.founders,noor_community.sanction_proposals to noor_community_sanction_owner;
grant update(community_banned,community_suspended_until) on noor_community.members to noor_community_sanction_owner;
grant update(status) on noor_community.sanction_proposals to noor_community_sanction_owner;
create policy sanctions_members_read on noor_community.members for select to noor_community_sanction_owner using (true);
create policy sanctions_founders_read on noor_community.founders for select to noor_community_sanction_owner using (true);
create policy sanctions_member_update on noor_community.members for update to noor_community_sanction_owner
  using (not moderator and not exists(select 1 from noor_community.founders f where f.user_id=members.user_id))
  with check (not moderator and not exists(select 1 from noor_community.founders f where f.user_id=members.user_id));
create policy sanctions_proposal_read on noor_community.sanction_proposals for select to noor_community_sanction_owner using (true);
create policy sanctions_proposal_update on noor_community.sanction_proposals for update to noor_community_sanction_owner
  using (status='pending') with check (status in ('approved','rejected'));

create table noor_community.sanction_decisions (
  proposal_id uuid primary key references noor_community.sanction_proposals(id) on delete cascade,
  member_id uuid not null references noor_community.members(user_id) on delete cascade,
  founder_id uuid references noor_community.members(user_id) on delete set null,
  outcome text not null check (outcome in ('approved','rejected')),
  kind text not null check (kind in ('temporary','permanent')),
  reason text not null check (char_length(btrim(reason)) between 1 and 1000),
  effective_until timestamptz,
  created_at timestamptz not null default now(),
  check ((outcome='approved' and kind='temporary')=(effective_until is not null))
);
alter table noor_community.sanction_decisions enable row level security;
alter table noor_community.sanction_decisions force row level security;
revoke all on noor_community.sanction_decisions from public,anon,authenticated;
grant select,insert on noor_community.sanction_decisions to noor_community_sanction_owner;
create policy sanctions_decisions_read on noor_community.sanction_decisions for select to noor_community_sanction_owner using (true);
create policy sanctions_decisions_insert on noor_community.sanction_decisions for insert to noor_community_sanction_owner with check (true);

create function noor_community_api.decide_sanction(target uuid,outcome text,reason text)
returns boolean language plpgsql security definer set search_path=pg_catalog as $sanction$
declare uid uuid := noor_community_api.require_founder(); cleaned text := btrim(reason);
  proposal noor_community.sanction_proposals%rowtype; expiry timestamptz; changed uuid;
begin
  if target is null or outcome is null or outcome not in ('approved','rejected') or cleaned is null
    or char_length(cleaned) not between 1 and 1000 or octet_length(cleaned)>4000 then
    raise exception 'invalid sanction decision' using errcode='22023';
  end if;
  select * into proposal from noor_community.sanction_proposals where id=target;
  if not found or proposal.moderator_id=uid or proposal.member_id=uid then
    raise exception 'independent founder decision required' using errcode='42501';
  end if;
  -- Same lock as moderator assignment; recheck current eligibility after lock.
  perform pg_advisory_xact_lock(hashtextextended('noor-community-role:'||proposal.member_id::text,0));
  perform noor_community_api.require_founder();
  select * into proposal from noor_community.sanction_proposals where id=target;
  if not found or proposal.status<>'pending' then return false; end if;
  if outcome='approved' then
    if not exists(select 1 from noor_community.members m where m.user_id=proposal.member_id and m.eligible and not m.moderator
      and not m.community_banned and (m.community_suspended_until is null or m.community_suspended_until<=now()))
      or exists(select 1 from noor_community.founders f where f.user_id=proposal.member_id) then
      raise exception 'target no longer eligible for sanction' using errcode='42501';
    end if;
    if proposal.kind='temporary' then expiry := now()+make_interval(hours=>proposal.duration_hours); end if;
    update noor_community.members m set community_banned=(proposal.kind='permanent'),community_suspended_until=expiry
      where m.user_id=proposal.member_id and not m.moderator returning m.user_id into changed;
    if changed is null then raise exception 'target not sanctionable' using errcode='42501'; end if;
  end if;
  update noor_community.sanction_proposals s set status=outcome where s.id=target and s.status='pending' returning s.id into changed;
  if changed is null then raise exception 'proposal changed concurrently' using errcode='40001'; end if;
  insert into noor_community.sanction_decisions(proposal_id,member_id,founder_id,outcome,kind,reason,effective_until)
    values(target,proposal.member_id,uid,outcome,proposal.kind,cleaned,expiry);
  return true;
end $sanction$;

create function noor_community_api.my_sanction_status()
returns jsonb language plpgsql security definer set search_path=pg_catalog as $sanction$
declare uid uuid := auth.uid(); answer jsonb;
begin
  if uid is null then raise exception 'authentication required' using errcode='42501'; end if;
  select jsonb_build_object('banned',m.community_banned,'suspendedUntil',
    case when m.community_suspended_until>now() then m.community_suspended_until else null end,
    'restricted',m.community_banned or coalesce(m.community_suspended_until>now(),false) or m.suspended)
    into answer from noor_community.members m where m.user_id=uid;
  return coalesce(answer,jsonb_build_object('restricted',true));
end $sanction$;

create function noor_community_api.my_sanction_decisions(page_size integer default 30)
returns table(proposal_id uuid,kind text,reason text,effective_until timestamptz,created_at timestamptz)
language plpgsql security definer set search_path=pg_catalog as $sanction$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'authentication required' using errcode='42501'; end if;
  if page_size is null or page_size not between 1 and 100 then raise exception 'invalid page size' using errcode='22023'; end if;
  return query select d.proposal_id,d.kind,d.reason,d.effective_until,d.created_at
    from noor_community.sanction_decisions d where d.member_id=uid and d.outcome='approved'
    order by d.created_at desc,d.proposal_id limit page_size;
end $sanction$;
alter function noor_community_api.decide_sanction(uuid,text,text) owner to noor_community_sanction_owner;
alter function noor_community_api.my_sanction_status() owner to noor_community_sanction_owner;
alter function noor_community_api.my_sanction_decisions(integer) owner to noor_community_sanction_owner;
revoke all on function noor_community_api.decide_sanction(uuid,text,text),noor_community_api.my_sanction_status(),noor_community_api.my_sanction_decisions(integer) from public,anon,authenticated;
grant execute on function noor_community_api.decide_sanction(uuid,text,text),noor_community_api.my_sanction_status(),noor_community_api.my_sanction_decisions(integer) to authenticated;

-- Preserve existing identity checks, manual suspension and original grants.
-- Time-based restrictions expire on read without a cron or a write.
create or replace function noor_community_api.require_member(require_rules boolean)
returns uuid language plpgsql security definer set search_path = pg_catalog as $$
declare uid uuid := auth.uid();
begin
  if uid is null or not exists(select 1 from noor_community.members where user_id=uid and eligible and not suspended and not community_banned and (community_suspended_until is null or community_suspended_until<=now())) then
    raise exception 'community access denied' using errcode='42501';
  end if;
  if require_rules and not exists(select 1 from noor_community.rules_acceptances where user_id=uid and rules_version='pilot-1') then
    raise exception 'community rules acceptance required' using errcode='42501';
  end if;
  return uid;
end $$;

create or replace function noor_community_api.capabilities()
returns jsonb language plpgsql security definer set search_path = pg_catalog as $$
declare uid uuid := auth.uid(); allowed boolean; accepted boolean;
begin
  allowed := uid is not null and exists(select 1 from noor_community.members where user_id=uid and eligible and not suspended and not community_banned and (community_suspended_until is null or community_suspended_until<=now()));
  accepted := allowed and exists(select 1 from noor_community.rules_acceptances where user_id=uid and rules_version='pilot-1');
  return jsonb_build_object('eligible',allowed,'rulesVersion',case when accepted then 'pilot-1' else null end,'canWrite',accepted);
end $$;

create or replace function noor_community_api.require_moderator()
returns uuid language plpgsql security definer set search_path=pg_catalog as $review$
declare uid uuid := auth.uid();
begin
  if uid is null or not exists(select 1 from noor_community.members where user_id=uid and eligible and moderator and not suspended and not community_banned and (community_suspended_until is null or community_suspended_until<=now())) then
    raise exception 'moderator access denied' using errcode='42501';
  end if;
  return uid;
end $review$;

create or replace function noor_community_api.review_post(target uuid, expected_revision integer, outcome text, reason text)
returns void language plpgsql security definer set search_path=pg_catalog as $review$
declare uid uuid := noor_community_api.require_moderator(); cleaned text := btrim(reason); changed uuid;
begin
  if expected_revision is null or expected_revision<1 or outcome is null or outcome not in ('approved','rejected')
    or cleaned is null or char_length(cleaned) not between 1 and 1000 or octet_length(cleaned)>4000 then
    raise exception 'invalid moderation decision' using errcode='22023';
  end if;
  -- Atomic compare-and-set: no duplicate decision, no stale review, no self-approval.
  update noor_community.posts p set status=outcome,updated_at=greatest(now(),p.created_at)
    where p.id=target and p.revision=expected_revision and p.status='pending' and p.author_id<>uid
    and (outcome='rejected' or exists(select 1 from noor_community.members m where m.user_id=p.author_id and m.eligible and not m.suspended and not m.community_banned and (m.community_suspended_until is null or m.community_suspended_until<=now())))
    returning p.id into changed;
  if changed is null then raise exception 'post not reviewable' using errcode='42501'; end if;
  insert into noor_community.moderation_decisions(moderator_id,post_id,target_revision,outcome,reason)
    values(uid,changed,expected_revision,outcome,cleaned);
end $review$;

create or replace function noor_community_api.require_founder()
returns uuid language plpgsql security definer set search_path=pg_catalog as $admin$
declare uid uuid := auth.uid();
begin
  if uid is null or (auth.jwt()->>'aal') is distinct from 'aal2' or not exists(
    select 1 from noor_community.founders f join noor_community.members m on m.user_id=f.user_id
      where f.user_id=uid and m.eligible and not m.suspended and not m.community_banned and (m.community_suspended_until is null or m.community_suspended_until<=now())
  ) then raise exception 'founder MFA access required' using errcode='42501'; end if;
  return uid;
end $admin$;

create or replace function noor_community_api.set_moderator(target uuid, enabled boolean, reason text)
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
  if not exists(select 1 from noor_community.members where user_id=target and (not enabled or (eligible and not suspended and not community_banned and (community_suspended_until is null or community_suspended_until<=now())))) then
    raise exception 'member not eligible for role change' using errcode='42501';
  end if;
  update noor_community.members m set moderator=enabled
    where m.user_id=target and m.moderator is distinct from enabled and (not enabled or (m.eligible and not m.suspended and not m.community_banned and (m.community_suspended_until is null or m.community_suspended_until<=now())))
    returning m.user_id into changed;
  if changed is null then return false; end if;
  insert into noor_community.moderator_role_audit(actor_id,target_id,enabled,reason)
    values(uid,changed,enabled,cleaned);
  return true;
end $admin$;

create or replace function noor_community_api.visible_member(viewer uuid, subject uuid)
returns boolean language sql stable security definer set search_path=pg_catalog as $feed$
  select exists(select 1 from noor_community.members m where m.user_id=subject and m.eligible and not m.suspended and not m.community_banned and (m.community_suspended_until is null or m.community_suspended_until<=now()))
    and not exists(select 1 from noor_community.blocks b where
      (b.blocker_id=viewer and b.blocked_id=subject) or (b.blocker_id=subject and b.blocked_id=viewer))
$feed$;

create or replace function noor_community_api.review_comment(target uuid,expected_revision integer,outcome text,reason text)
returns void language plpgsql security definer set search_path=pg_catalog as $comment$
declare uid uuid := noor_community_api.require_moderator(); cleaned text := btrim(reason); changed uuid;
begin
  if expected_revision is null or expected_revision<1 or outcome is null or outcome not in ('approved','rejected')
    or cleaned is null or char_length(cleaned) not between 1 and 1000 or octet_length(cleaned)>4000 then
    raise exception 'invalid moderation decision' using errcode='22023';
  end if;
  update noor_community.comments c set status=outcome,updated_at=greatest(now(),c.created_at)
    where c.id=target and c.revision=expected_revision and c.status='pending' and c.author_id<>uid
    and (outcome='rejected' or exists(
      select 1 from noor_community.posts p
      join noor_community.members a on a.user_id=c.author_id
      join noor_community.members pa on pa.user_id=p.author_id
      where p.id=c.post_id and p.status='approved' and a.eligible and not a.suspended and not a.community_banned and (a.community_suspended_until is null or a.community_suspended_until<=now()) and pa.eligible and not pa.suspended and not pa.community_banned and (pa.community_suspended_until is null or pa.community_suspended_until<=now())
      and not exists(select 1 from noor_community.blocks b where
        (b.blocker_id=c.author_id and b.blocked_id=p.author_id) or (b.blocker_id=p.author_id and b.blocked_id=c.author_id))
    )) returning c.id into changed;
  if changed is null then raise exception 'comment not reviewable' using errcode='42501'; end if;
  insert into noor_community.moderation_decisions(moderator_id,comment_id,target_revision,outcome,reason)
    values(uid,changed,expected_revision,outcome,cleaned);
end $comment$;

commit;
