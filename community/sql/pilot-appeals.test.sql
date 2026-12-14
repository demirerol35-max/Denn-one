\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003'),('00000000-0000-4000-8000-000000000004'),('00000000-0000-4000-8000-000000000005');
insert into noor_community.members(user_id,eligible,moderator) select id,true,id in ('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000004') from auth.users;
insert into noor_community.founders(user_id) values ('00000000-0000-4000-8000-000000000003'),('00000000-0000-4000-8000-000000000004');
insert into noor_community.rules_acceptances(user_id,rules_version) select user_id,'pilot-1' from noor_community.members;
insert into noor_community.sanction_proposals(id,member_id,moderator_id,kind,duration_hours,reason) values
 ('00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','temporary',24,'First'),
 ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','permanent',null,'Second'),
 ('00000000-0000-4000-8000-000000000033','00000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-000000000002','temporary',24,'Third');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
select noor_community_api.decide_sanction('00000000-0000-4000-8000-000000000031','approved','First decision');
select noor_community_api.decide_sanction('00000000-0000-4000-8000-000000000033','approved','Third decision');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
select set_config('noor.test.appeal_old',noor_community_api.submit_appeal('00000000-0000-4000-8000-000000000031','Please review')::text,true);
do $test$ begin
  if (select count(*) from noor_community_api.my_appeals())<>1 then raise exception 'Missing appeal'; end if;
  begin
    perform noor_community_api.submit_appeal('00000000-0000-4000-8000-000000000031','Duplicate');
    raise exception 'Duplicate accepted';
  exception when unique_violation then null; end;
  begin
    perform noor_community_api.submit_appeal('00000000-0000-4000-8000-000000000033','Other member');
    raise exception 'Foreign appeal accepted';
  exception when insufficient_privilege then null; end;
end $test$;
reset role;
update noor_community.members set community_suspended_until=now()-interval '1 second' where user_id='00000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
select noor_community_api.decide_sanction('00000000-0000-4000-8000-000000000032','approved','New decision');
do $test$ begin
  begin
    perform noor_community_api.review_appeal(current_setting('noor.test.appeal_old')::uuid,'overturned','Own decision');
    raise exception 'Original founder can review';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
select set_config('noor.test.appeal_new',noor_community_api.submit_appeal('00000000-0000-4000-8000-000000000032','Please reconsider')::text,true);
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',true);
select set_config('noor.test.appeal_third',noor_community_api.submit_appeal('00000000-0000-4000-8000-000000000033','Please reconsider')::text,true);
do $test$ begin
  if (select count(*) from noor_community_api.my_appeals())<>1 then raise exception 'Foreign appeals visible'; end if;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $test$ begin
  begin
    perform noor_community_api.pending_appeals();
    raise exception 'Moderator can access appeal queue';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
select set_config('request.jwt.claims','{"aal":"aal1"}',true);
do $test$ begin
  begin
    perform noor_community_api.review_appeal(current_setting('noor.test.appeal_new')::uuid,'overturned','No MFA');
    raise exception 'MFA bypass';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
do $test$ begin
  if (select count(*) from noor_community_api.pending_appeals() where can_review)<>3 then raise exception 'Independent queue failure'; end if;
  if not noor_community_api.review_appeal(current_setting('noor.test.appeal_old')::uuid,'overturned','Old decision overturned') then raise exception 'Old appeal failed'; end if;
  if not noor_community_api.review_appeal(current_setting('noor.test.appeal_third')::uuid,'upheld','Restriction justified') then raise exception 'Uphold failed'; end if;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $test$ begin
  if not (noor_community_api.my_sanction_status()->>'banned')::boolean then raise exception 'Old appeal cleared newer ban'; end if;
  if (select restriction_lifted from noor_community_api.my_appeals() where appeal_id=current_setting('noor.test.appeal_old')::uuid) then raise exception 'Incorrect lift record'; end if;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
do $test$ begin
  if not noor_community_api.review_appeal(current_setting('noor.test.appeal_new')::uuid,'overturned','New decision overturned') then raise exception 'New appeal failed'; end if;
  if noor_community_api.review_appeal(current_setting('noor.test.appeal_new')::uuid,'overturned','Duplicate') then raise exception 'Duplicate review accepted'; end if;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $test$ begin
  if (noor_community_api.my_sanction_status()->>'restricted')::boolean then raise exception 'Restriction not lifted'; end if;
  if not (noor_community_api.capabilities()->>'canWrite')::boolean then raise exception 'Access not restored'; end if;
  if not (select restriction_lifted from noor_community_api.my_appeals() where appeal_id=current_setting('noor.test.appeal_new')::uuid) then raise exception 'Lift not recorded'; end if;
end $test$;
reset role;
do $test$ begin
  if (select count(*) from noor_community.sanction_appeals where status<>'pending')<>3 then raise exception 'Audit incorrect'; end if;
  if not exists(select from noor_community.members where user_id='00000000-0000-4000-8000-000000000005' and community_suspended_until>now()) then raise exception 'Upheld restriction lost'; end if;
  if has_column_privilege('noor_community_appeal_owner','noor_community.members','suspended','UPDATE') then raise exception 'Appeal role can change manual suspension'; end if;
end $test$;
rollback;
\echo 'Community A11c appeal checks passed'
