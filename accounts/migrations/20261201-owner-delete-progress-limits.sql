-- Apply in Supabase SQL Editor as an administrator after backup and staging validation.
-- Existing oversized rows are preserved; review them before validating constraints.
begin;
alter table public.profiles enable row level security;
alter table public.user_progress enable row level security;
drop policy if exists "profiles owner delete" on public.profiles;
create policy "profiles owner delete" on public.profiles for delete to authenticated using ((select auth.uid()) = id);
drop policy if exists "progress owner delete" on public.user_progress;
create policy "progress owner delete" on public.user_progress for delete to authenticated using ((select auth.uid()) = user_id);
-- Limit individual JSON payloads to 256 KiB of serialized UTF-8 data.
-- NOT VALID enforces new writes without deleting or rejecting historical rows during migration.
alter table public.user_progress add constraint progress_payload_size_v1 check (octet_length(progress_value::text) <= 262144) not valid;
alter table public.user_progress add constraint progress_key_size_v1 check (octet_length(progress_key) between 1 and 256) not valid;
commit;
-- Before deployment, verify client payload sizes and test with two distinct accounts.
-- After reviewing legacy rows, validate both constraints explicitly.
-- This does not delete auth.users or implement full account deletion or rate limiting.
