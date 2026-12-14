-- Run only against the disposable database created by the community CI job.
\set ON_ERROR_STOP on
begin;

insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001'), ('00000000-0000-4000-8000-000000000002');
insert into noor_community.members(user_id) select id from auth.users;
insert into noor_community.posts(id,author_id,category,body) values
 ('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000001','question','Test only');

do $$
declare
  t record;
  role_name text;
begin
  if (select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='noor_community' and c.relkind='r') <> 9 then
    raise exception 'Unexpected community table count';
  end if;
  foreach role_name in array array['anon','authenticated'] loop
    if has_schema_privilege(role_name,'noor_community','USAGE') then raise exception 'Client schema access granted: %',role_name; end if;
    for t in select c.oid,c.relname,c.relrowsecurity,c.relforcerowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='noor_community' and c.relkind='r' loop
      if not t.relrowsecurity or not t.relforcerowsecurity then raise exception 'Missing forced RLS: %',t.relname; end if;
      if has_table_privilege(role_name,t.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') then raise exception 'Unexpected client table grant: % / %',role_name,t.relname; end if;
    end loop;
  end loop;
  if exists(select from pg_policies where schemaname='noor_community') then raise exception 'Unexpected policy in closed stage'; end if;
  if exists(select from noor_community.members where eligible or moderator or suspended) then raise exception 'Unexpected member defaults'; end if;
  if (select status from noor_community.posts limit 1) <> 'pending' then raise exception 'Post bypassed premoderation'; end if;
  begin
    insert into noor_community.posts(author_id,category,body) values ('00000000-0000-4000-8000-000000000001','invalid','Test');
    raise exception 'Unknown category accepted';
  exception when check_violation then null; end;
  begin
    insert into noor_community.posts(author_id,category,body) values ('00000000-0000-4000-8000-000000000001','question',repeat('x',1501));
    raise exception 'Oversized post accepted';
  exception when check_violation then null; end;
  begin
    insert into noor_community.comments(post_id,author_id,body) values ('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000002',repeat('x',501));
    raise exception 'Oversized comment accepted';
  exception when check_violation then null; end;
  insert into noor_community.likes(post_id,user_id) values ('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000002');
  begin
    insert into noor_community.likes(post_id,user_id) values ('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000002');
    raise exception 'Duplicate reaction accepted';
  exception when unique_violation then null; end;
  begin
    insert into noor_community.blocks(blocker_id,blocked_id) values ('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001');
    raise exception 'Self-block accepted';
  exception when check_violation then null; end;
  begin
    insert into noor_community.reports(reporter_id,reason) values ('00000000-0000-4000-8000-000000000002','spam');
    raise exception 'Targetless report accepted';
  exception when check_violation then null; end;
  begin
    insert into noor_community.reports(reporter_id,reason,post_id,member_id) values ('00000000-0000-4000-8000-000000000002','spam','00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000001');
    raise exception 'Multiple report targets accepted';
  exception when check_violation then null; end;
  delete from auth.users where id='00000000-0000-4000-8000-000000000001';
  if exists(select from noor_community.posts) or exists(select from noor_community.likes) then raise exception 'Dependent content not removed'; end if;
end $$;

-- Actual role check as well as catalogue assertions.
set local role authenticated;
do $$ begin
  begin
    perform count(*) from noor_community.posts;
    raise exception 'Authenticated read unexpectedly allowed';
  exception when insufficient_privilege then null; end;
  begin
    insert into noor_community.members(user_id,moderator) values ('00000000-0000-4000-8000-000000000002',true);
    raise exception 'Authenticated member write unexpectedly allowed';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
\echo 'Community A2 closed-schema checks passed'
