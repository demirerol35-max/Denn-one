\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003');
insert into noor_community.members(user_id,eligible) select id,true from auth.users;
insert into noor_community.profiles(user_id,pseudonym) select user_id,'Test member' from noor_community.members;
insert into noor_community.rules_acceptances(user_id,rules_version) select user_id,'pilot-1' from noor_community.members where user_id<>'00000000-0000-4000-8000-000000000003';
insert into noor_community.posts(id,author_id,category,body,status) values
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','question','Own pending','pending'),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000001','question','Own rejected','rejected'),
 ('00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000002','question','Other pending','pending');
insert into noor_community.comments(id,post_id,author_id,body,status) values
 ('00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','Own comment','pending'),
 ('00000000-0000-4000-8000-000000000022','00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000002','Other comment','pending');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $test$
declare first_row record;
begin
 if (select count(*) from noor_community_api.my_content('post'))<>2 then raise exception 'Wrong own post count'; end if;
 if exists(select from noor_community_api.my_content('post') where body='Other pending') then raise exception 'Other content leaked'; end if;
 if not exists(select from noor_community_api.my_content('post') where status='rejected') then raise exception 'Rejected status missing'; end if;
 if (select count(*) from noor_community_api.my_content('comment'))<>1 then raise exception 'Wrong own comment count'; end if;
 if exists(select from noor_community_api.my_content('comment') x where to_jsonb(x)?'author_id' or to_jsonb(x)?'post_id') then raise exception 'Identity or parent exposed'; end if;
 select * into first_row from noor_community_api.my_content('post',1);
 if (select count(*) from noor_community_api.my_content('post',1,first_row.created_at,first_row.content_id))<>1 then raise exception 'Cursor did not paginate'; end if;
 begin
   perform noor_community_api.my_content('post',51);
   raise exception 'Oversized page accepted';
 exception when invalid_parameter_value then null; end;
 begin
   perform noor_community_api.my_content('post',1,now(),null);
   raise exception 'Partial cursor accepted';
 exception when invalid_parameter_value then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $test$ begin
 if (select count(*) from noor_community_api.my_content('post'))<>1 or exists(select from noor_community_api.my_content('post') where body like 'Own%') then raise exception 'Cross-account post access'; end if;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $test$ begin
 begin
  perform noor_community_api.my_content('post');
  raise exception 'Rules bypass';
 exception when insufficient_privilege then null; end;
end $test$;
reset role;
do $test$ begin
 if has_function_privilege('anon','noor_community_api.my_content(text,integer,timestamptz,uuid)','EXECUTE') then raise exception 'Anonymous execution'; end if;
 if has_table_privilege('authenticated','noor_community.posts','SELECT') or has_table_privilege('noor_community_own_content_owner','noor_community.posts','UPDATE') then raise exception 'Unnecessary table privilege'; end if;
end $test$;
rollback;
\echo 'Community A20b own content privacy checks passed'
