\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003');
insert into noor_community.members(user_id,eligible) values
 ('00000000-0000-4000-8000-000000000001',true),
 ('00000000-0000-4000-8000-000000000002',true),
 ('00000000-0000-4000-8000-000000000003',false);
insert into noor_community.rules_acceptances(user_id,rules_version) values
 ('00000000-0000-4000-8000-000000000001','pilot-1'),
 ('00000000-0000-4000-8000-000000000003','pilot-1');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $test$
begin
 for i in 1..5 loop
  if noor_community_api.reserve_video_resolution() is distinct from true then raise exception 'Quota denied before limit'; end if;
 end loop;
 if noor_community_api.reserve_video_resolution() is distinct from false then raise exception 'Member quota bypassed'; end if;
 begin
  perform count(*) from noor_community.video_resolution_quota;
  raise exception 'Quota table disclosed';
 exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $test$ begin
 begin
  perform noor_community_api.reserve_video_resolution();
  raise exception 'Rules bypass';
 exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $test$ begin
 begin
  perform noor_community_api.reserve_video_resolution();
  raise exception 'Ineligible member quota allowed';
 exception when insufficient_privilege then null; end;
end $test$;
reset role;
do $test$ begin
 if (select sum(attempts) from noor_community.video_resolution_global_quota)<>5 then raise exception 'Wrong global counter'; end if;
end $test$;
insert into noor_community.rules_acceptances(user_id,rules_version) values ('00000000-0000-4000-8000-000000000002','pilot-1');
insert into noor_community.video_resolution_global_quota(bucket,attempts)
 values(date_bin(interval '10 minutes',clock_timestamp(),timestamptz '2000-01-01 00:00:00+00'),100)
 on conflict(bucket) do update set attempts=100;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $test$ begin
 if noor_community_api.reserve_video_resolution() is distinct from false then raise exception 'Global quota bypassed'; end if;
end $test$;
reset role;
do $test$ begin
 if exists(select from noor_community.video_resolution_quota where member_id='00000000-0000-4000-8000-000000000002') then raise exception 'Denied reservation changed member counter'; end if;
 if has_function_privilege('anon','noor_community_api.reserve_video_resolution()','EXECUTE') then raise exception 'Anonymous access allowed'; end if;
end $test$;
rollback;
\echo 'Community A15j quota checks passed'
