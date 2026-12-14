-- A11c: private appeals and independent founder review. Test proposal only.
begin;
-- Pilot has no deployed data. Fail closed rather than guessing provenance.
do $appeal$ begin
  if exists(select from noor_community.members where community_banned or community_suspended_until is not null) then
    raise exception 'existing restrictions require reviewed provenance migration';
  end if;
end $appeal$;
alter table noor_community.members add column community_active_sanction uuid references noor_community.sanction_proposals(id) on delete restrict;
grant update(community_active_sanction) on noor_community.members to noor_community_sanction_owner;
create role noor_community_appeal_owner nologin noinherit nobypassrls;
grant usage on schema noor_community,noor_community_api,auth to noor_community_appeal_owner;
grant execute on function auth.uid(),noor_community_api.require_founder() to noor_community_appeal_owner;
grant select on noor_community.members,noor_community.founders,noor_community.sanction_decisions,noor_community.sanction_proposals to noor_community_appeal_owner;
grant update(community_banned,community_suspended_until,community_active_sanction) on noor_community.members to noor_community_appeal_owner;
create policy appeals_members_read on noor_community.members for select to noor_community_appeal_owner using (true);
create policy appeals_founders_read on noor_community.founders for select to noor_community_appeal_owner using (true);
create policy appeals_decisions_read on noor_community.sanction_decisions for select to noor_community_appeal_owner using (true);
create policy appeals_proposals_read on noor_community.sanction_proposals for select to noor_community_appeal_owner using (true);
create policy appeals_member_update on noor_community.members for update to noor_community_appeal_owner
  using (not moderator and not exists(select 1 from noor_community.founders f where f.user_id=members.user_id))
  with check (not moderator and not exists(select 1 from noor_community.founders f where f.user_id=members.user_id)
    and not community_banned and community_suspended_until is null and community_active_sanction is null);

create table noor_community.sanction_appeals (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null unique references noor_community.sanction_decisions(proposal_id) on delete cascade,
  member_id uuid not null references noor_community.members(user_id) on delete cascade,
  explanation text not null check (char_length(btrim(explanation)) between 1 and 1500),
  status text not null default 'pending' check (status in ('pending','upheld','overturned')),
  created_at timestamptz not null default now(),
  reviewer_id uuid references noor_community.members(user_id) on delete set null,
  review_reason text check (char_length(btrim(review_reason)) between 1 and 1000),
  reviewed_at timestamptz,
  restriction_lifted boolean not null default false,
  check ((status='pending' and review_reason is null and reviewed_at is null and reviewer_id is null)
    or (status<>'pending' and review_reason is not null and reviewed_at is not null)),
  check (not restriction_lifted or status='overturned')
);
alter table noor_community.sanction_appeals enable row level security;
alter table noor_community.sanction_appeals force row level security;
revoke all on noor_community.sanction_appeals from public,anon,authenticated;
grant select,insert on noor_community.sanction_appeals to noor_community_appeal_owner;
grant update(status,reviewer_id,review_reason,reviewed_at,restriction_lifted) on noor_community.sanction_appeals to noor_community_appeal_owner;
create policy appeals_read on noor_community.sanction_appeals for select to noor_community_appeal_owner using (true);
create policy appeals_insert on noor_community.sanction_appeals for insert to noor_community_appeal_owner with check (status='pending');
create policy appeals_update on noor_community.sanction_appeals for update to noor_community_appeal_owner
  using (status='pending') with check (status in ('upheld','overturned'));

create function noor_community_api.submit_appeal(target uuid,explanation text)
returns uuid language plpgsql security definer set search_path=pg_catalog as $appeal$
declare uid uuid := auth.uid(); cleaned text := btrim(explanation); new_id uuid;
begin
  if uid is null then raise exception 'authentication required' using errcode='42501'; end if;
  if cleaned is null or char_length(cleaned) not between 1 and 1500 or octet_length(cleaned)>6000 then
    raise exception 'invalid appeal explanation' using errcode='22023';
  end if;
  if not exists(select 1 from noor_community.sanction_decisions d where d.proposal_id=target and d.member_id=uid and d.outcome='approved') then
    raise exception 'decision not available' using errcode='42501';
  end if;
  insert into noor_community.sanction_appeals(proposal_id,member_id,explanation)
    values(target,uid,cleaned) on conflict(proposal_id) do nothing returning id into new_id;
  if new_id is null then raise exception 'appeal already submitted' using errcode='23505'; end if;
  return new_id;
end $appeal$;

