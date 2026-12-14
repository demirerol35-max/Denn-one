-- A12: least-privilege moderator scopes. Isolated pilot only.
begin;
alter table noor_community.members add column moderator_scopes text[] not null default array[]::text[];
alter table noor_community.members add constraint moderator_scopes_valid check (
  cardinality(moderator_scopes)<=4 and array_position(moderator_scopes,null) is null
  and moderator_scopes <@ array['posts','comments','reports','discipline']::text[]
  and (moderator or cardinality(moderator_scopes)=0)
);
grant update(moderator_scopes) on noor_community.members to noor_community_admin_owner;
grant select on noor_community.founders to noor_community_review_owner;
create policy scope_founder_read on noor_community.founders for select to noor_community_review_owner using (true);

create table noor_community.moderator_scope_audit (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references noor_community.members(user_id) on delete set null,
  target_id uuid references noor_community.members(user_id) on delete set null,
  previous_scopes text[] not null,
  next_scopes text[] not null,
  reason text not null check (char_length(btrim(reason)) between 1 and 500),
  created_at timestamptz not null default now()
);
alter table noor_community.moderator_scope_audit enable row level security;
alter table noor_community.moderator_scope_audit force row level security;
revoke all on noor_community.moderator_scope_audit from public,anon,authenticated;
grant insert on noor_community.moderator_scope_audit to noor_community_admin_owner;
create policy scope_audit_insert on noor_community.moderator_scope_audit for insert to noor_community_admin_owner with check (true);

-- Founders retain all community moderation scopes; other moderators start empty.
-- Scope checks use current database permissions, never a client role or JWT claim.
create function noor_community_api.require_scope(required text)
returns uuid language plpgsql security definer set search_path=pg_catalog as $scope$
declare uid uuid := noor_community_api.require_moderator();
begin
  if required is null or required not in ('posts','comments','reports','discipline') then
    raise exception 'invalid moderation scope' using errcode='22023';
  end if;
  if not exists(select 1 from noor_community.founders f where f.user_id=uid)
    and not exists(select 1 from noor_community.members m where m.user_id=uid and required=any(m.moderator_scopes)) then
    raise exception 'moderation permission denied' using errcode='42501';
  end if;
  return uid;
end $scope$;
alter function noor_community_api.require_scope(text) owner to noor_community_review_owner;
revoke all on function noor_community_api.require_scope(text) from public,anon,authenticated;
grant execute on function noor_community_api.require_scope(text) to noor_community_report_review_owner,noor_community_discipline_owner;

create function noor_community_api.set_moderator_scopes(target uuid,requested text[],reason text)
returns boolean language plpgsql security definer set search_path=pg_catalog as $scope$
declare uid uuid := noor_community_api.require_founder(); cleaned text := btrim(reason); prior text[]; canonical text[];
begin
  if target is null or requested is null or cardinality(requested)>4 or coalesce(array_ndims(requested),1)<>1
    or exists(select 1 from unnest(requested) s where s is null or s not in ('posts','comments','reports','discipline'))
    or cardinality(requested)<>(select count(distinct s) from unnest(requested) s)
    or cleaned is null or char_length(cleaned) not between 1 and 500 or octet_length(cleaned)>2000 then
    raise exception 'invalid moderator scopes' using errcode='22023';
  end if;
  if target=uid or exists(select 1 from noor_community.founders f where f.user_id=target) then
    raise exception 'founder role protected' using errcode='42501';
  end if;
  select coalesce(array_agg(s order by s),array[]::text[]) into canonical from unnest(requested) s;
  if 'discipline'=any(canonical) and not ('reports'=any(canonical)) then
    raise exception 'discipline requires reports' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('noor-community-role:'||target::text,0));
  perform noor_community_api.require_founder();
  select m.moderator_scopes into prior from noor_community.members m where m.user_id=target and m.moderator
    and m.eligible and not m.suspended and not m.community_banned and (m.community_suspended_until is null or m.community_suspended_until<=now());
  if not found then raise exception 'moderator not eligible' using errcode='42501'; end if;
  if prior=canonical then return false; end if;
  update noor_community.members m set moderator_scopes=canonical where m.user_id=target and m.moderator
    and m.eligible and not m.suspended and not m.community_banned and (m.community_suspended_until is null or m.community_suspended_until<=now());
  if not found then raise exception 'moderator changed concurrently' using errcode='40001'; end if;
  insert into noor_community.moderator_scope_audit(actor_id,target_id,previous_scopes,next_scopes,reason)
    values(uid,target,prior,canonical,cleaned);
  return true;
end $scope$;
alter function noor_community_api.set_moderator_scopes(uuid,text[],text) owner to noor_community_admin_owner;
revoke all on function noor_community_api.set_moderator_scopes(uuid,text[],text) from public,anon,authenticated;
grant execute on function noor_community_api.set_moderator_scopes(uuid,text[],text) to authenticated;

