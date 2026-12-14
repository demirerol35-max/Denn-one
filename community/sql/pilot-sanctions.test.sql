\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003'),('00000000-0000-4000-8000-000000000004'),('00000000-0000-4000-8000-000000000005');
insert into noor_community.members(user_id,eligible,moderator) select id,true,id in ('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000004') from auth.users;
insert into noor_community.founders(user_id) values ('00000000-0000-4000-8000-000000000004');
insert into noor_community.profiles(user_id,pseudonym) select user_id,'Test member' from noor_community.members;
insert into noor_community.rules_acceptances(user_id,rules_version) select user_id,'pilot-1' from noor_community.members;
insert into noor_community.posts(id,author_id,category,body,status) values
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','question','Temporary','approved'),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000005','question','Permanent','approved');
insert into noor_community.sanction_proposals(id,member_id,moderator_id,kind,duration_hours,reason) values
 ('00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','temporary',24,'Test'),
 ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000002','permanent',null,'Test'),
 ('00000000-0000-4000-8000-000000000033','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000004','temporary',24,'Self review'),
 ('00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000002','temporary',24,'Reject');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
do $test$ begin
  begin
    perform noor_community_api.decide_sanction('00000000-0000-4000-8000-000000000031','approved','Unauthorized');
    raise exception 'Ordinary moderator can sanction';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
select set_config('request.jwt.claims','{"aal":"aal1"}',true);
do $test$ begin
  begin
    perform noor_community_api.decide_sanction('00000000-0000-4000-8000-000000000031','approved','MFA bypass');
    raise exception 'Founder MFA bypass';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
do $test$ begin
  begin
    perform noor_community_api.decide_sanction('00000000-0000-4000-8000-000000000033','approved','Self');
    raise exception 'Self decision allowed';
  exception when insufficient_privilege then null; end;
  if not noor_community_api.decide_sanction('00000000-0000-4000-8000-000000000031','approved','Temporary restriction') then raise exception 'Temporary failed'; end if;
  if not noor_community_api.decide_sanction('00000000-0000-4000-8000-000000000032','approved','Permanent restriction') then raise exception 'Permanent failed'; end if;
  if not noor_community_api.decide_sanction('00000000-0000-4000-8000-000000000034','rejected','Insufficient evidence') then raise exception 'Rejection failed'; end if;
  if noor_community_api.decide_sanction('00000000-0000-4000-8000-000000000031','approved','Duplicate') then raise exception 'Duplicate decision'; end if;
  begin
    perform noor_community_api.set_moderator('00000000-0000-4000-8000-000000000001',true,'Restricted');
    raise exception 'Restricted member promoted';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $test$ begin
  if (noor_community_api.my_sanction_status()->>'restricted')::boolean is not true then raise exception 'Restriction not visible'; end if;
  if (select count(*) from noor_community_api.my_sanction_decisions())<>1 then raise exception 'Private decision missing'; end if;
  if (noor_community_api.capabilities()->>'canWrite')::boolean then raise exception 'Restricted member capability'; end if;
  begin
    perform noor_community_api.list_feed();
    raise exception 'Restricted feed access';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.create_post('question','Blocked');
    raise exception 'Restricted posting';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $test$ begin
  if (select count(*) from noor_community_api.list_feed())<>0 then raise exception 'Restricted authors visible'; end if;
  if (select count(*) from noor_community_api.my_sanction_decisions())<>0 then raise exception 'Foreign or rejected decision visible'; end if;
end $test$;
reset role;
update noor_community.members set community_suspended_until=now()-interval '1 second' where user_id='00000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $test$ begin
  if (noor_community_api.my_sanction_status()->>'restricted')::boolean then raise exception 'Expiry failed'; end if;
  if not (noor_community_api.capabilities()->>'canWrite')::boolean then raise exception 'Expiry capability failed'; end if;
  if (select count(*) from noor_community_api.list_feed())<>1 then raise exception 'Expired author or banned author visibility wrong'; end if;
end $test$;
reset role;
do $test$ begin
  if (select count(*) from noor_community.sanction_decisions)<>3 then raise exception 'Decision audit count wrong'; end if;
  if exists(select from noor_community.members where suspended) then raise exception 'Manual suspension altered'; end if;
  if has_column_privilege('noor_community_sanction_owner','noor_community.members','moderator','UPDATE') then raise exception 'Sanction owner can appoint'; end if;
end $test$;
rollback;
\echo 'Community A11b sanction checks passed'
