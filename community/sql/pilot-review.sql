-- A5: review queue and human decisions on posts. Isolated test proposal only.
-- Apply after pilot-api.sql. No production migration or exposed API schema.
begin;
create role noor_community_review_owner nologin noinherit nobypassrls;
create role noor_community_screen_owner nologin noinherit nobypassrls;
create role noor_community_screen_worker nologin noinherit nobypassrls;
grant usage on schema noor_community, noor_community_api, auth to noor_community_review_owner;
grant execute on function auth.uid() to noor_community_review_owner;
grant usage on schema noor_community, noor_community_api to noor_community_screen_owner;
grant usage on schema noor_community_api to noor_community_screen_worker;

create table noor_community.post_screenings (
  post_id uuid not null references noor_community.posts(id) on delete cascade,
  revision integer not null check (revision>0),
  queue text not null check (queue in ('standard','priority','manual')),
  created_at timestamptz not null default now(),
  primary key (post_id, revision)
);
alter table noor_community.post_screenings enable row level security;
alter table noor_community.post_screenings force row level security;
revoke all on noor_community.post_screenings from public, anon, authenticated;
grant select on noor_community.post_screenings to noor_community_review_owner;
create policy review_screen_read on noor_community.post_screenings for select to noor_community_review_owner using (true);
grant select,insert on noor_community.post_screenings to noor_community_screen_owner;
create policy screen_read on noor_community.post_screenings for select to noor_community_screen_owner using (true);
create policy screen_insert on noor_community.post_screenings for insert to noor_community_screen_owner with check (true);
grant select(id,revision,status) on noor_community.posts to noor_community_screen_owner;
create policy screen_pending_read on noor_community.posts for select to noor_community_screen_owner using (status='pending');

-- Only the isolated worker role can record a triage result. First result per
-- revision wins; stale revisions are ignored. It cannot change a post status.
create function noor_community_api.record_post_screening(target uuid, expected_revision integer, triage text)
returns boolean language plpgsql security definer set search_path=pg_catalog as $screen$
begin
  if triage is null or triage not in ('standard','priority','manual') or expected_revision is null or expected_revision<1 then
    raise exception 'invalid screening' using errcode='22023';
  end if;
  insert into noor_community.post_screenings(post_id,revision,queue)
    select id,revision,triage from noor_community.posts where id=target and revision=expected_revision and status='pending'
    on conflict(post_id,revision) do nothing;
  return found;
end $screen$;
alter function noor_community_api.record_post_screening(uuid,integer,text) owner to noor_community_screen_owner;
revoke all on function noor_community_api.record_post_screening(uuid,integer,text) from public,anon,authenticated;
grant execute on function noor_community_api.record_post_screening(uuid,integer,text) to noor_community_screen_worker;

grant select on noor_community.members,noor_community.profiles,noor_community.posts to noor_community_review_owner;
grant update(status,updated_at) on noor_community.posts to noor_community_review_owner;
grant insert on noor_community.moderation_decisions to noor_community_review_owner;
create policy review_members_read on noor_community.members for select to noor_community_review_owner using (true);
create policy review_profiles_read on noor_community.profiles for select to noor_community_review_owner using (true);
create policy review_posts_read on noor_community.posts for select to noor_community_review_owner using (true);
create policy review_posts_update on noor_community.posts for update to noor_community_review_owner using (status='pending') with check (status in ('approved','rejected'));
create policy review_decisions_insert on noor_community.moderation_decisions for insert to noor_community_review_owner with check (post_id is not null and comment_id is null and outcome in ('approved','rejected'));

create function noor_community_api.require_moderator()
returns uuid language plpgsql security definer set search_path=pg_catalog as $review$
declare uid uuid := auth.uid();
begin
  if uid is null or not exists(select 1 from noor_community.members where user_id=uid and eligible and moderator and not suspended) then
    raise exception 'moderator access denied' using errcode='42501';
  end if;
  return uid;
end $review$;
alter function noor_community_api.require_moderator() owner to noor_community_review_owner;
revoke all on function noor_community_api.require_moderator() from public,anon,authenticated;

create function noor_community_api.pending_posts(page_size integer default 30)
returns table(post_id uuid,revision integer,category text,body text,pseudonym text,queue text,created_at timestamptz)
language plpgsql security definer set search_path=pg_catalog as $review$
declare uid uuid := noor_community_api.require_moderator();
begin
  if page_size is null or page_size not between 1 and 100 then raise exception 'invalid page size' using errcode='22023'; end if;
  return query select p.id,p.revision,p.category,p.body,f.pseudonym,coalesce(s.queue,'manual'),p.created_at
    from noor_community.posts p join noor_community.profiles f on f.user_id=p.author_id
    left join noor_community.post_screenings s on s.post_id=p.id and s.revision=p.revision
    where p.status='pending' and p.author_id<>uid
    order by case coalesce(s.queue,'manual') when 'priority' then 0 when 'manual' then 1 else 2 end,p.created_at,p.id
    limit page_size;
end $review$;

create function noor_community_api.review_post(target uuid, expected_revision integer, outcome text, reason text)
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
    and (outcome='rejected' or exists(select 1 from noor_community.members m where m.user_id=p.author_id and m.eligible and not m.suspended))
    returning p.id into changed;
  if changed is null then raise exception 'post not reviewable' using errcode='42501'; end if;
  insert into noor_community.moderation_decisions(moderator_id,post_id,target_revision,outcome,reason)
    values(uid,changed,expected_revision,outcome,cleaned);
end $review$;

alter function noor_community_api.pending_posts(integer) owner to noor_community_review_owner;
alter function noor_community_api.review_post(uuid,integer,text,text) owner to noor_community_review_owner;
revoke all on function noor_community_api.pending_posts(integer),noor_community_api.review_post(uuid,integer,text,text) from public,anon,authenticated;
grant execute on function noor_community_api.pending_posts(integer),noor_community_api.review_post(uuid,integer,text,text) to authenticated;
commit;
