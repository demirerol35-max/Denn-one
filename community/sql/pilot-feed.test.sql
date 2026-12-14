\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003'),('00000000-0000-4000-8000-000000000004');
insert into noor_community.members(user_id,eligible,suspended)
 select id,true,id='00000000-0000-4000-8000-000000000004' from auth.users;
insert into noor_community.profiles(user_id,pseudonym) select user_id,'Test member' from noor_community.members;
insert into noor_community.rules_acceptances(user_id,rules_version) select user_id,'pilot-1' from noor_community.members;
insert into noor_community.posts(id,author_id,category,body,status) values
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','question','Visible','approved'),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000001','question','Pending','pending'),
 ('00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000003','question','Blocked','approved'),
 ('00000000-0000-4000-8000-000000000014','00000000-0000-4000-8000-000000000004','question','Suspended','approved');
insert into noor_community.blocks(blocker_id,blocked_id) values ('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000002');
insert into noor_community.comments(post_id,author_id,body,status) values
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','Approved','approved'),
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000003','Blocked comment','approved');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $test$ begin
  if (select count(*) from noor_community_api.list_feed())<>1 then raise exception 'Feed visibility failure'; end if;
  if (select comment_count from noor_community_api.list_feed())<>1 then raise exception 'Comment count leaked blocked content'; end if;
  if (select count(*) from noor_community_api.list_comments('00000000-0000-4000-8000-000000000011'))<>1 then raise exception 'Blocked comment visible'; end if;
  if (select count(*) from noor_community_api.list_comments('00000000-0000-4000-8000-000000000012'))<>0 then raise exception 'Pending post visible'; end if;
  perform noor_community_api.set_like('00000000-0000-4000-8000-000000000011',true);
  perform noor_community_api.set_like('00000000-0000-4000-8000-000000000011',true);
  if (select like_count from noor_community_api.list_feed())<>1 or not (select liked from noor_community_api.list_feed()) then raise exception 'Duplicate or missing reaction'; end if;
  perform noor_community_api.set_like('00000000-0000-4000-8000-000000000011',false);
  if (select like_count from noor_community_api.list_feed())<>0 then raise exception 'Unlike failure'; end if;
  perform noor_community_api.create_comment('00000000-0000-4000-8000-000000000011','Bonjour');
  if (select comment_count from noor_community_api.list_feed())<>1 then raise exception 'Pending comment visible'; end if;
  begin
    perform noor_community_api.set_like('00000000-0000-4000-8000-000000000013',true);
    raise exception 'Blocked reaction accepted';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.create_comment('00000000-0000-4000-8000-000000000012','Pending target');
    raise exception 'Comment on pending target accepted';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.list_feed(51);
    raise exception 'Oversized page accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform noor_community_api.list_feed(20,now(),null);
    raise exception 'Incomplete cursor accepted';
  exception when invalid_parameter_value then null; end;
  begin
    update noor_community.comments set status='approved';
    raise exception 'Direct approval accepted';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $test$ begin
  if noor_community_api.set_like('00000000-0000-4000-8000-000000000011',true) is not true then raise exception 'Unblocked reaction refused'; end if;
end $test$;
reset role;
do $test$ begin
  if (select count(*) from noor_community.comments where status='pending' and author_id='00000000-0000-4000-8000-000000000002')<>1 then raise exception 'Pending comment missing'; end if;
  if has_table_privilege('noor_community_feed_owner','noor_community.posts','UPDATE') or has_table_privilege('noor_community_feed_owner','noor_community.comments','UPDATE') then raise exception 'Feed role can approve'; end if;
end $test$;
rollback;
\echo 'Community A7 feed checks passed'
