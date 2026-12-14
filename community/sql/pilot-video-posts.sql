-- A15b: canonical video attachments and explicit human video approval.
-- Isolated pilot only. Never fetch media or trust provider HTML here.
begin;
create function noor_community_api.canonical_video_url(value text)
returns boolean language sql immutable set search_path=pg_catalog as $video$
 select value is not null and octet_length(value)<=512 and value !~ '[[:space:][:cntrl:]]' and (
 value ~ '^https://www[.]youtube[.]com/watch[?]v=[A-Za-z0-9_-]{11}$'
 or value ~ '^https://www[.]youtube[.]com/shorts/[A-Za-z0-9_-]{11}$'
 or value ~ '^https://www[.]tiktok[.]com/@[A-Za-z0-9._]{1,64}/video/[1-9][0-9]{0,24}$'
 or value ~ '^https://www[.]facebook[.]com/(reel/[1-9][0-9]{0,24}|watch/[?]v=[1-9][0-9]{0,24})$'
 or value ~ '^https://www[.]instagram[.]com/(reel|p|tv)/[A-Za-z0-9_-]{1,64}/$'
 )
$video$;
revoke all on function noor_community_api.canonical_video_url(text) from public,anon,authenticated;
grant execute on function noor_community_api.canonical_video_url(text) to noor_community_rpc_owner,noor_community_review_owner,noor_community_removal_owner;
alter table noor_community.posts add column video_url text, add column video_reviewed_revision integer;
alter table noor_community.posts add constraint video_url_canonical check (video_url is null or noor_community_api.canonical_video_url(video_url));
alter table noor_community.posts add constraint video_review_revision_valid check (
 (video_url is not null or video_reviewed_revision is null)
 and (video_reviewed_revision is null or video_reviewed_revision=revision)
 and (status<>'approved' or video_url is null or (video_reviewed_revision is not null and video_reviewed_revision=revision))
);
grant update(video_reviewed_revision) on noor_community.posts to noor_community_review_owner;

create function noor_community_api.create_video_post(category text,body text,video_url text)
returns uuid language plpgsql security definer set search_path=pg_catalog as $video$
declare uid uuid := noor_community_api.require_member(true); cleaned text := noor_community_api.clean_text(body,1500); new_id uuid;
begin
 if category is null or category not in ('reminder','question','mutual-aid','dua-request')
 or not noor_community_api.canonical_video_url(video_url) then
   raise exception 'invalid video post' using errcode='22023';
 end if;
 if not exists(select 1 from noor_community.profiles where user_id=uid) then raise exception 'pseudonym required' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended('noor-community-post:'||uid::text,0));
 perform noor_community_api.require_member(true);
 if (select count(*) from noor_community.posts where author_id=uid and created_at>=now()-interval '1 hour')>=5 then
   raise exception 'post rate limit' using errcode='54000';
 end if;
 insert into noor_community.posts(author_id,category,body,video_url) values(uid,category,cleaned,video_url) returning id into new_id;
 return new_id;
end $video$;
alter function noor_community_api.create_video_post(text,text,text) owner to noor_community_rpc_owner;

-- Separate video queue; no silent mixing with text-only approval.
create function noor_community_api.pending_video_posts(page_size integer default 30)
returns table(post_id uuid,revision integer,category text,body text,pseudonym text,video_url text,queue text,created_at timestamptz)
language plpgsql security definer set search_path=pg_catalog as $video$
declare uid uuid := noor_community_api.require_scope('posts');
begin
 if page_size is null or page_size not between 1 and 100 then raise exception 'invalid page size' using errcode='22023'; end if;
 return query select p.id,p.revision,p.category,p.body,f.pseudonym,p.video_url,
   case when s.queue='priority' then 'priority' else 'manual' end,p.created_at
   from noor_community.posts p join noor_community.profiles f on f.user_id=p.author_id
   left join noor_community.post_screenings s on s.post_id=p.id and s.revision=p.revision
   where p.status='pending' and p.video_url is not null and p.author_id<>uid
   order by case when s.queue='priority' then 0 else 1 end,p.created_at,p.id limit page_size;
end $video$;
alter function noor_community_api.pending_video_posts(integer) owner to noor_community_review_owner;

