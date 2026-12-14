\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003');
insert into noor_community.members(user_id,eligible,suspended) values
 ('00000000-0000-4000-8000-000000000001',true,false),
 ('00000000-0000-4000-8000-000000000002',true,false),
 ('00000000-0000-4000-8000-000000000003',true,true);

set local role anon;
do $$ begin
  begin
    perform noor_community_api.capabilities();
    raise exception 'Anonymous API access allowed';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','',true);
do $$ begin
  if (noor_community_api.capabilities()->>'eligible')::boolean then raise exception 'Missing identity accepted'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $$ begin
  if (noor_community_api.capabilities()->>'eligible')::boolean then raise exception 'Suspension ignored'; end if;
  begin
    perform noor_community_api.accept_rules('pilot-1');
    raise exception 'Suspended account allowed';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$ begin
  if (noor_community_api.capabilities()->>'canWrite')::boolean then raise exception 'Rules bypass'; end if;
  begin
    perform noor_community_api.create_post('question','test');
    raise exception 'Post without rules';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.accept_rules('old');
    raise exception 'Outdated rules accepted';
  exception when invalid_parameter_value then null; end;
  perform noor_community_api.accept_rules('pilot-1');
  perform noor_community_api.accept_rules('pilot-1');
  if not (noor_community_api.capabilities()->>'canWrite')::boolean then raise exception 'Rules not recorded'; end if;
  begin
    perform noor_community_api.create_post('question','test');
    raise exception 'Post without pseudonym';
  exception when insufficient_privilege then null; end;
  perform noor_community_api.set_pseudonym('Member One');
  begin
    perform noor_community_api.set_pseudonym('<script>');
    raise exception 'Invalid pseudonym accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform noor_community_api.create_post('question','https://example.test');
    raise exception 'URL accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform noor_community_api.create_post('invalid','test');
    raise exception 'Invalid category accepted';
  exception when invalid_parameter_value then null; end;
  for i in 1..5 loop
    perform noor_community_api.create_post('question','Test '||i);
  end loop;
  begin
    perform noor_community_api.create_post('question','Sixth');
    raise exception 'Rate limit bypassed';
  exception when program_limit_exceeded then null; end;
  begin
    update noor_community.members set moderator=true;
    raise exception 'Role escalation permitted';
  exception when insufficient_privilege then null; end;
  begin
    perform noor_community_api.require_member(false);
    raise exception 'Internal helper exposed';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $$ begin
  if (noor_community_api.capabilities()->>'canWrite')::boolean then raise exception 'Consent leaked across accounts'; end if;
  perform noor_community_api.accept_rules('pilot-1');
  perform noor_community_api.set_pseudonym('Member Two');
  perform noor_community_api.create_post('dua-request','دعاء');
  begin
    perform count(*) from noor_community.posts;
    raise exception 'Cross-account direct read permitted';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
  if (select count(*) from noor_community.posts where author_id='00000000-0000-4000-8000-000000000001')<>5 then raise exception 'Wrong owner attribution'; end if;
  if (select count(*) from noor_community.posts where author_id='00000000-0000-4000-8000-000000000002')<>1 then raise exception 'Wrong owner attribution'; end if;
  if exists(select from noor_community.posts where status<>'pending') then raise exception 'Premoderation bypassed'; end if;
  if (select count(*) from noor_community.rules_acceptances)<>2 then raise exception 'Duplicate acceptance'; end if;
  if has_table_privilege('noor_community_rpc_owner','noor_community.members','UPDATE') or has_table_privilege('noor_community_rpc_owner','noor_community.posts','UPDATE') then raise exception 'Overprivileged RPC owner'; end if;
end $$;
rollback;
\echo 'Community A3 RPC checks passed'
