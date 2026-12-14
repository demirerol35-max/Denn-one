\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003'),('00000000-0000-4000-8000-000000000004');
insert into noor_community.members(user_id,eligible,moderator) select id,true,id in ('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000004') from auth.users;
insert into noor_community.profiles(user_id,pseudonym) select user_id,'Test member' from noor_community.members;
insert into noor_community.posts(id,author_id,category,body,status) values
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','question','Reported post','approved'),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000002','question','Moderator post','approved');
insert into noor_community.comments(id,post_id,author_id,body,status) values
 ('00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000003','Reported comment','approved');
insert into noor_community.reports(id,reporter_id,post_id,comment_id,reason) values
 ('00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000011',null,'spam'),
 ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000000001',null,'00000000-0000-4000-8000-000000000021','unsafe'),
 ('00000000-0000-4000-8000-000000000033','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000012',null,'harassment'),
 ('00000000-0000-4000-8000-000000000034','00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000011',null,'privacy');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $test$ begin
  begin
    perform noor_community_api.list_reports();
    raise exception 'Ordinary member can list reports';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.review_report('00000000-0000-4000-8000-000000000031','open','closed','dismissed','Test');
    raise exception 'Ordinary member can close reports';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $test$
declare first_row record;
begin
  if (select count(*) from noor_community_api.list_reports())<>2 then raise exception 'Conflict-of-interest visibility failure'; end if;
  select * into first_row from noor_community_api.list_reports(1);
  if first_row.report_id<>'00000000-0000-4000-8000-000000000032' or first_row.content_body<>'Reported comment' then raise exception 'Priority or target context wrong'; end if;
  if (select count(*) from noor_community_api.list_reports(30,first_row.priority,first_row.created_at,first_row.report_id))<>1 then raise exception 'Cursor failure'; end if;
  begin
    perform noor_community_api.review_report('00000000-0000-4000-8000-000000000033','open','closed','dismissed','Own content');
    raise exception 'Own content report review allowed';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.review_report('00000000-0000-4000-8000-000000000034','open','closed','dismissed','Own report');
    raise exception 'Own report review allowed';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.review_report('00000000-0000-4000-8000-000000000031','open','closed',null,'Missing resolution');
    raise exception 'Invalid close allowed';
  exception when invalid_parameter_value then null; end;
  if not noor_community_api.review_report('00000000-0000-4000-8000-000000000032','open','reviewing',null,'Investigating') then raise exception 'Review start failed'; end if;
  if noor_community_api.review_report('00000000-0000-4000-8000-000000000032','open','reviewing',null,'Duplicate') then raise exception 'Duplicate start allowed'; end if;
  if not noor_community_api.review_report('00000000-0000-4000-8000-000000000032','reviewing','closed','resolved','Reviewed by human') then raise exception 'Closure failed'; end if;
  if noor_community_api.review_report('00000000-0000-4000-8000-000000000032','reviewing','closed','dismissed','Duplicate') then raise exception 'Duplicate close allowed'; end if;
  if (select count(*) from noor_community_api.list_reports())<>1 then raise exception 'Closed report still listed'; end if;
  begin
    perform count(*) from noor_community.report_review_audit;
    raise exception 'Direct audit access';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
do $test$ begin
  if (select count(*) from noor_community_api.list_reports())<>3 then raise exception 'Second moderator visibility wrong'; end if;
  if not noor_community_api.review_report('00000000-0000-4000-8000-000000000033','open','closed','dismissed','Independent review') then raise exception 'Independent review failed'; end if;
end $test$;
reset role;
do $test$ begin
  if (select count(*) from noor_community.report_review_audit)<>3 then raise exception 'Audit count incorrect'; end if;
  if exists(select from noor_community.posts where status<>'approved') or exists(select from noor_community.comments where status<>'approved') then raise exception 'Report closure changed content'; end if;
  if has_table_privilege('noor_community_report_review_owner','noor_community.members','UPDATE') or has_table_privilege('noor_community_report_review_owner','noor_community.posts','UPDATE') then raise exception 'Review role can sanction'; end if;
end $test$;
rollback;
\echo 'Community A10 report review checks passed'
