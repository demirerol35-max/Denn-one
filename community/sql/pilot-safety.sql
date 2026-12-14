-- A9: member safety actions. Private isolated pilot proposal only.
-- Apply after pilot-feed.sql and pilot-comment-review.sql.
begin;
create role noor_community_safety_owner nologin noinherit nobypassrls;
grant usage on schema noor_community,noor_community_api,auth to noor_community_safety_owner;
grant execute on function noor_community_api.require_member(boolean),noor_community_api.clean_text(text,integer),noor_community_api.visible_member(uuid,uuid) to noor_community_safety_owner;
grant select on noor_community.members,noor_community.posts,noor_community.comments,noor_community.blocks,noor_community.reports to noor_community_safety_owner;
grant insert,delete on noor_community.blocks to noor_community_safety_owner;
grant insert on noor_community.reports to noor_community_safety_owner;
create policy safety_members_read on noor_community.members for select to noor_community_safety_owner using (true);
create policy safety_posts_read on noor_community.posts for select to noor_community_safety_owner using (status='approved');
create policy safety_comments_read on noor_community.comments for select to noor_community_safety_owner using (status='approved');
create policy safety_blocks_read on noor_community.blocks for select to noor_community_safety_owner using (true);
create policy safety_blocks_insert on noor_community.blocks for insert to noor_community_safety_owner with check (true);
create policy safety_blocks_delete on noor_community.blocks for delete to noor_community_safety_owner using (true);
create policy safety_reports_read on noor_community.reports for select to noor_community_safety_owner using (true);
create policy safety_reports_insert on noor_community.reports for insert to noor_community_safety_owner with check (status='open');

-- Resolve opaque content ID on the server rather than exposing member IDs.
-- A previously blocked author can be unblocked using the separate opaque token.
-- Tokens are random, scoped to the blocking member, and never identify others.
create table noor_community.block_handles (
  token uuid primary key default gen_random_uuid(),
  blocker_id uuid not null,
  blocked_id uuid not null,
  unique(blocker_id,blocked_id),
  foreign key(blocker_id,blocked_id) references noor_community.blocks(blocker_id,blocked_id) on delete cascade
);
alter table noor_community.block_handles enable row level security;
alter table noor_community.block_handles force row level security;
revoke all on noor_community.block_handles from public,anon,authenticated;
grant select,insert on noor_community.block_handles to noor_community_safety_owner;
create policy safety_handles_read on noor_community.block_handles for select to noor_community_safety_owner using (true);
create policy safety_handles_insert on noor_community.block_handles for insert to noor_community_safety_owner with check (true);
grant select on noor_community.profiles to noor_community_safety_owner;
create policy safety_profiles_read on noor_community.profiles for select to noor_community_safety_owner using (true);

create function noor_community_api.content_author(kind text,target uuid,viewer uuid)
returns uuid language plpgsql security definer set search_path=pg_catalog as $safety$
declare subject uuid;
begin
  if kind='post' then
    select p.author_id into subject from noor_community.posts p where p.id=target and p.status='approved'
      and noor_community_api.visible_member(viewer,p.author_id);
  elsif kind='comment' then
    select c.author_id into subject from noor_community.comments c join noor_community.posts p on p.id=c.post_id
      where c.id=target and c.status='approved' and p.status='approved'
      and noor_community_api.visible_member(viewer,c.author_id) and noor_community_api.visible_member(viewer,p.author_id)
      and noor_community_api.visible_member(p.author_id,c.author_id);
  else raise exception 'invalid content type' using errcode='22023';
  end if;
  if subject is null or subject=viewer then raise exception 'content not available' using errcode='42501'; end if;
  return subject;
end $safety$;
alter function noor_community_api.content_author(text,uuid,uuid) owner to noor_community_safety_owner;
revoke all on function noor_community_api.content_author(text,uuid,uuid) from public,anon,authenticated;

