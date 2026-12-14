\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003'),('00000000-0000-4000-8000-000000000004');
insert into noor_community.members(user_id,eligible,moderator,moderator_scopes) values
 ('00000000-0000-4000-8000-000000000001',true,false,array[]::text[]),
 ('00000000-0000-4000-8000-000000000002',true,true,array['posts']),
 ('00000000-0000-4000-8000-000000000003',true,true,array['comments']),
 ('00000000-0000-4000-8000-000000000004',true,false,array[]::text[]);
insert into noor_community.profiles(user_id,pseudonym) select user_id,'Test member' from noor_community.members;
insert into noor_community.rules_acceptances(user_id,rules_version) select user_id,'pilot-1' from noor_community.members;
insert into noor_community.posts(id,author_id,category,body,status) values
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','question','Reported','approved'),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000002','question','Own','approved'),
 ('00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000003','question','Moderator thread','approved'),
 ('00000000-0000-4000-8000-000000000014','00000000-0000-4000-8000-000000000001','question','Pending','pending');
insert into noor_community.comments(id,post_id,author_id,body,status) values
 ('00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000004','Reported comment','approved'),
 ('00000000-0000-4000-8000-000000000022','00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000004','Own thread conflict','approved'),
 ('00000000-0000-4000-8000-000000000023','00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','Remaining comment','approved');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $test$ begin
  begin
    perform noor_community_api.remove_published_content('post','00000000-0000-4000-8000-000000000011',1,'Unauthorized');
    raise exception 'Ordinary member can remove content';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $test$ begin
  begin
    perform noor_community_api.remove_published_content('comment','00000000-0000-4000-8000-000000000021',1,'Wrong scope');
    raise exception 'Post moderator can remove comments';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.remove_published_content('post','00000000-0000-4000-8000-000000000012',1,'Own');
    raise exception 'Own content removal by moderator allowed';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.remove_published_content('post','00000000-0000-4000-8000-000000000011',2,'Stale');
    raise exception 'Wrong revision allowed';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.remove_published_content('post','00000000-0000-4000-8000-000000000014',1,'Pending');
    raise exception 'Pending removal allowed';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $test$ begin
  begin
    perform noor_community_api.remove_published_content('comment','00000000-0000-4000-8000-000000000022',1,'Own thread');
    raise exception 'Own thread conflict accepted';
  exception when insufficient_privilege then null; end;
  if not noor_community_api.remove_published_content('comment','00000000-0000-4000-8000-000000000021',1,'Rule violation') then raise exception 'Comment removal failed'; end if;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
do $test$ begin
  if (select count(*) from noor_community_api.my_content_removals())<>1 then raise exception 'Own removal notice missing'; end if;
  if (select count(*) from noor_community_api.list_comments('00000000-0000-4000-8000-000000000011'))<>1 then raise exception 'Removed comment visible'; end if;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $test$ begin
  if not noor_community_api.remove_published_content('post','00000000-0000-4000-8000-000000000011',1,'Rule violation') then raise exception 'Post removal failed'; end if;
  begin
    perform noor_community_api.remove_published_content('post','00000000-0000-4000-8000-000000000011',1,'Duplicate');
    raise exception 'Duplicate removal accepted';
  exception when insufficient_privilege then null; end;
  if (select count(*) from noor_community_api.my_content_removals())<>0 then raise exception 'Foreign notice exposed'; end if;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $test$ begin
  if (select count(*) from noor_community_api.my_content_removals())<>1 then raise exception 'Post removal notice missing'; end if;
  if exists(select from noor_community_api.list_feed() where post_id='00000000-0000-4000-8000-000000000011') then raise exception 'Removed post visible'; end if;
  if (select count(*) from noor_community_api.list_comments('00000000-0000-4000-8000-000000000011'))<>0 then raise exception 'Removed thread visible'; end if;
end $test$;
reset role;
do $test$ begin
  if (select count(*) from noor_community.moderation_decisions where outcome='removed')<>2 then raise exception 'Removal audit wrong'; end if;
  if (select count(*) from noor_community.posts)<>4 or (select count(*) from noor_community.comments)<>3 then raise exception 'Evidence deleted'; end if;
  if has_table_privilege('noor_community_removal_owner','noor_community.members','UPDATE') then raise exception 'Removal role can sanction'; end if;
end $test$;
rollback;
\echo 'Community A13 removal checks passed'
