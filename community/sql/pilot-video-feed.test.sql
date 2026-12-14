\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003');
insert into noor_community.members(user_id,eligible,moderator,moderator_scopes) values
 ('00000000-0000-4000-8000-000000000001',true,false,array[]::text[]),
 ('00000000-0000-4000-8000-000000000002',true,true,array['posts']),
 ('00000000-0000-4000-8000-000000000003',true,false,array[]::text[]);
insert into noor_community.profiles(user_id,pseudonym) select user_id,'Test member' from noor_community.members;
insert into noor_community.rules_acceptances(user_id,rules_version) select user_id,'pilot-1' from noor_community.members;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
select set_config('test.video',noor_community_api.create_video_post('reminder','Video example','https://www.youtube.com/watch?v=AbCdEfGhI_1')::text,true);
select set_config('test.pending',noor_community_api.create_video_post('reminder','Pending example','https://www.instagram.com/reel/AbCd_12-3/')::text,true);
select set_config('test.text',noor_community_api.create_post('question','Text example')::text,true);
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
select noor_community_api.review_video_post(current_setting('test.video')::uuid,1,'https://www.youtube.com/watch?v=AbCdEfGhI_1','approved','Test approval',true);
select noor_community_api.review_post(current_setting('test.text')::uuid,1,'approved','Test approval');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $test$
begin
 if (select count(*) from noor_community_api.list_feed_with_video())<>2 then raise exception 'Unexpected feed count'; end if;
 if not exists(select from noor_community_api.list_feed_with_video() where post_id=current_setting('test.video')::uuid and video_provider='youtube' and revision=1) then raise exception 'Missing video metadata'; end if;
 if not exists(select from noor_community_api.list_feed_with_video() where post_id=current_setting('test.text')::uuid and video_provider is null) then raise exception 'Text post mislabeled'; end if;
 if exists(select from noor_community_api.list_feed_with_video() f where to_jsonb(f)?'video_url') then raise exception 'Feed leaks URL'; end if;
 if (select count(*) from noor_community_api.list_feed_with_video(1))<>1 then raise exception 'Page limit bypassed'; end if;
 if noor_community_api.get_post_video_revision(current_setting('test.video')::uuid,1) is distinct from 'https://www.youtube.com/watch?v=AbCdEfGhI_1' then raise exception 'Approved video unavailable'; end if;
 if noor_community_api.get_post_video_revision(current_setting('test.video')::uuid,2) is not null then raise exception 'Stale consent accepted'; end if;
 if noor_community_api.get_post_video_revision(current_setting('test.pending')::uuid,1) is not null then raise exception 'Pending URL disclosed'; end if;
 begin
  perform noor_community_api.get_post_video(current_setting('test.video')::uuid);
  raise exception 'Unversioned RPC remains accessible';
 exception when insufficient_privilege then null; end;
end $test$;
reset role;
insert into noor_community.blocks(blocker_id,blocked_id) values ('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000001');
set local role authenticated;
do $test$ begin
 if exists(select from noor_community_api.list_feed_with_video()) then raise exception 'Blocked content visible'; end if;
 if noor_community_api.get_post_video_revision(current_setting('test.video')::uuid,1) is not null then raise exception 'Blocked URL disclosed'; end if;
end $test$;
reset role;
delete from noor_community.blocks;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
select noor_community_api.remove_published_content('post',current_setting('test.video')::uuid,1,'Test removal');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $test$ begin
 if (select count(*) from noor_community_api.list_feed_with_video())<>1 then raise exception 'Removed video visible'; end if;
 if noor_community_api.get_post_video_revision(current_setting('test.video')::uuid,1) is not null then raise exception 'Removed URL disclosed'; end if;
end $test$;
rollback;
\echo 'Community A15g video feed checks passed'