create function noor_community_api.my_appeals(page_size integer default 30)
returns table(appeal_id uuid,proposal_id uuid,explanation text,status text,review_reason text,restriction_lifted boolean,created_at timestamptz,reviewed_at timestamptz)
language plpgsql security definer set search_path=pg_catalog as $appeal$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'authentication required' using errcode='42501'; end if;
  if page_size is null or page_size not between 1 and 100 then raise exception 'invalid page size' using errcode='22023'; end if;
  return query select a.id,a.proposal_id,a.explanation,a.status,a.review_reason,a.restriction_lifted,a.created_at,a.reviewed_at
    from noor_community.sanction_appeals a where a.member_id=uid order by a.created_at desc,a.id desc limit page_size;
end $appeal$;

create function noor_community_api.pending_appeals(page_size integer default 30)
returns table(appeal_id uuid,proposal_id uuid,explanation text,original_reason text,kind text,created_at timestamptz,can_review boolean)
language plpgsql security definer set search_path=pg_catalog as $appeal$
declare uid uuid := noor_community_api.require_founder();
begin
  if page_size is null or page_size not between 1 and 100 then raise exception 'invalid page size' using errcode='22023'; end if;
  return query select a.id,a.proposal_id,a.explanation,d.reason,d.kind,a.created_at,
      (d.founder_id is distinct from uid and p.moderator_id is distinct from uid and a.member_id<>uid)
    from noor_community.sanction_appeals a join noor_community.sanction_decisions d on d.proposal_id=a.proposal_id
    join noor_community.sanction_proposals p on p.id=a.proposal_id where a.status='pending'
    order by a.created_at,a.id limit page_size;
end $appeal$;

create function noor_community_api.review_appeal(target uuid,outcome text,reason text)
returns boolean language plpgsql security definer set search_path=pg_catalog as $appeal$
declare uid uuid := noor_community_api.require_founder(); cleaned text := btrim(reason);
  item noor_community.sanction_appeals%rowtype; lifted boolean := false; changed uuid;
begin
  if outcome is null or outcome not in ('upheld','overturned') or cleaned is null
    or char_length(cleaned) not between 1 and 1000 or octet_length(cleaned)>4000 then
    raise exception 'invalid appeal decision' using errcode='22023';
  end if;
  select * into item from noor_community.sanction_appeals where id=target;
  if not found or item.member_id=uid or not exists(
    select 1 from noor_community.sanction_decisions d join noor_community.sanction_proposals p on p.id=d.proposal_id
    where d.proposal_id=item.proposal_id and d.founder_id is distinct from uid and p.moderator_id is distinct from uid
  ) then raise exception 'independent founder required' using errcode='42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('noor-community-role:'||item.member_id::text,0));
  perform noor_community_api.require_founder();
  select * into item from noor_community.sanction_appeals where id=target;
  if not found or item.status<>'pending' then return false; end if;
  if outcome='overturned' then
    -- Never clear a newer sanction or a separate manual suspension.
    update noor_community.members m set community_banned=false,community_suspended_until=null,community_active_sanction=null
      where m.user_id=item.member_id and m.community_active_sanction=item.proposal_id
      returning m.user_id into changed;
    lifted := changed is not null;
  end if;
  update noor_community.sanction_appeals a set status=outcome,reviewer_id=uid,review_reason=cleaned,
    reviewed_at=now(),restriction_lifted=lifted where a.id=target and a.status='pending';
  if not found then raise exception 'appeal changed concurrently' using errcode='40001'; end if;
  return true;
end $appeal$;

alter function noor_community_api.submit_appeal(uuid,text) owner to noor_community_appeal_owner;
alter function noor_community_api.my_appeals(integer) owner to noor_community_appeal_owner;
alter function noor_community_api.pending_appeals(integer) owner to noor_community_appeal_owner;
alter function noor_community_api.review_appeal(uuid,text,text) owner to noor_community_appeal_owner;
revoke all on function noor_community_api.submit_appeal(uuid,text),noor_community_api.my_appeals(integer),noor_community_api.pending_appeals(integer),noor_community_api.review_appeal(uuid,text,text) from public,anon,authenticated;
grant execute on function noor_community_api.submit_appeal(uuid,text),noor_community_api.my_appeals(integer),noor_community_api.pending_appeals(integer),noor_community_api.review_appeal(uuid,text,text) to authenticated;
create or replace function noor_community_api.decide_sanction(target uuid,outcome text,reason text)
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
    update noor_community.members m set community_banned=(proposal.kind='permanent'),community_suspended_until=expiry,community_active_sanction=target
      where m.user_id=proposal.member_id and not m.moderator returning m.user_id into changed;
    if changed is null then raise exception 'target not sanctionable' using errcode='42501'; end if;
  end if;
  update noor_community.sanction_proposals s set status=outcome where s.id=target and s.status='pending' returning s.id into changed;
  if changed is null then raise exception 'proposal changed concurrently' using errcode='40001'; end if;
  insert into noor_community.sanction_decisions(proposal_id,member_id,founder_id,outcome,kind,reason,effective_until)
    values(target,proposal.member_id,uid,outcome,proposal.kind,cleaned,expiry);
  return true;
end $sanction$;
commit;
