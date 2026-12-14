-- A15g: video metadata for the authorized feed, without disclosing external URLs.
-- Isolated pilot only. Reuse the existing visibility and pagination rules.
begin;
create function noor_community_api.list_feed_with_video(page_size integer default 20,before_time timestamptz default null,before_id uuid default null)
returns table(post_id uuid,category text,body text,pseudonym text,created_at timestamptz,like_count bigint,comment_count bigint,liked boolean,revision integer,video_provider text)
language sql security definer set search_path=pg_catalog as $video$
 select f.post_id,f.category,f.body,f.pseudonym,f.created_at,f.like_count,f.comment_count,f.liked,p.revision,
   case when p.video_reviewed_revision=p.revision then
     case
       when p.video_url like 'https://www.youtube.com/%' then 'youtube'
       when p.video_url like 'https://www.tiktok.com/%' then 'tiktok'
       when p.video_url like 'https://www.facebook.com/%' then 'facebook'
       when p.video_url like 'https://www.instagram.com/%' then 'instagram'
       else null
     end
   else null end
 from noor_community_api.list_feed(page_size,before_time,before_id) f
 join noor_community.posts p on p.id=f.post_id and p.status='approved'
 order by f.created_at desc,f.post_id desc
$video$;
alter function noor_community_api.list_feed_with_video(integer,timestamptz,uuid) owner to noor_community_feed_owner;
revoke all on function noor_community_api.list_feed_with_video(integer,timestamptz,uuid) from public,anon,authenticated;
grant execute on function noor_community_api.list_feed_with_video(integer,timestamptz,uuid) to authenticated;

-- Fetch only the exact revision the member consented to. Do not expose a URL
-- for a changed, removed, blocked or otherwise inaccessible publication.
create function noor_community_api.get_post_video_revision(target uuid,expected_revision integer)
returns text language plpgsql security definer set search_path=pg_catalog as $video$
declare uid uuid := noor_community_api.require_member(true); answer text;
begin
 if target is null or expected_revision is null or expected_revision<1 then
   raise exception 'invalid video revision' using errcode='22023';
 end if;
 select p.video_url into answer from noor_community.posts p where p.id=target and p.status='approved'
   and p.revision=expected_revision and p.video_reviewed_revision=p.revision
   and noor_community_api.visible_member(uid,p.author_id);
 return answer;
end $video$;
alter function noor_community_api.get_post_video_revision(uuid,integer) owner to noor_community_feed_owner;
revoke all on function noor_community_api.get_post_video_revision(uuid,integer) from public,anon,authenticated;
grant execute on function noor_community_api.get_post_video_revision(uuid,integer) to authenticated;
-- Retire the earlier unversioned endpoint, leaving its owner-only implementation
-- for migration history. All new client requests must carry the expected revision.
revoke execute on function noor_community_api.get_post_video(uuid) from authenticated;
commit;