-- Only the current member's permissions, suitable for hiding irrelevant tabs.
create function noor_community_api.my_moderator_scopes()
returns text[] language plpgsql security definer set search_path=pg_catalog as $scope$
declare uid uuid := auth.uid(); answer text[];
begin
  if uid is null then raise exception 'authentication required' using errcode='42501'; end if;
  select case when exists(select 1 from noor_community.founders f where f.user_id=uid)
    then array['posts','comments','reports','discipline']::text[] else m.moderator_scopes end into answer
    from noor_community.members m where m.user_id=uid and m.moderator and m.eligible and not m.suspended
    and not m.community_banned and (m.community_suspended_until is null or m.community_suspended_until<=now());
  return coalesce(answer,array[]::text[]);
end $scope$;
alter function noor_community_api.my_moderator_scopes() owner to noor_community_review_owner;
revoke all on function noor_community_api.my_moderator_scopes() from public,anon,authenticated;
grant execute on function noor_community_api.my_moderator_scopes() to authenticated;

-- Replace current definitions, preserving existing grants and owners.
create or replace function noor_community_api.pending_posts(page_size integer default 30)
returns table(post_id uuid,revision integer,category text,body text,pseudonym text,queue text,created_at timestamptz)
language plpgsql security definer set search_path=pg_catalog as $review$
declare uid uuid := noor_community_api.require_scope('posts');
begin
  if page_size is null or page_size not between 1 and 100 then raise exception 'invalid page size' using errcode='22023'; end if;
  return query select p.id,p.revision,p.category,p.body,f.pseudonym,coalesce(s.queue,'manual'),p.created_at
    from noor_community.posts p join noor_community.profiles f on f.user_id=p.author_id
    left join noor_community.post_screenings s on s.post_id=p.id and s.revision=p.revision
    where p.status='pending' and p.author_id<>uid
    order by case coalesce(s.queue,'manual') when 'priority' then 0 when 'manual' then 1 else 2 end,p.created_at,p.id
    limit page_size;
end $review$;

create or replace function noor_community_api.pending_comments(page_size integer default 30)
returns table(comment_id uuid,post_id uuid,revision integer,body text,pseudonym text,queue text,created_at timestamptz,parent_status text)
language plpgsql security definer set search_path=pg_catalog as $comment$
declare uid uuid := noor_community_api.require_scope('comments');
begin
  if page_size is null or page_size not between 1 and 100 then raise exception 'invalid page size' using errcode='22023'; end if;
  return query select c.id,c.post_id,c.revision,c.body,f.pseudonym,coalesce(s.queue,'manual'),c.created_at,p.status
    from noor_community.comments c join noor_community.profiles f on f.user_id=c.author_id
    join noor_community.posts p on p.id=c.post_id
    left join noor_community.comment_screenings s on s.comment_id=c.id and s.revision=c.revision
    where c.status='pending' and c.author_id<>uid
    order by case coalesce(s.queue,'manual') when 'priority' then 0 when 'manual' then 1 else 2 end,c.created_at,c.id
    limit page_size;
end $comment$;

create or replace function noor_community_api.review_post(target uuid, expected_revision integer, outcome text, reason text)
returns void language plpgsql security definer set search_path=pg_catalog as $review$
declare uid uuid := noor_community_api.require_scope('posts'); cleaned text := btrim(reason); changed uuid;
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

create or replace function noor_community_api.review_comment(target uuid,expected_revision integer,outcome text,reason text)
returns void language plpgsql security definer set search_path=pg_catalog as $comment$
declare uid uuid := noor_community_api.require_scope('comments'); cleaned text := btrim(reason); changed uuid;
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
  update noor_community.members m set moderator=enabled,moderator_scopes=array[]::text[]
    where m.user_id=target and m.moderator is distinct from enabled and (not enabled or (m.eligible and not m.suspended and not m.community_banned and (m.community_suspended_until is null or m.community_suspended_until<=now())))
    returning m.user_id into changed;
  if changed is null then return false; end if;
  insert into noor_community.moderator_role_audit(actor_id,target_id,enabled,reason)
    values(uid,changed,enabled,cleaned);
  return true;
end $admin$;

