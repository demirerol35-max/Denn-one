-- A20b: own content statuses only; isolated candidate, not a production migration.
begin;
create role noor_community_own_content_owner nologin noinherit nobypassrls;
grant usage on schema noor_community,noor_community_api,auth to noor_community_own_content_owner;
grant execute on function auth.uid(),noor_community_api.require_member(boolean) to noor_community_own_content_owner;
grant select(id,author_id,category,body,status,revision,created_at,updated_at) on noor_community.posts to noor_community_own_content_owner;
grant select(id,author_id,body,status,revision,created_at,updated_at) on noor_community.comments to noor_community_own_content_owner;
create policy own_content_posts_read on noor_community.posts for select to noor_community_own_content_owner using (author_id=auth.uid());
create policy own_content_comments_read on noor_community.comments for select to noor_community_own_content_owner using (author_id=auth.uid());

create function noor_community_api.my_content(kind text,page_size integer default 20,before_time timestamptz default null,before_id uuid default null)
returns table(content_id uuid,category text,body text,status text,revision integer,created_at timestamptz,updated_at timestamptz)
language plpgsql security definer set search_path=pg_catalog as $own$
declare uid uuid := noor_community_api.require_member(true);
begin
 if kind is null or kind not in ('post','comment') or page_size is null or page_size not between 1 and 50
    or ((before_time is null)<>(before_id is null)) then
   raise exception 'invalid own-content cursor' using errcode='22023';
 end if;
 if kind='post' then
   return query select p.id,p.category,p.body,p.status,p.revision,p.created_at,p.updated_at
    from noor_community.posts p where p.author_id=uid
    and (before_time is null or (p.created_at,p.id)<(before_time,before_id))
    order by p.created_at desc,p.id desc limit page_size;
 else
   return query select c.id,null::text,c.body,c.status,c.revision,c.created_at,c.updated_at
    from noor_community.comments c where c.author_id=uid
    and (before_time is null or (c.created_at,c.id)<(before_time,before_id))
    order by c.created_at desc,c.id desc limit page_size;
 end if;
end $own$;
alter function noor_community_api.my_content(text,integer,timestamptz,uuid) owner to noor_community_own_content_owner;
revoke all on function noor_community_api.my_content(text,integer,timestamptz,uuid) from public,anon,authenticated;
grant execute on function noor_community_api.my_content(text,integer,timestamptz,uuid) to authenticated;
commit;
