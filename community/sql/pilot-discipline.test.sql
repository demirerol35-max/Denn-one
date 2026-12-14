\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003'),('00000000-0000-4000-8000-000000000004');
insert into noor_community.members(user_id,eligible,moderator) select id,true,id in ('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000004') from auth.users;
insert into noor_community.founders(user_id) values ('00000000-0000-4000-8000-000000000004');
insert into noor_community.profiles(user_id,pseudonym) select user_id,'Test member' from noor_community.members;
insert into noor_community.posts(id,author_id,category,body,status) values
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','question','Reported','approved'),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000004','question','Founder','approved');
insert into noor_community.reports(id,reporter_id,post_id,reason,status) values
 ('00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000011','spam','reviewing'),
 ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000011','unsafe','open'),
 ('00000000-0000-4000-8000-000000000033','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000012','spam','reviewing');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $test$ begin
  begin
    perform noor_community_api.issue_warning('00000000-0000-4000-8000-000000000031','Not authorized');
    raise exception 'Ordinary member can issue warning';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $test$ begin
  begin
    perform noor_community_api.issue_warning('00000000-0000-4000-8000-000000000032','Not reviewed');
    raise exception 'Open report used for warning';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.issue_warning('00000000-0000-4000-8000-000000000033','Founder');
    raise exception 'Protected account targeted';
  exception when insufficient_privilege then null; end;
  perform noor_community_api.issue_warning('00000000-0000-4000-8000-000000000031','Respect community rules');
  begin
    perform noor_community_api.issue_warning('00000000-0000-4000-8000-000000000031','Duplicate');
    raise exception 'Duplicate warning accepted';
  exception when unique_violation then null; end;
  begin
    perform noor_community_api.propose_sanction('00000000-0000-4000-8000-000000000031','temporary',721,'Too long');
    raise exception 'Invalid duration accepted';
  exception when invalid_parameter_value then null; end;
  perform noor_community_api.propose_sanction('00000000-0000-4000-8000-000000000031','temporary',24,'Repeated abuse');
  if (select count(*) from noor_community_api.my_warnings())<>0 then raise exception 'Other member warning exposed'; end if;
  begin
    perform noor_community_api.pending_sanctions();
    raise exception 'Moderator can list founder queue';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $test$ begin
  if (select count(*) from noor_community_api.my_warnings())<>1 then raise exception 'Own warning missing'; end if;
  begin
    perform count(*) from noor_community.warnings;
    raise exception 'Direct warning table exposed';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
select set_config('request.jwt.claims','{"aal":"aal1"}',true);
do $test$ begin
  begin
    perform noor_community_api.pending_sanctions();
    raise exception 'Founder MFA bypass';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
do $test$ begin
  if (select count(*) from noor_community_api.pending_sanctions())<>1 then raise exception 'Founder queue missing'; end if;
  if (select duration_hours from noor_community_api.pending_sanctions())<>24 then raise exception 'Wrong proposal duration'; end if;
end $test$;
reset role;
do $test$ begin
  if exists(select from noor_community.members where suspended) then raise exception 'Proposal automatically suspended member'; end if;
  if (select count(*) from noor_community.warnings)<>1 or (select count(*) from noor_community.sanction_proposals)<>1 then raise exception 'Wrong discipline record count'; end if;
  if has_table_privilege('noor_community_discipline_owner','noor_community.members','UPDATE') then raise exception 'Discipline owner can sanction'; end if;
end $test$;
rollback;
\echo 'Community A11a discipline checks passed'
