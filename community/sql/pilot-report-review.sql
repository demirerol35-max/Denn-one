-- A10: restricted report review; no automatic sanctions or production deployment.
begin;
create role noor_community_report_review_owner nologin noinherit nobypassrls;
grant usage on schema noor_community,noor_community_api to noor_community_report_review_owner;
grant execute on function noor_community_api.require_moderator() to noor_community_report_review_owner;
grant select on noor_community.reports,noor_community.posts,noor_community.comments to noor_community_report_review_owner;
grant update(status) on noor_community.reports to noor_community_report_review_owner;
create policy report_review_read on noor_community.reports for select to noor_community_report_review_owner using (true);
create policy report_review_update on noor_community.reports for update to noor_community_report_review_owner
  using (status in ('open','reviewing')) with check (status in ('reviewing','closed'));
create policy report_target_posts_read on noor_community.posts for select to noor_community_report_review_owner using (true);
create policy report_target_comments_read on noor_community.comments for select to noor_community_report_review_owner using (true);

create table noor_community.report_review_audit (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references noor_community.reports(id) on delete cascade,
  moderator_id uuid references noor_community.members(user_id) on delete set null,
  previous_status text not null check (previous_status in ('open','reviewing')),
  next_status text not null check (next_status in ('reviewing','closed')),
  resolution text check (resolution in ('dismissed','resolved')),
  reason text not null check (char_length(btrim(reason)) between 1 and 1000),
  created_at timestamptz not null default now(),
  check ((next_status='closed')=(resolution is not null)),
  check (previous_status<>next_status)
);
alter table noor_community.report_review_audit enable row level security;
alter table noor_community.report_review_audit force row level security;
revoke all on noor_community.report_review_audit from public,anon,authenticated;
grant insert on noor_community.report_review_audit to noor_community_report_review_owner;
create policy report_review_audit_insert on noor_community.report_review_audit for insert to noor_community_report_review_owner with check (true);

-- Conflict-of-interest filter also applies to the author of a parent post.
-- Member-target reports are not yet creatable by the pilot client.
create function noor_community_api.can_review_report(viewer uuid,target uuid)
returns boolean language sql stable security definer set search_path=pg_catalog as $report$
  select exists(
    select 1 from noor_community.reports r
      left join noor_community.comments c on c.id=r.comment_id
      left join noor_community.posts p on p.id=coalesce(r.post_id,c.post_id)
    where r.id=target and r.reporter_id<>viewer
      and r.member_id is distinct from viewer
      and c.author_id is distinct from viewer
      and p.author_id is distinct from viewer
  )
$report$;
alter function noor_community_api.can_review_report(uuid,uuid) owner to noor_community_report_review_owner;
revoke all on function noor_community_api.can_review_report(uuid,uuid) from public,anon,authenticated;

-- No reporter/author identity in the returned payload, no unrestricted lookup.
-- Keyset pagination, dangerous content and harassment first, oldest first within priority.
create function noor_community_api.list_reports(page_size integer default 30, after_priority integer default null, after_time timestamptz default null, after_id uuid default null)
returns table(report_id uuid,target_type text,target_id uuid,reason_code text,details text,report_status text,content_body text,content_status text,priority integer,created_at timestamptz)
language plpgsql security definer set search_path=pg_catalog as $report$
declare uid uuid := noor_community_api.require_moderator();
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

-- Compare-and-set status; closed reports are immutable through this RPC.
-- "resolved" documents human handling, not a deletion, warning or ban.
create function noor_community_api.review_report(target uuid,expected_status text,next_status text,resolution text,reason text)
returns boolean language plpgsql security definer set search_path=pg_catalog as $report$
declare uid uuid := noor_community_api.require_moderator(); cleaned text := btrim(reason); changed uuid;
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
alter function noor_community_api.list_reports(integer,integer,timestamptz,uuid) owner to noor_community_report_review_owner;
alter function noor_community_api.review_report(uuid,text,text,text,text) owner to noor_community_report_review_owner;
revoke all on function noor_community_api.list_reports(integer,integer,timestamptz,uuid),noor_community_api.review_report(uuid,text,text,text,text) from public,anon,authenticated;
grant execute on function noor_community_api.list_reports(integer,integer,timestamptz,uuid),noor_community_api.review_report(uuid,text,text,text,text) to authenticated;
commit;