create function noor_community_api.block_content_author(kind text,target uuid)
returns uuid language plpgsql security definer set search_path=pg_catalog as $safety$
declare uid uuid := noor_community_api.require_member(true); subject uuid; handle uuid;
begin
  -- Same-member operations are serialized, including unblock.
  perform pg_advisory_xact_lock(hashtextextended('noor-community-block:'||uid::text,0));
  perform noor_community_api.require_member(true);
  subject := noor_community_api.content_author(kind,target,uid);
  insert into noor_community.blocks(blocker_id,blocked_id) values(uid,subject) on conflict do nothing;
  insert into noor_community.block_handles(blocker_id,blocked_id) values(uid,subject) on conflict(blocker_id,blocked_id) do nothing;
  select token into handle from noor_community.block_handles where blocker_id=uid and blocked_id=subject;
  return handle;
end $safety$;
create function noor_community_api.list_blocked()
returns table(block_token uuid,pseudonym text)
language plpgsql security definer set search_path=pg_catalog as $safety$
declare uid uuid := noor_community_api.require_member(true);
begin
  return query select h.token,coalesce(f.pseudonym,'') from noor_community.block_handles h
    left join noor_community.profiles f on f.user_id=h.blocked_id where h.blocker_id=uid order by h.token;
end $safety$;
create function noor_community_api.unblock_member(handle uuid)
returns boolean language plpgsql security definer set search_path=pg_catalog as $safety$
declare uid uuid := noor_community_api.require_member(true);
begin
  perform pg_advisory_xact_lock(hashtextextended('noor-community-block:'||uid::text,0));
  delete from noor_community.blocks b using noor_community.block_handles h
    where h.token=handle and h.blocker_id=uid and b.blocker_id=uid and b.blocked_id=h.blocked_id;
  return found;
end $safety$;

-- No client-supplied reporter or author ID; no direct access to reports.
-- One open/reviewing report per reporter and content. Provisional 10/hour cap.
create function noor_community_api.report_content(kind text,target uuid,reason_code text,detail text default '')
returns uuid language plpgsql security definer set search_path=pg_catalog as $safety$
declare uid uuid := noor_community_api.require_member(true); cleaned text; report_id uuid;
begin
  if reason_code is null or reason_code not in ('harassment','privacy','spam','unsafe','false-attribution','other') then
    raise exception 'invalid report reason' using errcode='22023';
  end if;
  cleaned := case when detail is null or btrim(detail)='' then '' else noor_community_api.clean_text(detail,500) end;
  perform pg_advisory_xact_lock(hashtextextended('noor-community-report:'||uid::text,0));
  perform noor_community_api.require_member(true);
  perform noor_community_api.content_author(kind,target,uid);
  select r.id into report_id from noor_community.reports r where r.reporter_id=uid and r.status in ('open','reviewing')
    and ((kind='post' and r.post_id=target) or (kind='comment' and r.comment_id=target)) limit 1;
  if report_id is not null then return report_id; end if;
  if (select count(*) from noor_community.reports r where r.reporter_id=uid and r.created_at>=now()-interval '1 hour')>=10 then
    raise exception 'report rate limit' using errcode='54000';
  end if;
  insert into noor_community.reports(reporter_id,post_id,comment_id,reason,details)
    values(uid,case when kind='post' then target else null end,case when kind='comment' then target else null end,reason_code,cleaned)
    returning id into report_id;
  return report_id;
end $safety$;
alter function noor_community_api.block_content_author(text,uuid) owner to noor_community_safety_owner;
alter function noor_community_api.list_blocked() owner to noor_community_safety_owner;
alter function noor_community_api.unblock_member(uuid) owner to noor_community_safety_owner;
alter function noor_community_api.report_content(text,uuid,text,text) owner to noor_community_safety_owner;
revoke all on function noor_community_api.block_content_author(text,uuid),noor_community_api.list_blocked(),noor_community_api.unblock_member(uuid),noor_community_api.report_content(text,uuid,text,text) from public,anon,authenticated;
grant execute on function noor_community_api.block_content_author(text,uuid),noor_community_api.list_blocked(),noor_community_api.unblock_member(uuid),noor_community_api.report_content(text,uuid,text,text) to authenticated;
commit;
