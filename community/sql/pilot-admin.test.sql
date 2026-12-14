\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003'),('00000000-0000-4000-8000-000000000004'),('00000000-0000-4000-8000-000000000005');
insert into noor_community.members(user_id,eligible,moderator,suspended) values
 ('00000000-0000-4000-8000-000000000001',true,true,false),
 ('00000000-0000-4000-8000-000000000002',true,true,false),
 ('00000000-0000-4000-8000-000000000003',true,false,false),
 ('00000000-0000-4000-8000-000000000004',true,true,false),
 ('00000000-0000-4000-8000-000000000005',true,false,true);
insert into noor_community.founders(user_id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
do $test$ begin
  begin
    perform noor_community_api.set_moderator('00000000-0000-4000-8000-000000000003',true,'Test');
    raise exception 'Ordinary moderator can appoint';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"aal":"aal1"}',true);
do $test$ begin
  begin
    perform noor_community_api.set_moderator('00000000-0000-4000-8000-000000000003',true,'Test');
    raise exception 'MFA bypass';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
do $test$ begin
  if not noor_community_api.set_moderator('00000000-0000-4000-8000-000000000003',true,'Pilot recruitment') then raise exception 'Assignment failed'; end if;
  if noor_community_api.set_moderator('00000000-0000-4000-8000-000000000003',true,'Retry') then raise exception 'Duplicate assignment'; end if;
  begin
    perform noor_community_api.set_moderator('00000000-0000-4000-8000-000000000002',false,'Other founder');
    raise exception 'Founder protection bypass';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.set_moderator('00000000-0000-4000-8000-000000000005',true,'Suspended account');
    raise exception 'Suspension bypass';
  exception when insufficient_privilege then null; end;
  begin
    insert into noor_community.founders(user_id) values ('00000000-0000-4000-8000-000000000003');
    raise exception 'Client can appoint founder';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $test$ begin
  perform noor_community_api.pending_posts();
  begin
    perform noor_community_api.set_moderator('00000000-0000-4000-8000-000000000004',false,'Escalation');
    raise exception 'New moderator can manage roles';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $test$ begin
  if not noor_community_api.set_moderator('00000000-0000-4000-8000-000000000003',false,'Pilot removal') then raise exception 'Second founder cannot revoke'; end if;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $test$ begin
  begin
    perform noor_community_api.pending_posts();
    raise exception 'Revoked moderator can access review queue';
  exception when insufficient_privilege then null; end;
end $test$;
reset role;
do $test$ begin
  if (select count(*) from noor_community.founders)<>2 then raise exception 'Founder count changed'; end if;
  if (select count(*) from noor_community.moderator_role_audit)<>2 then raise exception 'Wrong audit count'; end if;
  if exists(select from noor_community.members where user_id='00000000-0000-4000-8000-000000000003' and moderator) then raise exception 'Role not revoked'; end if;
  if has_column_privilege('noor_community_admin_owner','noor_community.members','eligible','UPDATE') or has_column_privilege('noor_community_admin_owner','noor_community.members','suspended','UPDATE') then raise exception 'Owner can change unrelated privileges'; end if;
  if has_table_privilege('noor_community_admin_owner','noor_community.founders','INSERT,UPDATE,DELETE') then raise exception 'Owner can change founders'; end if;
end $test$;
rollback;
\echo 'Community A6 founder and MFA checks passed'
