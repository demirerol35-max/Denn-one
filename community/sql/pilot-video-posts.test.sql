\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003');
insert into noor_community.members(user_id,eligible,moderator,moderator_scopes) values
 ('00000000-0000-4000-8000-000000000001',true,false,array[]::text[]),
 ('00000000-0000-4000-8000-000000000002',true,true,array['posts']),
 ('00000000-0000-4000-8000-000000000003',true,true,array['comments']);
insert into noor_community.profiles(user_id,pseudonym) select user_id,'Test member' from noor_community.members;
insert into noor_community.rules_acceptances(user_id,rules_version) select user_id,'pilot-1' from noor_community.members;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
select set_config('test.video_post',noor_community_api.create_video_post('reminder','Video example','https://www.youtube.com/watch?v=AbCdEfGhI_1')::text,true);
select set_config('test.tiktok_post',noor_community_api.create_video_post('reminder','Video example','https://www.tiktok.com/@demo/video/123456789')::text,true);
select set_config('test.facebook_post',noor_community_api.create_video_post('question','Video example','https://www.facebook.com/reel/123456789')::text,true);
select set_config('test.instagram_post',noor_community_api.create_video_post('question','Video example','https://www.instagram.com/reel/AbCd_12-3/')::text,true);
select noor_community_api.create_post('question','Text only');
do $test$ begin
 if noor_community_api.get_post_video(current_setting('test.video_post')::uuid) is not null then raise exception 'Pending video disclosed'; end if;
 begin
  perform noor_community_api.create_video_post('question','Hostile','https://www.youtube.com.evil.example/watch?v=AbCdEfGhI_1');
  raise exception 'Hostile provider accepted';
 exception when invalid_parameter_value then null; end;
 begin
  perform noor_community_api.create_video_post('question','Rate','https://www.youtube.com/watch?v=AbCdEfGhI_1');
  raise exception 'Shared rate limit bypassed';
 exception when program_limit_exceeded then null; end;
 begin
  perform noor_community_api.pending_video_posts();
  raise exception 'Ordinary member sees review queue';
 exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $test$ begin
 begin
  perform noor_community_api.pending_video_posts();
  raise exception 'Comment moderator sees video queue';
 exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $test$ begin
 if (select count(*) from noor_community_api.pending_video_posts())<>4 then raise exception 'Video queue missing'; end if;
 if (select count(*) from noor_community_api.pending_posts())<>1 then raise exception 'Video in ordinary queue'; end if;
 if exists(select from noor_community_api.pending_video_posts() where queue<>'manual') then raise exception 'Video not routed to manual review'; end if;
 begin
  perform noor_community_api.review_post(current_setting('test.video_post')::uuid,1,'approved','Bypass');
  raise exception 'Text approval bypass';
 exception when insufficient_privilege then null; end;
 begin
  perform noor_community_api.review_video_post(current_setting('test.video_post')::uuid,1,'https://www.youtube.com/watch?v=AbCdEfGhI_1','approved','Not watched',false);
  raise exception 'Missing confirmation accepted';
 exception when invalid_parameter_value then null; end;
 begin
  perform noor_community_api.review_video_post(current_setting('test.video_post')::uuid,1,'https://www.youtube.com/watch?v=12345678901','approved','Wrong video',true);
  raise exception 'Wrong URL accepted';
 exception when insufficient_privilege then null; end;
 begin
  perform noor_community_api.review_video_post(current_setting('test.video_post')::uuid,2,'https://www.youtube.com/watch?v=AbCdEfGhI_1','approved','Wrong revision',true);
  raise exception 'Wrong revision accepted';
 exception when insufficient_privilege then null; end;
 perform noor_community_api.review_video_post(current_setting('test.video_post')::uuid,1,'https://www.youtube.com/watch?v=AbCdEfGhI_1','approved','Reviewed test video',true);
 perform noor_community_api.review_video_post(current_setting('test.tiktok_post')::uuid,1,'https://www.tiktok.com/@demo/video/123456789','rejected','Unavailable',false);
 if (select count(*) from noor_community_api.pending_video_posts())<>2 then raise exception 'Queue not updated'; end if;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $test$ begin
 if noor_community_api.get_post_video(current_setting('test.video_post')::uuid) is distinct from 'https://www.youtube.com/watch?v=AbCdEfGhI_1' then raise exception 'Approved video missing'; end if;
 if noor_community_api.get_post_video(current_setting('test.tiktok_post')::uuid) is not null then raise exception 'Rejected video disclosed'; end if;
 if noor_community_api.get_post_video(current_setting('test.facebook_post')::uuid) is not null then raise exception 'Pending video disclosed'; end if;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
select noor_community_api.remove_published_content('post',current_setting('test.video_post')::uuid,1,'Removed test video');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $test$ begin
 if noor_community_api.get_post_video(current_setting('test.video_post')::uuid) is not null then raise exception 'Removed video disclosed'; end if;
end $test$;
reset role;
do $test$ begin
 if (select count(*) from noor_community.moderation_decisions where post_id=current_setting('test.video_post')::uuid)<>2 then raise exception 'Missing review/removal audit'; end if;
 if has_column_privilege('noor_community_review_owner','noor_community.posts','video_url','UPDATE') then raise exception 'Moderator can change reviewed URL'; end if;
end $test$;
rollback;
\echo 'Community A15b video approval checks passed'
