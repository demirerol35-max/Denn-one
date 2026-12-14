\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003'),('00000000-0000-4000-8000-000000000004');
insert into noor_community.members(user_id,eligible,moderator) select id,true,id<>'00000000-0000-4000-8000-000000000004' from auth.users;
insert into noor_community.founders(user_id) values ('00000000-0000-4000-8000-000000000001');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
do $test$ begin
  if cardinality(noor_community_api.my_moderator_scopes())<>0 then raise exception 'New moderator has implicit scopes'; end if;
  begin
    perform noor_community_api.pending_posts();
    raise exception 'Unassigned moderator can review';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.set_moderator_scopes('00000000-0000-4000-8000-000000000002',array['posts'],'Self');
    raise exception 'Moderator can assign own scopes';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"aal":"aal1"}',true);
do $test$ begin
  begin
    perform noor_community_api.set_moderator_scopes('00000000-0000-4000-8000-000000000002',array['posts'],'No MFA');
    raise exception 'MFA bypass';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claims','{"aal":"aal2"}',true);
do $test$ begin
  if cardinality(noor_community_api.my_moderator_scopes())<>4 then raise exception 'Founder missing scopes'; end if;
  perform noor_community_api.pending_posts();
  perform noor_community_api.pending_comments();
  perform noor_community_api.list_reports();
  if not noor_community_api.set_moderator_scopes('00000000-0000-4000-8000-000000000002',array['posts'],'Publications') then raise exception 'Assignment failed'; end if;
  if not noor_community_api.set_moderator_scopes('00000000-0000-4000-8000-000000000003',array['comments','reports','discipline'],'Community') then raise exception 'Assignment failed'; end if;
  if noor_community_api.set_moderator_scopes('00000000-0000-4000-8000-000000000003',array['reports','discipline','comments'],'Retry') then raise exception 'Duplicate audit'; end if;
  begin
    perform noor_community_api.set_moderator_scopes('00000000-0000-4000-8000-000000000002',array['discipline'],'Missing reports');
    raise exception 'Invalid scope combination';
  exception when invalid_parameter_value then null; end;
  begin
    perform noor_community_api.set_moderator_scopes('00000000-0000-4000-8000-000000000002',array['founder'],'Escalation');
    raise exception 'Invalid scope accepted';
  exception when invalid_parameter_value then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $test$ begin
  if noor_community_api.my_moderator_scopes()<>array['posts'] then raise exception 'Wrong post scope'; end if;
  perform noor_community_api.pending_posts();
  begin
    perform noor_community_api.pending_comments();
    raise exception 'Posts moderator can read comments queue';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.list_reports();
    raise exception 'Posts moderator can read reports';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.issue_warning(null,'Test');
    raise exception 'Posts moderator can warn';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $test$ begin
  perform noor_community_api.pending_comments();
  perform noor_community_api.list_reports();
  begin
    perform noor_community_api.pending_posts();
    raise exception 'Community moderator can read post queue';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.pending_sanctions();
    raise exception 'Discipline scope grants founder powers';
  exception when insufficient_privilege then null; end;
end $test$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
select noor_community_api.set_moderator_scopes('00000000-0000-4000-8000-000000000002',array['posts','comments'],'Cover absence');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
select count(*) from noor_community_api.pending_comments();
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
select noor_community_api.set_moderator('00000000-0000-4000-8000-000000000002',false,'Remove');
select noor_community_api.set_moderator('00000000-0000-4000-8000-000000000002',true,'Reappoint');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $test$ begin
  if cardinality(noor_community_api.my_moderator_scopes())<>0 then raise exception 'Old permissions restored'; end if;
  begin
    perform noor_community_api.pending_posts();
    raise exception 'Reappointed moderator retained old access';
  exception when insufficient_privilege then null; end;
end $test$;
reset role;
do $test$ begin
  if (select count(*) from noor_community.moderator_scope_audit)<>3 then raise exception 'Wrong scope audit count'; end if;
  if has_column_privilege('noor_community_review_owner','noor_community.members','moderator_scopes','UPDATE') then raise exception 'Review owner can assign scopes'; end if;
end $test$;
rollback;
\echo 'Community A12 scopes checks passed'
