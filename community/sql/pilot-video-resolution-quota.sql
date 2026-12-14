-- A15j: isolated quota reservation for external short-link resolution.
-- No URL, provider identifier or remote response retained. No network here.
begin;
create role noor_community_resolution_owner nologin noinherit nobypassrls;
grant usage on schema noor_community,noor_community_api,auth to noor_community_resolution_owner;
grant execute on function auth.uid(),noor_community_api.require_member(boolean) to noor_community_resolution_owner;
create table noor_community.video_resolution_quota (
 member_id uuid not null references noor_community.members(user_id) on delete cascade,
 bucket timestamptz not null,
 attempts integer not null check(attempts between 1 and 5),
 primary key(member_id,bucket)
);
create table noor_community.video_resolution_global_quota (
 bucket timestamptz primary key,
 attempts integer not null check(attempts between 1 and 100)
);
alter table noor_community.video_resolution_quota enable row level security;
alter table noor_community.video_resolution_quota force row level security;
alter table noor_community.video_resolution_global_quota enable row level security;
alter table noor_community.video_resolution_global_quota force row level security;
revoke all on noor_community.video_resolution_quota,noor_community.video_resolution_global_quota from public,anon,authenticated;
grant select,insert,update,delete on noor_community.video_resolution_quota,noor_community.video_resolution_global_quota to noor_community_resolution_owner;
create policy resolution_member_internal on noor_community.video_resolution_quota for all to noor_community_resolution_owner using(true) with check(true);
create policy resolution_global_internal on noor_community.video_resolution_global_quota for all to noor_community_resolution_owner using(true) with check(true);
create function noor_community_api.reserve_video_resolution()
returns boolean language plpgsql security definer set search_path=pg_catalog as $quota$
declare uid uuid:=noor_community_api.require_member(true);
 window_start timestamptz;
begin
 -- A single transaction lock serializes both quota counters. Fixed windows
 -- are deliberately conservative pilot limits, not a rolling-window guarantee.
 perform pg_advisory_xact_lock(hashtextextended('noor-community-video-resolution-global',0));
 perform noor_community_api.require_member(true);
 window_start:=date_bin(interval '10 minutes',clock_timestamp(),timestamptz '2000-01-01 00:00:00+00');
 delete from noor_community.video_resolution_quota where bucket<window_start-interval '1 hour';
 delete from noor_community.video_resolution_global_quota where bucket<window_start-interval '1 hour';
 if exists(select from noor_community.video_resolution_quota q where q.member_id=uid and q.bucket=window_start and q.attempts>=5)
 or exists(select from noor_community.video_resolution_global_quota q where q.bucket=window_start and q.attempts>=100) then return false; end if;
 insert into noor_community.video_resolution_quota(member_id,bucket,attempts) values(uid,window_start,1)
 on conflict(member_id,bucket) do update set attempts=video_resolution_quota.attempts+1;
 insert into noor_community.video_resolution_global_quota(bucket,attempts) values(window_start,1)
 on conflict(bucket) do update set attempts=video_resolution_global_quota.attempts+1;
 return true;
end $quota$;
alter function noor_community_api.reserve_video_resolution() owner to noor_community_resolution_owner;
revoke all on function noor_community_api.reserve_video_resolution() from public,anon,authenticated;
grant execute on function noor_community_api.reserve_video_resolution() to authenticated;
commit;