create function noor_community_api.review_video_post(target uuid,expected_revision integer,expected_video_url text,outcome text,reason text,video_reviewed boolean)
returns void language plpgsql security definer set search_path=pg_catalog as $video$
declare uid uuid := noor_community_api.require_scope('posts'); cleaned text := btrim(reason); changed uuid;
begin
 if target is null or expected_revision is null or expected_revision<1 or not noor_community_api.canonical_video_url(expected_video_url)
 or outcome is null or outcome not in ('approved','rejected') or cleaned is null
 or char_length(cleaned) not between 1 and 1000 or octet_length(cleaned)>4000
 or (outcome='approved' and video_reviewed is distinct from true) then
   raise exception 'explicit video review required' using errcode='22023';
 end if;
 update noor_community.posts p set status=outcome,updated_at=greatest(now(),p.created_at),
   video_reviewed_revision=case when outcome='approved' then expected_revision else null end
 where p.id=target and p.revision=expected_revision and p.video_url=expected_video_url
   and p.status='pending' and p.author_id<>uid
   and (outcome='rejected' or exists(select 1 from noor_community.members m where m.user_id=p.author_id
     and m.eligible and not m.suspended and not m.community_banned and (m.community_suspended_until is null or m.community_suspended_until<=now())))
 returning p.id into changed;
 if changed is null then raise exception 'video post not reviewable' using errcode='42501'; end if;
 insert into noor_community.moderation_decisions(moderator_id,post_id,target_revision,outcome,reason)
 values(uid,changed,expected_revision,outcome,cleaned);
end $video$;
alter function noor_community_api.review_video_post(uuid,integer,text,text,text,boolean) owner to noor_community_review_owner;

-- Return the canonical link only on demand, for an approved visible revision.
create function noor_community_api.get_post_video(target uuid)
returns text language plpgsql security definer set search_path=pg_catalog as $video$
declare uid uuid := noor_community_api.require_member(true); answer text;
begin
 select p.video_url into answer from noor_community.posts p where p.id=target and p.status='approved'
   and p.video_reviewed_revision=p.revision and noor_community_api.visible_member(uid,p.author_id);
 return answer;
end $video$;
alter function noor_community_api.get_post_video(uuid) owner to noor_community_feed_owner;
revoke all on function noor_community_api.create_video_post(text,text,text),noor_community_api.pending_video_posts(integer),noor_community_api.review_video_post(uuid,integer,text,text,text,boolean),noor_community_api.get_post_video(uuid) from public,anon,authenticated;
grant execute on function noor_community_api.create_video_post(text,text,text),noor_community_api.pending_video_posts(integer),noor_community_api.review_video_post(uuid,integer,text,text,text,boolean),noor_community_api.get_post_video(uuid) to authenticated;

create or replace function noor_community_api.pending_posts(page_size integer default 30)
returns table(post_id uuid,revision integer,category text,body text,pseudonym text,queue text,created_at timestamptz)
language plpgsql security definer set search_path=pg_catalog as $review$
declare uid uuid := noor_community_api.require_scope('posts');
begin
  if page_size is null or page_size not between 1 and 100 then raise exception 'invalid page size' using errcode='22023'; end if;
  return query select p.id,p.revision,p.category,p.body,f.pseudonym,coalesce(s.queue,'manual'),p.created_at
    from noor_community.posts p join noor_community.profiles f on f.user_id=p.author_id
    left join noor_community.post_screenings s on s.post_id=p.id and s.revision=p.revision
    where p.status='pending' and p.video_url is null and p.author_id<>uid
    order by case coalesce(s.queue,'manual') when 'priority' then 0 when 'manual' then 1 else 2 end,p.created_at,p.id
    limit page_size;
end $review$;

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
    where p.id=target and p.revision=expected_revision and p.status='pending' and p.video_url is null and p.author_id<>uid
    and (outcome='rejected' or exists(select 1 from noor_community.members m where m.user_id=p.author_id and m.eligible and not m.suspended and not m.community_banned and (m.community_suspended_until is null or m.community_suspended_until<=now())))
    returning p.id into changed;
  if changed is null then raise exception 'post not reviewable' using errcode='42501'; end if;
  insert into noor_community.moderation_decisions(moderator_id,post_id,target_revision,outcome,reason)
    values(uid,changed,expected_revision,outcome,cleaned);
end $review$;

commit;
