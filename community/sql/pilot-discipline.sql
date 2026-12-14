-- A11a: warnings and sanction proposals. No sanction enforcement yet.
-- Private pilot proposal, apply after A10 in disposable PostgreSQL only.
begin;
create role noor_community_discipline_owner nologin noinherit nobypassrls;
grant usage on schema noor_community,noor_community_api,auth to noor_community_discipline_owner;
grant execute on function auth.uid(),noor_community_api.require_moderator(),noor_community_api.require_founder(),noor_community_api.can_review_report(uuid,uuid) to noor_community_discipline_owner;
grant select on noor_community.members,noor_community.founders,noor_community.reports,noor_community.posts,noor_community.comments,noor_community.profiles to noor_community_discipline_owner;
create policy discipline_members_read on noor_community.members for select to noor_community_discipline_owner using (true);
create policy discipline_founders_read on noor_community.founders for select to noor_community_discipline_owner using (true);
create policy discipline_reports_read on noor_community.reports for select to noor_community_discipline_owner using (true);
create policy discipline_posts_read on noor_community.posts for select to noor_community_discipline_owner using (true);
create policy discipline_comments_read on noor_community.comments for select to noor_community_discipline_owner using (true);
create policy discipline_profiles_read on noor_community.profiles for select to noor_community_discipline_owner using (true);

create table noor_community.warnings (
  id uuid primary key default gen_random_uuid(),
  report_id uuid unique references noor_community.reports(id) on delete set null,
  member_id uuid not null references noor_community.members(user_id) on delete cascade,
  moderator_id uuid references noor_community.members(user_id) on delete set null,
  message text not null check (char_length(btrim(message)) between 1 and 500),
  created_at timestamptz not null default now()
);
create table noor_community.sanction_proposals (
  id uuid primary key default gen_random_uuid(),
  report_id uuid unique references noor_community.reports(id) on delete set null,
  member_id uuid not null references noor_community.members(user_id) on delete cascade,
  moderator_id uuid references noor_community.members(user_id) on delete set null,
  kind text not null check (kind in ('temporary','permanent')),
  duration_hours integer,
  reason text not null check (char_length(btrim(reason)) between 1 and 1000),
  status text not null default 'pending' check (status='pending'),
  created_at timestamptz not null default now(),
  check ((kind='temporary' and duration_hours is not null and duration_hours between 1 and 720)
    or (kind='permanent' and duration_hours is null))
);
alter table noor_community.warnings enable row level security;
alter table noor_community.warnings force row level security;
alter table noor_community.sanction_proposals enable row level security;
alter table noor_community.sanction_proposals force row level security;
revoke all on noor_community.warnings,noor_community.sanction_proposals from public,anon,authenticated;
grant select,insert on noor_community.warnings,noor_community.sanction_proposals to noor_community_discipline_owner;
create policy discipline_warnings_read on noor_community.warnings for select to noor_community_discipline_owner using (true);
create policy discipline_warnings_insert on noor_community.warnings for insert to noor_community_discipline_owner with check (true);
create policy discipline_proposals_read on noor_community.sanction_proposals for select to noor_community_discipline_owner using (true);
create policy discipline_proposals_insert on noor_community.sanction_proposals for insert to noor_community_discipline_owner with check (status='pending');

-- Only reports with an active human review; no arbitrary user IDs.
-- Protected founder and moderator accounts require a separate escalation path.
create function noor_community_api.discipline_target(actor uuid,target_report uuid)
returns uuid language plpgsql security definer set search_path=pg_catalog as $discipline$
declare subject uuid;
begin
  if not noor_community_api.can_review_report(actor,target_report) then
    raise exception 'report not reviewable' using errcode='42501';
  end if;
  select coalesce(r.member_id,c.author_id,p.author_id) into subject
    from noor_community.reports r
      left join noor_community.comments c on c.id=r.comment_id
      left join noor_community.posts p on p.id=r.post_id
    where r.id=target_report and r.status='reviewing';
  if subject is null or subject=actor or not exists(select 1 from noor_community.members m
      where m.user_id=subject and m.eligible and not m.moderator)
    or exists(select 1 from noor_community.founders f where f.user_id=subject) then
    raise exception 'disciplinary target requires independent escalation' using errcode='42501';
  end if;
  return subject;
end $discipline$;
alter function noor_community_api.discipline_target(uuid,uuid) owner to noor_community_discipline_owner;
revoke all on function noor_community_api.discipline_target(uuid,uuid) from public,anon,authenticated;

