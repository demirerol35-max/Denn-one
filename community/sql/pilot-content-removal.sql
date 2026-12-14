-- A13: human removal of published content; isolated pilot only.
begin;
create role noor_community_removal_owner nologin noinherit nobypassrls;
grant usage on schema noor_community,noor_community_api,auth to noor_community_removal_owner;
grant execute on function auth.uid(),noor_community_api.require_scope(text) to noor_community_removal_owner;
grant select on noor_community.posts,noor_community.comments,noor_community.moderation_decisions to noor_community_removal_owner;
grant update(status,updated_at) on noor_community.posts,noor_community.comments to noor_community_removal_owner;
grant insert on noor_community.moderation_decisions to noor_community_removal_owner;
create policy removal_posts_read on noor_community.posts for select to noor_community_removal_owner using (true);
create policy removal_comments_read on noor_community.comments for select to noor_community_removal_owner using (true);
create policy removal_posts_update on noor_community.posts for update to noor_community_removal_owner using (status='approved') with check (status='removed');
create policy removal_comments_update on noor_community.comments for update to noor_community_removal_owner using (status='approved') with check (status='removed');
create policy removal_decisions_read on noor_community.moderation_decisions for select to noor_community_removal_owner using (true);
create policy removal_decisions_insert on noor_community.moderation_decisions for insert to noor_community_removal_owner with check (outcome='removed');

-- The server verifies scope, current revision and author independently of the client.
-- Removing a post hides its thread via the existing feed visibility checks.
-- It neither deletes evidence nor sanctions an account.
create function noor_community_api.remove_published_content(kind text,target uuid,expected_revision integer,reason text)
returns boolean language plpgsql security definer set search_path=pg_catalog as $remove$
declare uid uuid; cleaned text := btrim(reason); changed uuid;
begin
  if kind is null or kind not in ('post','comment') or target is null or expected_revision is null or expected_revision<1
    or cleaned is null or char_length(cleaned) not between 1 and 1000 or octet_length(cleaned)>4000 then
    raise exception 'invalid removal decision' using errcode='22023';
  end if;
  uid := noor_community_api.require_scope(case when kind='post' then 'posts' else 'comments' end);
  if kind='post' then
    update noor_community.posts p set status='removed',updated_at=greatest(now(),p.created_at)
      where p.id=target and p.revision=expected_revision and p.status='approved' and p.author_id<>uid
      returning p.id into changed;
  else
    update noor_community.comments c set status='removed',updated_at=greatest(now(),c.created_at)
      where c.id=target and c.revision=expected_revision and c.status='approved' and c.author_id<>uid
      and exists(select 1 from noor_community.posts p where p.id=c.post_id and p.author_id<>uid)
      returning c.id into changed;
  end if;
  if changed is null then raise exception 'content not removable' using errcode='42501'; end if;
  insert into noor_community.moderation_decisions(moderator_id,post_id,comment_id,target_revision,outcome,reason)
    values(uid,case when kind='post' then changed else null end,case when kind='comment' then changed else null end,
      expected_revision,'removed',cleaned);
  return true;
end $remove$;

-- Affected members can read their own removal decisions even when restricted.
-- No moderator identity, reporter details or other members' content is returned.
create function noor_community_api.my_content_removals(page_size integer default 30)
returns table(target_type text,target_id uuid,revision integer,reason text,created_at timestamptz)
language plpgsql security definer set search_path=pg_catalog as $remove$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'authentication required' using errcode='42501'; end if;
  if page_size is null or page_size not between 1 and 100 then raise exception 'invalid page size' using errcode='22023'; end if;
  return query select case when d.post_id is not null then 'post' else 'comment' end,
    coalesce(d.post_id,d.comment_id),d.target_revision,d.reason,d.created_at
    from noor_community.moderation_decisions d
    left join noor_community.posts p on p.id=d.post_id
    left join noor_community.comments c on c.id=d.comment_id
    where d.outcome='removed' and coalesce(p.author_id,c.author_id)=uid
    order by d.created_at desc,d.id desc limit page_size;
end $remove$;

alter function noor_community_api.remove_published_content(text,uuid,integer,text) owner to noor_community_removal_owner;
alter function noor_community_api.my_content_removals(integer) owner to noor_community_removal_owner;
revoke all on function noor_community_api.remove_published_content(text,uuid,integer,text),noor_community_api.my_content_removals(integer) from public,anon,authenticated;
grant execute on function noor_community_api.remove_published_content(text,uuid,integer,text),noor_community_api.my_content_removals(integer) to authenticated;
commit;
