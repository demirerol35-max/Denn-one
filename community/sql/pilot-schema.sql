-- Noor Al-Imene: closed adult text pilot, schema proposal A2.
-- REVIEW / ISOLATED TEST DATABASE ONLY. Not an automatic Supabase migration.
-- This phase deliberately exposes no tables, RPCs or member writes.
-- Requires Supabase-compatible auth.users, anon, authenticated and service_role.
begin;

create schema noor_community;
revoke all on schema noor_community from public, anon, authenticated;
alter default privileges in schema noor_community revoke all on tables from public, anon, authenticated;
alter default privileges in schema noor_community revoke execute on functions from public, anon, authenticated;

-- Private eligibility and roles are provisioned by trusted operators only.
-- They are separate from the public pseudonym and existing religious data.
create table noor_community.members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  eligible boolean not null default false,
  suspended boolean not null default false,
  moderator boolean not null default false,
  created_at timestamptz not null default now()
);

create table noor_community.profiles (
  user_id uuid primary key references noor_community.members(user_id) on delete cascade,
  pseudonym text not null check (char_length(btrim(pseudonym)) between 2 and 32),
  created_at timestamptz not null default now()
);

create table noor_community.rules_acceptances (
  user_id uuid not null references noor_community.members(user_id) on delete cascade,
  rules_version text not null check (char_length(rules_version) between 1 and 64),
  accepted_at timestamptz not null default now(),
  primary key (user_id, rules_version)
);

create table noor_community.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references noor_community.members(user_id) on delete cascade,
  category text not null check (category in ('reminder','question','mutual-aid','dua-request')),
  body text not null check (char_length(btrim(body)) between 1 and 1500),
  status text not null default 'pending' check (status in ('pending','approved','rejected','removed')),
  revision integer not null default 1 check (revision > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (updated_at >= created_at)
);
create index community_posts_feed on noor_community.posts (created_at desc, id desc) where status = 'approved';
create index community_posts_author on noor_community.posts (author_id, created_at desc);

create table noor_community.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references noor_community.posts(id) on delete cascade,
  author_id uuid not null references noor_community.members(user_id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 500),
  status text not null default 'pending' check (status in ('pending','approved','rejected','removed')),
  revision integer not null default 1 check (revision > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (updated_at >= created_at)
);
create index community_comments_post on noor_community.comments (post_id, created_at, id);
create index community_comments_author on noor_community.comments (author_id);

-- Counts will be derived server-side, never writable counter columns.
create table noor_community.likes (
  post_id uuid not null references noor_community.posts(id) on delete cascade,
  user_id uuid not null references noor_community.members(user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index community_likes_member on noor_community.likes (user_id);

create table noor_community.blocks (
  blocker_id uuid not null references noor_community.members(user_id) on delete cascade,
  blocked_id uuid not null references noor_community.members(user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index community_blocks_reverse on noor_community.blocks (blocked_id, blocker_id);

-- Exactly one target; foreign keys prevent dangling references.
create table noor_community.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references noor_community.members(user_id) on delete cascade,
  post_id uuid references noor_community.posts(id) on delete cascade,
  comment_id uuid references noor_community.comments(id) on delete cascade,
  member_id uuid references noor_community.members(user_id) on delete cascade,
  reason text not null check (reason in ('harassment','privacy','spam','unsafe','false-attribution','other')),
  details text not null default '' check (char_length(details) <= 500),
  status text not null default 'open' check (status in ('open','reviewing','closed')),
  created_at timestamptz not null default now(),
  check (num_nonnulls(post_id, comment_id, member_id) = 1),
  check (member_id is null or member_id <> reporter_id)
);
create index community_reports_queue on noor_community.reports (status, created_at);

-- Decisions are tied to the exact reviewed revision. No member access.
-- Retention, appeals and deletion/audit tradeoffs need review before deployment.
create table noor_community.moderation_decisions (
  id uuid primary key default gen_random_uuid(),
  moderator_id uuid references noor_community.members(user_id) on delete set null,
  post_id uuid references noor_community.posts(id) on delete cascade,
  comment_id uuid references noor_community.comments(id) on delete cascade,
  target_revision integer not null check (target_revision > 0),
  outcome text not null check (outcome in ('approved','rejected','removed')),
  reason text not null check (char_length(btrim(reason)) between 1 and 1000),
  created_at timestamptz not null default now(),
  check (num_nonnulls(post_id, comment_id) = 1)
);

-- Fail closed: no policy, no client grants, no exposed schema. Future
-- narrowly-scoped RPCs must enforce eligibility, rules, blocks, moderation,
-- ownership, server normalization, limits and concurrency before writing.
alter table noor_community.members enable row level security;
alter table noor_community.profiles enable row level security;
alter table noor_community.rules_acceptances enable row level security;
alter table noor_community.posts enable row level security;
alter table noor_community.comments enable row level security;
alter table noor_community.likes enable row level security;
alter table noor_community.blocks enable row level security;
alter table noor_community.reports enable row level security;
alter table noor_community.moderation_decisions enable row level security;
alter table noor_community.members force row level security;
alter table noor_community.profiles force row level security;
alter table noor_community.rules_acceptances force row level security;
alter table noor_community.posts force row level security;
alter table noor_community.comments force row level security;
alter table noor_community.likes force row level security;
alter table noor_community.blocks force row level security;
alter table noor_community.reports force row level security;
alter table noor_community.moderation_decisions force row level security;
revoke all on all tables in schema noor_community from public, anon, authenticated;
revoke all on all sequences in schema noor_community from public, anon, authenticated;
revoke all on all functions in schema noor_community from public, anon, authenticated;
commit;
