\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003');
insert into noor_community.members(user_id,eligible,moderator,moderator_scopes) values
 ('00000000-0000-4000-8000-000000000001',true,false,array[]::text[]),
 ('00000000-0000-4000-8000-000000000002',true,true,array['posts','comments']),
 ('00000000-0000-4000-8000-000000000003',true,false,array[]::text[]);
insert into noor_community.profiles(user_id,pseudonym) select user_id,'Test member' from noor_community.members;
insert into noor_community.rules_acceptances(user_id,rules_version) select user_id,'pilot-1' from noor_community.members;
insert into noor_community.posts(id,author_id,category,body,status,video_url,video_reviewed_revision) values
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','question','Original','approved','https://www.youtube.com/watch?v=AbCdEfGhI_1',1),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000003','question','Other','approved',null,null);
insert into noor_community.comments(id,post_id,author_id,body,status) values
 ('00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000001','Original comment','approved');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $test$
begin
 if noor_community_api.edit_my_content('post','00000000-0000-4000-8000-000000000011',1,' Revised ','reminder')<>2 then raise exception 'Revision not incremented'; end if;
 if not exists(select from noor_community_api.my_content('post') where revision=2 and status='pending' and body='Revised') then raise exception 'Edit not pending'; end if;
 if noor_community_api.edit_my_content('comment','00000000-0000-4000-8000-000000000021',1,'New comment',null)<>2 then raise exception 'Comment revision failed'; end if;
 if exists(select from noor_community_api.list_comments('00000000-0000-4000-8000-000000000012')) then raise exception 'Edited comment visible before review'; end if;
 begin
  perform noor_community_api.edit_my_content('post','00000000-0000-4000-8000-000000000011',1,'Stale','question');raise exception 'Stale edit accepted';
 exception when insufficient_privilege then null;end;
 begin
  perform noor_community_api.withdraw_my_content('post','00000000-0000-4000-8000-000000000012',1);raise exception 'Other author withdrawal accepted';
 exception when insufficient_privilege then null;end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $test$ begin
 if noor_community_api.get_post_video_revision('00000000-0000-4000-8000-000000000011',1) is not null then raise exception 'Old video consent remains valid'; end if;
 begin
  perform noor_community_api.review_video_post('00000000-0000-4000-8000-000000000011',1,'https://www.youtube.com/watch?v=AbCdEfGhI_1','approved','Old approval',true);raise exception 'Old approval accepted';
 exception when insufficient_privilege then null;end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $test$ begin
 if noor_community_api.withdraw_my_content('post','00000000-0000-4000-8000-000000000011',2)<>3 then raise exception 'Withdrawal failed';end if;
 if not exists(select from noor_community_api.my_content('post') where revision=3 and status='removed') then raise exception 'Withdrawal status missing';end if;
 begin
  perform noor_community_api.edit_my_content('post','00000000-0000-4000-8000-000000000011',3,'Restore','question');raise exception 'Removed post restored';
 exception when insufficient_privilege then null;end;
end $test$;
reset role;
do $test$ begin
 if has_function_privilege('anon','noor_community_api.withdraw_my_content(text,uuid,integer)','EXECUTE') or has_table_privilege('noor_community_own_write_owner','noor_community.posts','DELETE') then raise exception 'Unexpected privileges';end if;
end $test$;
rollback;
