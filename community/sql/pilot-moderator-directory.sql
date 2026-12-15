-- A26: founder-only directory, candidate for a disposable database.
-- Never expose email, login provider data or a general member directory.
begin;
create role noor_community_directory_owner nologin noinherit nobypassrls;
grant usage on schema noor_community,noor_community_api to noor_community_directory_owner;
grant execute on function noor_community_api.require_founder() to noor_community_directory_owner;
grant select(user_id,eligible,suspended,moderator,moderator_scopes,community_banned,community_suspended_until) on noor_community.members to noor_community_directory_owner;
grant select(user_id,pseudonym) on noor_community.profiles to noor_community_directory_owner;
grant select(user_id) on noor_community.founders to noor_community_directory_owner;
create policy directory_members_read on noor_community.members for select to noor_community_directory_owner using (true);
create policy directory_profiles_read on noor_community.profiles for select to noor_community_directory_owner using (true);
create policy directory_founders_read on noor_community.founders for select to noor_community_directory_owner using (true);

create function noor_community_api.moderator_directory(exact_pseudonym text default null,page_size integer default 30,after_id uuid default null)
returns table(member_id uuid,pseudonym text,moderator boolean,scopes text[],eligible_for_role boolean)
language plpgsql security definer set search_path=pg_catalog as $directory$
declare uid uuid := noor_community_api.require_founder(); cleaned text;
begin
 if page_size is null or page_size not between 1 and 30 then raise exception 'invalid directory page' using errcode='22023';end if;
 if exact_pseudonym is not null then
  if octet_length(exact_pseudonym)>128 then raise exception 'invalid search' using errcode='22023';end if;
  cleaned:=normalize(btrim(exact_pseudonym),NFC);
  if char_length(cleaned) not between 2 and 32 then raise exception 'invalid search' using errcode='22023';end if;
 end if;
 return query select m.user_id,coalesce(p.pseudonym,''),m.moderator,m.moderator_scopes,
   (m.eligible and not m.suspended and not m.community_banned and (m.community_suspended_until is null or m.community_suspended_until<=now()))
 from noor_community.members m left join noor_community.profiles p on p.user_id=m.user_id
 where m.user_id<>uid and not exists(select 1 from noor_community.founders f where f.user_id=m.user_id)
 and (after_id is null or m.user_id>after_id)
 and ((cleaned is null and m.moderator) or (cleaned is not null and p.pseudonym=cleaned and (m.moderator or (m.eligible and not m.suspended and not m.community_banned and (m.community_suspended_until is null or m.community_suspended_until<=now())))))
 order by m.user_id limit page_size;
end $directory$;
alter function noor_community_api.moderator_directory(text,integer,uuid) owner to noor_community_directory_owner;
revoke all on function noor_community_api.moderator_directory(text,integer,uuid) from public,anon,authenticated;
grant execute on function noor_community_api.moderator_directory(text,integer,uuid) to authenticated;
commit;
