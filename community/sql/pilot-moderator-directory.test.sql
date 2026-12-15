\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003'),('00000000-0000-4000-8000-000000000004'),('00000000-0000-4000-8000-000000000005');
insert into noor_community.members(user_id,eligible,moderator,moderator_scopes) values
 ('00000000-0000-4000-8000-000000000001',true,true,array[]::text[]),
 ('00000000-0000-4000-8000-000000000002',true,true,array['posts']),
 ('00000000-0000-4000-8000-000000000003',true,false,array[]::text[]),
 ('00000000-0000-4000-8000-000000000004',false,false,array[]::text[]),
 ('00000000-0000-4000-8000-000000000005',true,true,array[]::text[]);
insert into noor_community.founders(user_id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000005');
insert into noor_community.profiles(user_id,pseudonym) values
 ('00000000-0000-4000-8000-000000000001','Noor'),
 ('00000000-0000-4000-8000-000000000002','Moderator'),
 ('00000000-0000-4000-8000-000000000003','Noor'),
 ('00000000-0000-4000-8000-000000000004','Noor'),
 ('00000000-0000-4000-8000-000000000005','Noor');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
do $test$ begin
 begin perform noor_community_api.moderator_directory();raise exception 'Moderator can read directory';exception when insufficient_privilege then null;end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"aal":"aal1"}',true);
do $test$ begin
 begin perform noor_community_api.moderator_directory();raise exception 'Founder MFA bypass';exception when insufficient_privilege then null;end;
end $test$;
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
do $test$ begin
 if (select count(*) from noor_community_api.moderator_directory())<>1 then raise exception 'Wrong moderator directory';end if;
 if not exists(select from noor_community_api.moderator_directory() where pseudonym='Moderator' and moderator and scopes=array['posts']) then raise exception 'Missing moderator scopes';end if;
 if (select count(*) from noor_community_api.moderator_directory('Noor'))<>1 then raise exception 'Founder or ineligible member leaked';end if;
 if not exists(select from noor_community_api.moderator_directory('Noor') where member_id='00000000-0000-4000-8000-000000000003' and not moderator and eligible_for_role) then raise exception 'Eligible candidate missing';end if;
 if exists(select from noor_community_api.moderator_directory('No')) then raise exception 'Partial directory search';end if;
 if exists(select from noor_community_api.moderator_directory('Noor',30,'00000000-0000-4000-8000-000000000003')) then raise exception 'Cursor did not advance';end if;
 if not noor_community_api.set_moderator('00000000-0000-4000-8000-000000000003',true,'Test appointment') then raise exception 'Appointment failed';end if;
 if not noor_community_api.set_moderator_scopes('00000000-0000-4000-8000-000000000003',array['reports','discipline'],'Test scopes') then raise exception 'Scope assignment failed';end if;
 if not exists(select from noor_community_api.moderator_directory('Noor') where moderator and scopes=array['discipline','reports']) then raise exception 'Directory stale';end if;
 if not noor_community_api.set_moderator('00000000-0000-4000-8000-000000000003',false,'Test revocation') then raise exception 'Revocation failed';end if;
 if not exists(select from noor_community_api.moderator_directory('Noor') where not moderator and cardinality(scopes)=0) then raise exception 'Revocation not reflected';end if;
end $test$;
reset role;
do $test$ begin
 if has_function_privilege('anon','noor_community_api.moderator_directory(text,integer,uuid)','EXECUTE') or has_table_privilege('authenticated','noor_community.members','SELECT') or has_table_privilege('noor_community_directory_owner','noor_community.members','UPDATE') then raise exception 'Excessive privileges';end if;
end $test$;
rollback;
