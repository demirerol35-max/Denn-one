-- A7: closed pilot feed, explicit reactions and pending comments.
-- Isolated test proposal; do not expose or deploy this API schema yet.
begin;
create role noor_community_feed_owner nologin noinherit nobypassrls;
grant usage on schema noor_community,noor_community_api,auth to noor_community_feed_owner;
grant execute on function auth.uid() to noor_community_feed_owner;
grant execute on function noor_community_api.require_member(boolean),noor_community_api.clean_text(text,integer) to noor_community_feed_owner;
grant select on noor_community.members,noor_community.profiles,noor_community.posts,noor_community.blocks,noor_community.comments,noor_community.likes to noor_community_feed_owner;
grant insert on noor_community.comments to noor_community_feed_owner;
grant insert,delete on noor_community.likes to noor_community_feed_owner;
create policy feed_members_read on noor_community.members for select to noor_community_feed_owner using (true);
create policy feed_profiles_read on noor_community.profiles for select to noor_community_feed_owner using (true);
create policy feed_posts_read on noor_community.posts for select to noor_community_feed_owner using (status='approved');
create policy feed_blocks_read on noor_community.blocks for select to noor_community_feed_owner using (true);
create policy feed_comments_read on noor_community.comments for select to noor_community_feed_owner using (true);
create policy feed_comments_insert on noor_community.comments for insert to noor_community_feed_owner with check (status='pending' and revision=1);
create policy feed_likes_read on noor_community.likes for select to noor_community_feed_owner using (true);
create policy feed_likes_insert on noor_community.likes for insert to noor_community_feed_owner with check (true);
create policy feed_likes_delete on noor_community.likes for delete to noor_community_feed_owner using (true);

-- Internal visibility predicate; neither this helper nor raw tables are public.
create function noor_community_api.visible_member(viewer uuid, subject uuid)
returns boolean language sql stable security definer set search_path=pg_catalog as $feed$
  select exists(select 1 from noor_community.members m where m.user_id=subject and m.eligible and not m.suspended)
    and not exists(select 1 from noor_community.blocks b where
      (b.blocker_id=viewer and b.blocked_id=subject) or (b.blocker_id=subject and b.blocked_id=viewer))
$feed$;
alter function noor_community_api.visible_member(uuid,uuid) owner to noor_community_feed_owner;
revoke all on function noor_community_api.visible_member(uuid,uuid) from public,anon,authenticated;

create function noor_community_api.list_feed(page_size integer default 20, before_time timestamptz default null, before_id uuid default null)
returns table(post_id uuid,category text,body text,pseudonym text,created_at timestamptz,like_count bigint,comment_count bigint,liked boolean)
language plpgsql security definer set search_path=pg_catalog as $feed$
declare uid uuid := noor_community_api.require_member(true);
begin
  if page_size is null or page_size not between 1 and 50 or ((before_time is null)<>(before_id is null)) then
    raise exception 'invalid feed cursor' using errcode='22023';
  end if;
  return query select p.id,p.category,p.body,f.pseudonym,p.created_at,
    (select count(*) from noor_community.likes l where l.post_id=p.id and noor_community_api.visible_member(uid,l.user_id) and noor_community_api.visible_member(p.author_id,l.user_id)),
    (select count(*) from noor_community.comments c where c.post_id=p.id and c.status='approved' and noor_community_api.visible_member(uid,c.author_id) and noor_community_api.visible_member(p.author_id,c.author_id)),
    exists(select 1 from noor_community.likes l where l.post_id=p.id and l.user_id=uid)
    from noor_community.posts p join noor_community.profiles f on f.user_id=p.author_id
    where p.status='approved' and noor_community_api.visible_member(uid,p.author_id)
      and (before_time is null or (p.created_at,p.id)<(before_time,before_id))
    order by p.created_at desc,p.id desc limit page_size;
end $feed$;

create function noor_community_api.list_comments(target uuid,page_size integer default 30, before_time timestamptz default null,before_id uuid default null)
returns table(comment_id uuid,body text,pseudonym text,created_at timestamptz)
language plpgsql security definer set search_path=pg_catalog as $feed$
declare uid uuid := noor_community_api.require_member(true);
begin
  if page_size is null or page_size not between 1 and 100 or ((before_time is null)<>(before_id is null)) then
    raise exception 'invalid comment cursor' using errcode='22023';
  end if;
  return query select c.id,c.body,f.pseudonym,c.created_at
    from noor_community.comments c join noor_community.posts p on p.id=c.post_id
    join noor_community.profiles f on f.user_id=c.author_id
    where p.id=target and p.status='approved' and c.status='approved'
      and noor_community_api.visible_member(uid,p.author_id)
      and noor_community_api.visible_member(uid,c.author_id)
      and noor_community_api.visible_member(p.author_id,c.author_id)
      and (before_time is null or (c.created_at,c.id)<(before_time,before_id))
    order by c.created_at desc,c.id desc limit page_size;
end $feed$;

-- Desired state, not toggle: repeated requests do not create duplicate likes.
create function noor_community_api.set_like(target uuid,desired boolean)
returns boolean language plpgsql security definer set search_path=pg_catalog as $feed$
declare uid uuid := noor_community_api.require_member(true);
begin
  if target is null or desired is null then raise exception 'invalid reaction' using errcode='22023'; end if;
  if not desired then
    delete from noor_community.likes where post_id=target and user_id=uid;
    return false;
  end if;
  if not exists(select 1 from noor_community.posts p where p.id=target and p.status='approved' and noor_community_api.visible_member(uid,p.author_id)) then
    raise exception 'post not available' using errcode='42501';
  end if;
  insert into noor_community.likes(post_id,user_id) values(target,uid) on conflict do nothing;
  return true;
end $feed$;

create function noor_community_api.create_comment(target uuid,body text)
returns uuid language plpgsql security definer set search_path=pg_catalog as $feed$
declare uid uuid := noor_community_api.require_member(true); cleaned text := noor_community_api.clean_text(body,500); new_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended('noor-community-comment:'||uid::text,0));
  perform noor_community_api.require_member(true);
  if not exists(select 1 from noor_community.profiles where user_id=uid)
    or not exists(select 1 from noor_community.posts p where p.id=target and p.status='approved' and noor_community_api.visible_member(uid,p.author_id)) then
    raise exception 'post not available' using errcode='42501';
  end if;
  if (select count(*) from noor_community.comments c where c.author_id=uid and c.created_at>=now()-interval '1 hour')>=20 then
    raise exception 'comment rate limit' using errcode='54000';
  end if;
  insert into noor_community.comments(post_id,author_id,body) values(target,uid,cleaned) returning id into new_id;
  return new_id;
end $feed$;

alter function noor_community_api.list_feed(integer,timestamptz,uuid) owner to noor_community_feed_owner;
alter function noor_community_api.list_comments(uuid,integer,timestamptz,uuid) owner to noor_community_feed_owner;
alter function noor_community_api.set_like(uuid,boolean) owner to noor_community_feed_owner;
alter function noor_community_api.create_comment(uuid,text) owner to noor_community_feed_owner;
revoke all on function noor_community_api.list_feed(integer,timestamptz,uuid),noor_community_api.list_comments(uuid,integer,timestamptz,uuid),noor_community_api.set_like(uuid,boolean),noor_community_api.create_comment(uuid,text) from public,anon,authenticated;
grant execute on function noor_community_api.list_feed(integer,timestamptz,uuid),noor_community_api.list_comments(uuid,integer,timestamptz,uuid),noor_community_api.set_like(uuid,boolean),noor_community_api.create_comment(uuid,text) to authenticated;
commit;
