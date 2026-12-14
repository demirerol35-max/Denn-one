\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003');
insert into noor_community.members(user_id,eligible) select id,true from auth.users;
insert into noor_community.profiles(user_id,pseudonym) select user_id,'Test member' from noor_community.members;
insert into noor_community.rules_acceptances(user_id,rules_version) select user_id,'pilot-1' from noor_community.members;
insert into noor_community.posts(id,author_id,category,body,status) values
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','question','Visible','approved'),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000002','question','Own','approved'),
 ('00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000001','question','Pending','pending');
insert into noor_community.comments(id,post_id,author_id,body,status) values
 ('00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000003','Comment','approved');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $test$
declare r uuid; h uuid;
begin
  r := noor_community_api.report_content('post','00000000-0000-4000-8000-000000000011','spam','Test report');
  if r is null or r is distinct from noor_community_api.report_content('post','00000000-0000-4000-8000-000000000011','spam','Retry') then raise exception 'Report deduplication failed'; end if;
  perform noor_community_api.report_content('comment','00000000-0000-4000-8000-000000000021','harassment');
  begin
    perform noor_community_api.report_content('post','00000000-0000-4000-8000-000000000012','spam');
    raise exception 'Self report accepted';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.report_content('post','00000000-0000-4000-8000-000000000013','spam');
    raise exception 'Pending target exposed';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.report_content('post','00000000-0000-4000-8000-000000000011','invalid');
    raise exception 'Invalid reason accepted';
  exception when invalid_parameter_value then null; end;
  h := noor_community_api.block_content_author('post','00000000-0000-4000-8000-000000000011');
  if h is null or (select count(*) from noor_community_api.list_blocked())<>1 then raise exception 'Block missing'; end if;
  if exists(select from noor_community_api.list_feed() where post_id='00000000-0000-4000-8000-000000000011') then raise exception 'Blocked content visible'; end if;
  if (select count(*) from noor_community_api.list_comments('00000000-0000-4000-8000-000000000011'))<>0 then raise exception 'Blocked thread visible'; end if;
  perform set_config('noor.test.block_token',h::text,true);
  begin
    perform count(*) from noor_community.reports;
    raise exception 'Direct report read';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $test$ begin
  if (select count(*) from noor_community_api.list_blocked())<>0 then raise exception 'Other member block list exposed'; end if;
  if noor_community_api.unblock_member(current_setting('noor.test.block_token')::uuid) then raise exception 'Other member can unblock'; end if;
  if exists(select from noor_community_api.list_feed() where post_id='00000000-0000-4000-8000-000000000012') then raise exception 'Reverse block failed'; end if;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $test$ begin
  if not noor_community_api.unblock_member(current_setting('noor.test.block_token')::uuid) then raise exception 'Unblock failed'; end if;
  if noor_community_api.unblock_member(current_setting('noor.test.block_token')::uuid) then raise exception 'Repeated unblock wrong'; end if;
  if not exists(select from noor_community_api.list_feed() where post_id='00000000-0000-4000-8000-000000000011') then raise exception 'Unblocked content hidden'; end if;
  perform noor_community_api.block_content_author('comment','00000000-0000-4000-8000-000000000021');
  if (select count(*) from noor_community_api.list_comments('00000000-0000-4000-8000-000000000011'))<>0 then raise exception 'Blocked comment visible'; end if;
end $test$;
reset role;
do $test$ begin
  if (select count(*) from noor_community.reports)<>2 then raise exception 'Wrong report count'; end if;
  if (select count(*) from noor_community.block_handles)<>1 then raise exception 'Block handle cleanup failed'; end if;
  if has_table_privilege('noor_community_safety_owner','noor_community.posts','UPDATE') or has_table_privilege('noor_community_safety_owner','noor_community.reports','UPDATE') then raise exception 'Safety role overprivileged'; end if;
end $test$;
rollback;
\echo 'Community A9 safety checks passed'
