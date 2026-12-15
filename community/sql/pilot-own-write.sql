-- A21: revision-bound author edits and withdrawal. Isolated candidate only.
begin;
create role noor_community_own_write_owner nologin noinherit nobypassrls;
grant usage on schema noor_community,noor_community_api,auth to noor_community_own_write_owner;
grant execute on function auth.uid(),noor_community_api.require_member(boolean),noor_community_api.clean_text(text,integer) to noor_community_own_write_owner;
-- Required by the existing video URL CHECK constraint on post updates.
grant execute on function noor_community_api.canonical_video_url(text) to noor_community_own_write_owner;
grant select(id,author_id,status,revision,created_at) on noor_community.posts,noor_community.comments to noor_community_own_write_owner;
grant update(body,category,status,revision,updated_at,video_reviewed_revision) on noor_community.posts to noor_community_own_write_owner;
grant update(body,status,revision,updated_at) on noor_community.comments to noor_community_own_write_owner;
create policy own_write_posts_read on noor_community.posts for select to noor_community_own_write_owner using (author_id=auth.uid());
create policy own_write_comments_read on noor_community.comments for select to noor_community_own_write_owner using (author_id=auth.uid());
create policy own_write_posts_update on noor_community.posts for update to noor_community_own_write_owner using (author_id=auth.uid() and status<>'removed') with check (author_id=auth.uid() and status in ('pending','removed'));
create policy own_write_comments_update on noor_community.comments for update to noor_community_own_write_owner using (author_id=auth.uid() and status<>'removed') with check (author_id=auth.uid() and status in ('pending','removed'));

create function noor_community_api.edit_my_content(kind text,target uuid,expected_revision integer,new_body text,new_category text default null)
returns integer language plpgsql security definer set search_path=pg_catalog as $edit$
declare uid uuid := noor_community_api.require_member(true); cleaned text; changed integer;
begin
 if kind is null or kind not in ('post','comment') or target is null or expected_revision is null or expected_revision not between 1 and 2147483646
 or (kind='post' and (new_category is null or new_category not in ('reminder','question','mutual-aid','dua-request')))
 or (kind='comment' and new_category is not null) then raise exception 'invalid edit' using errcode='22023'; end if;
 cleaned := noor_community_api.clean_text(new_body,case when kind='post' then 1500 else 500 end);
 if kind='post' then
  update noor_community.posts p set body=cleaned,category=new_category,status='pending',revision=p.revision+1,video_reviewed_revision=null,updated_at=greatest(now(),p.created_at)
  where p.id=target and p.author_id=uid and p.revision=expected_revision and p.status<>'removed' returning p.revision into changed;
 else
  update noor_community.comments c set body=cleaned,status='pending',revision=c.revision+1,updated_at=greatest(now(),c.created_at)
  where c.id=target and c.author_id=uid and c.revision=expected_revision and c.status<>'removed' returning c.revision into changed;
 end if;
 if changed is null then raise exception 'content unavailable or stale revision' using errcode='42501'; end if;
 return changed;
end $edit$;

-- Withdrawal is not physical deletion or a privacy erasure request. Keep
-- audit records and references until an approved retention policy exists.
create function noor_community_api.withdraw_my_content(kind text,target uuid,expected_revision integer)
returns integer language plpgsql security definer set search_path=pg_catalog as $withdraw$
declare uid uuid := noor_community_api.require_member(true); changed integer;
begin
 if kind is null or kind not in ('post','comment') or target is null or expected_revision is null or expected_revision not between 1 and 2147483646 then raise exception 'invalid withdrawal' using errcode='22023'; end if;
 if kind='post' then
  update noor_community.posts p set status='removed',revision=p.revision+1,video_reviewed_revision=null,updated_at=greatest(now(),p.created_at)
  where p.id=target and p.author_id=uid and p.revision=expected_revision and p.status<>'removed' returning p.revision into changed;
 else
  update noor_community.comments c set status='removed',revision=c.revision+1,updated_at=greatest(now(),c.created_at)
  where c.id=target and c.author_id=uid and c.revision=expected_revision and c.status<>'removed' returning c.revision into changed;
 end if;
 if changed is null then raise exception 'content unavailable or stale revision' using errcode='42501'; end if;
 return changed;
end $withdraw$;
alter function noor_community_api.edit_my_content(text,uuid,integer,text,text) owner to noor_community_own_write_owner;
alter function noor_community_api.withdraw_my_content(text,uuid,integer) owner to noor_community_own_write_owner;
revoke all on function noor_community_api.edit_my_content(text,uuid,integer,text,text),noor_community_api.withdraw_my_content(text,uuid,integer) from public,anon,authenticated;
grant execute on function noor_community_api.edit_my_content(text,uuid,integer,text,text),noor_community_api.withdraw_my_content(text,uuid,integer) to authenticated;
commit;
