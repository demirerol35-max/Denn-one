\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003');
insert into noor_community.members(user_id,eligible,moderator) select id,true,id='00000000-0000-4000-8000-000000000002' from auth.users;
insert into noor_community.profiles(user_id,pseudonym) select user_id,'Test member' from noor_community.members;
insert into noor_community.rules_acceptances(user_id,rules_version) select user_id,'pilot-1' from noor_community.members;
insert into noor_community.posts(id,author_id,category,body,status) values
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','question','Approved','approved'),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000001','question','Removed','removed');
insert into noor_community.comments(id,post_id,author_id,body) values
 ('00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000003','Priority'),
 ('00000000-0000-4000-8000-000000000022','00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000002','Own'),
 ('00000000-0000-4000-8000-000000000023','00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000003','Removed parent'),
 ('00000000-0000-4000-8000-000000000024','00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000003','Manual');
set local role noor_community_screen_worker;
do $test$ begin
  if not noor_community_api.record_comment_screening('00000000-0000-4000-8000-000000000021',1,'priority') then raise exception 'Missing screening'; end if;
  if noor_community_api.record_comment_screening('00000000-0000-4000-8000-000000000021',1,'standard') then raise exception 'Duplicate screening'; end if;
  if noor_community_api.record_comment_screening('00000000-0000-4000-8000-000000000024',2,'standard') then raise exception 'Wrong revision accepted'; end if;
  begin
    perform noor_community_api.review_comment('00000000-0000-4000-8000-000000000021',1,'approved','Worker');
    raise exception 'Worker can approve';
  exception when insufficient_privilege then null; end;
end $test$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $test$ begin
  if (select count(*) from noor_community_api.list_comments('00000000-0000-4000-8000-000000000011'))<>0 then raise exception 'Unreviewed comment visible'; end if;
  begin
    perform noor_community_api.pending_comments();
    raise exception 'Member can see review queue';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.record_comment_screening('00000000-0000-4000-8000-000000000021',1,'standard');
    raise exception 'Member can set triage';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $test$ begin
  if (select count(*) from noor_community_api.pending_comments())<>3 then raise exception 'Wrong review visibility'; end if;
  if (select queue from noor_community_api.pending_comments(1))<>'priority' then raise exception 'Wrong review order'; end if;
  if (select queue from noor_community_api.pending_comments() where comment_id='00000000-0000-4000-8000-000000000024')<>'manual' then raise exception 'Wrong default queue'; end if;
  begin
    perform noor_community_api.review_comment('00000000-0000-4000-8000-000000000022',1,'approved','Self');
    raise exception 'Self approval';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.review_comment('00000000-0000-4000-8000-000000000023',1,'approved','Removed parent');
    raise exception 'Removed parent approval';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.review_comment('00000000-0000-4000-8000-000000000021',2,'approved','Wrong revision');
    raise exception 'Wrong revision approved';
  exception when insufficient_privilege then null; end;
  perform noor_community_api.review_comment('00000000-0000-4000-8000-000000000021',1,'approved','Human review');
  perform noor_community_api.review_comment('00000000-0000-4000-8000-000000000023',1,'rejected','Parent removed');
  begin
    perform noor_community_api.review_comment('00000000-0000-4000-8000-000000000021',1,'rejected','Duplicate');
    raise exception 'Duplicate decision';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $test$ begin
  if (select count(*) from noor_community_api.list_comments('00000000-0000-4000-8000-000000000011'))<>1 then raise exception 'Approved comment not visible'; end if;
end $test$;
reset role;
do $test$ begin
  if (select count(*) from noor_community.moderation_decisions where comment_id is not null)<>2 then raise exception 'Wrong decision history'; end if;
  if has_table_privilege('noor_community_screen_owner','noor_community.comments','UPDATE') then raise exception 'AI worker overprivileged'; end if;
end $test$;
rollback;
\echo 'Community A8 comment review checks passed'