create function noor_community_api.issue_warning(target_report uuid,message text)
returns uuid language plpgsql security definer set search_path=pg_catalog as $discipline$
declare uid uuid := noor_community_api.require_moderator(); subject uuid; cleaned text := btrim(message); new_id uuid;
begin
  if cleaned is null or char_length(cleaned) not between 1 and 500 or octet_length(cleaned)>2000 then
    raise exception 'invalid warning message' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('noor-community-discipline:'||coalesce(target_report::text,''),0));
  perform noor_community_api.require_moderator();
  subject := noor_community_api.discipline_target(uid,target_report);
  insert into noor_community.warnings(report_id,member_id,moderator_id,message)
    values(target_report,subject,uid,cleaned) on conflict(report_id) do nothing returning id into new_id;
  if new_id is null then raise exception 'warning already recorded' using errcode='23505'; end if;
  return new_id;
end $discipline$;

create function noor_community_api.propose_sanction(target_report uuid,kind text,duration_hours integer,reason text)
returns uuid language plpgsql security definer set search_path=pg_catalog as $discipline$
declare uid uuid := noor_community_api.require_moderator(); subject uuid; cleaned text := btrim(reason); new_id uuid;
begin
  if kind is null or kind not in ('temporary','permanent') or cleaned is null or char_length(cleaned) not between 1 and 1000
    or octet_length(cleaned)>4000 or (kind='temporary' and (duration_hours is null or duration_hours not between 1 and 720))
    or (kind='permanent' and duration_hours is not null) then
    raise exception 'invalid sanction proposal' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('noor-community-discipline:'||coalesce(target_report::text,''),0));
  perform noor_community_api.require_moderator();
  subject := noor_community_api.discipline_target(uid,target_report);
  insert into noor_community.sanction_proposals(report_id,member_id,moderator_id,kind,duration_hours,reason)
    values(target_report,subject,uid,kind,duration_hours,cleaned)
    on conflict(report_id) do nothing returning id into new_id;
  if new_id is null then raise exception 'proposal already recorded' using errcode='23505'; end if;
  return new_id;
end $discipline$;

-- The affected member can read their own warnings even if suspended.
-- No moderator/reporter identity and no other account's warnings.
create function noor_community_api.my_warnings(page_size integer default 30)
returns table(warning_id uuid,message text,created_at timestamptz)
language plpgsql security definer set search_path=pg_catalog as $discipline$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'authentication required' using errcode='42501'; end if;
  if page_size is null or page_size not between 1 and 100 then raise exception 'invalid page size' using errcode='22023'; end if;
  return query select w.id,w.message,w.created_at from noor_community.warnings w
    where w.member_id=uid order by w.created_at desc,w.id desc limit page_size;
end $discipline$;

create function noor_community_api.pending_sanctions(page_size integer default 30)
returns table(proposal_id uuid,report_id uuid,pseudonym text,kind text,duration_hours integer,reason text,created_at timestamptz)
language plpgsql security definer set search_path=pg_catalog as $discipline$
declare uid uuid := noor_community_api.require_founder();
begin
  if page_size is null or page_size not between 1 and 100 then raise exception 'invalid page size' using errcode='22023'; end if;
  return query select s.id,s.report_id,coalesce(f.pseudonym,''),s.kind,s.duration_hours,s.reason,s.created_at
    from noor_community.sanction_proposals s left join noor_community.profiles f on f.user_id=s.member_id
    where s.status='pending' order by s.created_at,s.id limit page_size;
end $discipline$;

alter function noor_community_api.issue_warning(uuid,text) owner to noor_community_discipline_owner;
alter function noor_community_api.propose_sanction(uuid,text,integer,text) owner to noor_community_discipline_owner;
alter function noor_community_api.my_warnings(integer) owner to noor_community_discipline_owner;
alter function noor_community_api.pending_sanctions(integer) owner to noor_community_discipline_owner;
revoke all on function noor_community_api.issue_warning(uuid,text),noor_community_api.propose_sanction(uuid,text,integer,text),noor_community_api.my_warnings(integer),noor_community_api.pending_sanctions(integer) from public,anon,authenticated;
grant execute on function noor_community_api.issue_warning(uuid,text),noor_community_api.propose_sanction(uuid,text,integer,text),noor_community_api.my_warnings(integer),noor_community_api.pending_sanctions(integer) to authenticated;
commit;
