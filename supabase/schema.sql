-- InterviewForge database schema.
-- Run this once in the Supabase SQL editor (Dashboard -> SQL Editor -> New query -> paste -> Run).
-- It is safe to run again: every statement is idempotent.

-- ---------------------------------------------------------------------------
-- profiles: one row per user. Holds the plan. Created automatically on sign-up.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id                 uuid primary key references auth.users (id) on delete cascade,
  email              text not null default '',
  plan               text not null default 'free' check (plan in ('free', 'pro')),
  stripe_customer_id text unique,
  -- Lifetime number of sessions started. Only goes up (see the trigger below),
  -- so deleting sessions cannot reset the free-tier limit.
  sessions_started   integer not null default 0,
  created_at         timestamptz not null default now()
);
-- For databases created before this column existed.
alter table public.profiles add column if not exists sessions_started integer not null default 0;

-- ---------------------------------------------------------------------------
-- sessions: one mock interview (a track, level, role and company).
-- ---------------------------------------------------------------------------
create table if not exists public.sessions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  track      text not null check (track in ('behavioral', 'coding', 'system')),
  level      text not null check (level in ('New grad', 'Mid-level', 'Senior', 'Staff')),
  role       text not null,
  company    text not null default 'generic' check (company in ('google', 'generic')),
  created_at timestamptz not null default now()
);
create index if not exists sessions_user_created_idx on public.sessions (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- turns: one question, and once answered, the answer and feedback.
-- A follow-up points at the turn it follows through parent_turn_id.
-- feedback is the full JSON from the coach; overall is copied out of it so it
-- can be sorted and averaged in SQL.
-- ---------------------------------------------------------------------------
create table if not exists public.turns (
  id             uuid primary key default gen_random_uuid(),
  session_id     uuid not null references public.sessions (id) on delete cascade,
  user_id        uuid not null references auth.users (id) on delete cascade,
  parent_turn_id uuid references public.turns (id) on delete set null,
  kind           text not null default 'main' check (kind in ('main', 'followup')),
  question       text not null,
  answer         text,
  input_mode     text check (input_mode in ('typed', 'voice')),
  feedback       jsonb,
  overall        numeric(3, 1),
  created_at     timestamptz not null default now(),
  answered_at    timestamptz
);
create index if not exists turns_session_idx on public.turns (session_id, created_at);
create index if not exists turns_user_idx on public.turns (user_id, created_at);

-- ---------------------------------------------------------------------------
-- Row-level security: a signed-in user can only ever see and change their own rows.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.sessions enable row level security;
alter table public.turns    enable row level security;

-- profiles: users can read their own row, and create it as 'free'.
-- There is deliberately NO update policy: the plan can only be changed by the
-- server using the service-role key (the Stripe webhook). Otherwise a user
-- could set their own plan to 'pro' from the browser console.
drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: read own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles: create own as free" on public.profiles;
create policy "profiles: create own as free" on public.profiles
  for insert with check (auth.uid() = id and plan = 'free' and stripe_customer_id is null and sessions_started = 0);

drop policy if exists "sessions: own rows" on public.sessions;
create policy "sessions: own rows" on public.sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "turns: own rows" on public.turns;
create policy "turns: own rows" on public.turns
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Create a profile automatically whenever someone signs up.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, coalesce(new.email, ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Count every session ever started on the profile. Runs as the table owner
-- (security definer), because users have no update permission on profiles.
-- ---------------------------------------------------------------------------
create or replace function public.count_session_started()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles
     set sessions_started = sessions_started + 1
   where id = new.user_id;
  return new;
end;
$$;

drop trigger if exists on_session_created on public.sessions;
create trigger on_session_created
  after insert on public.sessions
  for each row execute function public.count_session_started();

-- Backfill: never let the counter be lower than the sessions that exist.
update public.profiles p
   set sessions_started = s.n
  from (select user_id, count(*)::int as n from public.sessions group by user_id) s
 where s.user_id = p.id and p.sessions_started < s.n;
