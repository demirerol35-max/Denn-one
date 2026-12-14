\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003');
insert into noor_community.members(user_id,eligible,moderator) values
 ('00000000-0000-4000-8000-000000000001',true,false),
 ('00000000-0000-4000-8000-000000000002',true,true),
 ('00000000-0000-4000-8000-000000000003',true,false);
insert into noor_community.profiles(user_id,pseudonym) select user_id,'Test member' from noor_community.members;
insert into noor_community.posts(id,author_id,category,body) values
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','question','Standard'),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000003','question','Priority'),
 ('00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000001','question','Manual'),
 ('00000000-0000-4000-8000-000000000014','00000000-0000-4000-8000-000000000002','question','Own');
set local role noor_community_screen_worker;
do $test$ begin
  if not noor_community_api.record_post_screening('00000000-0000-4000-8000-000000000011',1,'standard') then raise exception 'Screening missing'; end if;
  if not noor_community_api.record_post_screening('00000000-0000-4000-8000-000000000012',1,'priority') then raise exception 'Screening missing'; end if;
  if noor_community_api.record_post_screening('00000000-0000-4000-8000-000000000012',1,'standard') then raise exception 'Duplicate overwrote result'; end if;
  if noor_community_api.record_post_screening('00000000-0000-4000-8000-000000000013',2,'standard') then raise exception 'Wrong revision accepted'; end if;
  begin
    perform noor_community_api.review_post('00000000-0000-4000-8000-000000000011',1,'approved','Test');
    raise exception 'Worker can approve';
  exception when insufficient_privilege then null; end;
end $test$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $test$ begin
  begin
    perform noor_community_api.pending_posts();
    raise exception 'Member can see review queue';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.record_post_screening('00000000-0000-4000-8000-000000000011',1,'priority');
    raise exception 'Member can alter triage';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.review_post('00000000-0000-4000-8000-000000000011',1,'approved','Test');
    raise exception 'Member can approve';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $test$ begin
  if (select count(*) from noor_community_api.pending_posts())<>3 then raise exception 'Wrong review visibility'; end if;
  if (select queue from noor_community_api.pending_posts(1))<>'priority' then raise exception 'Priority ordering failed'; end if;
  if (select queue from noor_community_api.pending_posts() where post_id='00000000-0000-4000-8000-000000000013')<>'manual' then raise exception 'Missing screening did not route to manual'; end if;
  begin
    perform noor_community_api.review_post('00000000-0000-4000-8000-000000000014',1,'approved','Own');
    raise exception 'Self approval allowed';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.review_post('00000000-0000-4000-8000-000000000011',2,'approved','Wrong revision');
    raise exception 'Wrong revision approved';
  exception when insufficient_privilege then null; end;
  perform noor_community_api.review_post('00000000-0000-4000-8000-000000000011',1,'approved','Human reviewed');
  perform noor_community_api.review_post('00000000-0000-4000-8000-000000000012',1,'rejected','Human reviewed');
  begin
    perform noor_community_api.review_post('00000000-0000-4000-8000-000000000011',1,'rejected','Duplicate');
    raise exception 'Duplicate decision allowed';
  exception when insufficient_privilege then null; end;
end $test$;
reset role;
do $test$ begin
  if (select count(*) from noor_community.moderation_decisions)<>2 then raise exception 'Wrong audit count'; end if;
  if (select status from noor_community.posts where id='00000000-0000-4000-8000-000000000011')<>'approved' then raise exception 'Approval not recorded'; end if;
  if (select status from noor_community.posts where id='00000000-0000-4000-8000-000000000012')<>'rejected' then raise exception 'Rejection not recorded'; end if;
  if has_table_privilege('noor_community_screen_owner','noor_community.posts','UPDATE') then raise exception 'Worker owner overprivileged'; end if;
end $test$;
rollback;
\echo 'Community A5 review checks passed'
