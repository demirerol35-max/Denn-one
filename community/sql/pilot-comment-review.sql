-- A8: private comment moderation. Isolated test proposal; no production deployment.
-- Apply after pilot-feed.sql and pilot-review.sql.
begin;
grant select on noor_community.comments to noor_community_review_owner;
grant update(status,updated_at) on noor_community.comments to noor_community_review_owner;
create policy review_comments_read on noor_community.comments for select to noor_community_review_owner using (true);
create policy review_comments_update on noor_community.comments for update to noor_community_review_owner
  using (status='pending') with check (status in ('approved','rejected'));
create policy review_comment_decisions_insert on noor_community.moderation_decisions for insert to noor_community_review_owner
  with check (comment_id is not null and post_id is null and outcome in ('approved','rejected'));

create table noor_community.comment_screenings (
  comment_id uuid not null references noor_community.comments(id) on delete cascade,
  revision integer not null check (revision>0),
  queue text not null check (queue in ('standard','priority','manual')),
  created_at timestamptz not null default now(),
  primary key(comment_id,revision)
);
alter table noor_community.comment_screenings enable row level security;
alter table noor_community.comment_screenings force row level security;
revoke all on noor_community.comment_screenings from public,anon,authenticated;
grant select on noor_community.comment_screenings to noor_community_review_owner;
create policy review_comment_screen_read on noor_community.comment_screenings for select to noor_community_review_owner using (true);
grant select,insert on noor_community.comment_screenings to noor_community_screen_owner;
create policy comment_screen_read on noor_community.comment_screenings for select to noor_community_screen_owner using (true);
create policy comment_screen_insert on noor_community.comment_screenings for insert to noor_community_screen_owner with check (true);
grant select(id,revision,status) on noor_community.comments to noor_community_screen_owner;
create policy screen_pending_comments on noor_community.comments for select to noor_community_screen_owner using (status='pending');

create function noor_community_api.record_comment_screening(target uuid,expected_revision integer,triage text)
returns boolean language plpgsql security definer set search_path=pg_catalog as $comment$
begin
  if triage is null or triage not in ('standard','priority','manual') or expected_revision is null or expected_revision<1 then
    raise exception 'invalid screening' using errcode='22023';
  end if;
  insert into noor_community.comment_screenings(comment_id,revision,queue)
    select id,revision,triage from noor_community.comments where id=target and revision=expected_revision and status='pending'
    on conflict(comment_id,revision) do nothing;
  return found;
end $comment$;
alter function noor_community_api.record_comment_screening(uuid,integer,text) owner to noor_community_screen_owner;
revoke all on function noor_community_api.record_comment_screening(uuid,integer,text) from public,anon,authenticated;
grant execute on function noor_community_api.record_comment_screening(uuid,integer,text) to noor_community_screen_worker;

create function noor_community_api.pending_comments(page_size integer default 30)
returns table(comment_id uuid,post_id uuid,revision integer,body text,pseudonym text,queue text,created_at timestamptz,parent_status text)
language plpgsql security definer set search_path=pg_catalog as $comment$
declare uid uuid := noor_community_api.require_moderator();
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

grant select on noor_community.blocks to noor_community_review_owner;
create policy review_blocks_read on noor_community.blocks for select to noor_community_review_owner using (true);

create function noor_community_api.review_comment(target uuid,expected_revision integer,outcome text,reason text)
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
      where p.id=c.post_id and p.status='approved' and a.eligible and not a.suspended and pa.eligible and not pa.suspended
      and not exists(select 1 from noor_community.blocks b where
        (b.blocker_id=c.author_id and b.blocked_id=p.author_id) or (b.blocker_id=p.author_id and b.blocked_id=c.author_id))
    )) returning c.id into changed;
  if changed is null then raise exception 'comment not reviewable' using errcode='42501'; end if;
  insert into noor_community.moderation_decisions(moderator_id,comment_id,target_revision,outcome,reason)
    values(uid,changed,expected_revision,outcome,cleaned);
end $comment$;

alter function noor_community_api.pending_comments(integer) owner to noor_community_review_owner;
alter function noor_community_api.review_comment(uuid,integer,text,text) owner to noor_community_review_owner;
revoke all on function noor_community_api.pending_comments(integer),noor_community_api.review_comment(uuid,integer,text,text) from public,anon,authenticated;
grant execute on function noor_community_api.pending_comments(integer),noor_community_api.review_comment(uuid,integer,text,text) to authenticated;
commit;