create or replace function noor_community_api.list_reports(page_size integer default 30, after_priority integer default null, after_time timestamptz default null, after_id uuid default null)
returns table(report_id uuid,target_type text,target_id uuid,reason_code text,details text,report_status text,content_body text,content_status text,priority integer,created_at timestamptz)
language plpgsql security definer set search_path=pg_catalog as $report$
declare uid uuid := noor_community_api.require_scope('reports');
begin
  if page_size is null or page_size not between 1 and 100
    or num_nonnulls(after_priority,after_time,after_id) not in (0,3)
    or (after_priority is not null and after_priority not between 0 and 1) then
    raise exception 'invalid report cursor' using errcode='22023';
  end if;
  return query
    select r.id,case when r.post_id is not null then 'post' when r.comment_id is not null then 'comment' else 'member' end,
      coalesce(r.post_id,r.comment_id),r.reason,r.details,r.status,
      case when r.comment_id is not null then c.body when r.post_id is not null then p.body else null end,
      case when r.comment_id is not null then c.status when r.post_id is not null then p.status else null end,
      case when r.reason in ('unsafe','harassment','privacy') then 0 else 1 end,r.created_at
    from noor_community.reports r
      left join noor_community.comments c on c.id=r.comment_id
      left join noor_community.posts p on p.id=r.post_id
    where r.status in ('open','reviewing') and noor_community_api.can_review_report(uid,r.id)
      and (after_id is null or
        (case when r.reason in ('unsafe','harassment','privacy') then 0 else 1 end,r.created_at,r.id)>(after_priority,after_time,after_id))
    order by case when r.reason in ('unsafe','harassment','privacy') then 0 else 1 end,r.created_at,r.id
    limit page_size;
end $report$;

create or replace function noor_community_api.review_report(target uuid,expected_status text,next_status text,resolution text,reason text)
returns boolean language plpgsql security definer set search_path=pg_catalog as $report$
declare uid uuid := noor_community_api.require_scope('reports'); cleaned text := btrim(reason); changed uuid;
begin
  if expected_status is null or next_status is null or cleaned is null
    or char_length(cleaned) not between 1 and 1000 or octet_length(cleaned)>4000
    or not ((expected_status='open' and next_status='reviewing' and resolution is null)
      or (expected_status in ('open','reviewing') and next_status='closed' and resolution is not null and resolution in ('dismissed','resolved'))) then
    raise exception 'invalid report decision' using errcode='22023';
  end if;
  if not noor_community_api.can_review_report(uid,target) then raise exception 'report not reviewable' using errcode='42501'; end if;
  update noor_community.reports r set status=next_status where r.id=target and r.status=expected_status returning r.id into changed;
  if changed is null then return false; end if;
  insert into noor_community.report_review_audit(report_id,moderator_id,previous_status,next_status,resolution,reason)
    values(changed,uid,expected_status,next_status,resolution,cleaned);
  return true;
end $report$;

create or replace function noor_community_api.issue_warning(target_report uuid,message text)
returns uuid language plpgsql security definer set search_path=pg_catalog as $discipline$
declare uid uuid := noor_community_api.require_scope('discipline'); subject uuid; cleaned text := btrim(message); new_id uuid;
begin
  if cleaned is null or char_length(cleaned) not between 1 and 500 or octet_length(cleaned)>2000 then
    raise exception 'invalid warning message' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('noor-community-discipline:'||coalesce(target_report::text,''),0));
  perform noor_community_api.require_scope('discipline');
  perform noor_community_api.require_scope('reports');
  subject := noor_community_api.discipline_target(uid,target_report);
  insert into noor_community.warnings(report_id,member_id,moderator_id,message)
    values(target_report,subject,uid,cleaned) on conflict(report_id) do nothing returning id into new_id;
  if new_id is null then raise exception 'warning already recorded' using errcode='23505'; end if;
  return new_id;
end $discipline$;

create or replace function noor_community_api.propose_sanction(target_report uuid,kind text,duration_hours integer,reason text)
returns uuid language plpgsql security definer set search_path=pg_catalog as $discipline$
declare uid uuid := noor_community_api.require_scope('discipline'); subject uuid; cleaned text := btrim(reason); new_id uuid;
begin
  if kind is null or kind not in ('temporary','permanent') or cleaned is null or char_length(cleaned) not between 1 and 1000
    or octet_length(cleaned)>4000 or (kind='temporary' and (duration_hours is null or duration_hours not between 1 and 720))
    or (kind='permanent' and duration_hours is not null) then
    raise exception 'invalid sanction proposal' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('noor-community-discipline:'||coalesce(target_report::text,''),0));
  perform noor_community_api.require_scope('discipline');
  perform noor_community_api.require_scope('reports');
  subject := noor_community_api.discipline_target(uid,target_report);
  insert into noor_community.sanction_proposals(report_id,member_id,moderator_id,kind,duration_hours,reason)
    values(target_report,subject,uid,kind,duration_hours,cleaned)
    on conflict(report_id) do nothing returning id into new_id;
  if new_id is null then raise exception 'proposal already recorded' using errcode='23505'; end if;
  return new_id;
end $discipline$;

commit;
