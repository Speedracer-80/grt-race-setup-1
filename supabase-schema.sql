-- Morris Racing account-based cloud storage
-- Run this entire file once in Supabase: SQL Editor > New query > Run

create extension if not exists pgcrypto;

create table if not exists public.setups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  track text not null default '',
  setup_date date,
  session text not null default 'Practice',
  track_condition text not null default '',
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists setups_user_updated_idx
  on public.setups (user_id, updated_at desc);

alter table public.setups enable row level security;

-- Re-running this file is safe.
drop policy if exists "Users can read own setups" on public.setups;
drop policy if exists "Users can insert own setups" on public.setups;
drop policy if exists "Users can update own setups" on public.setups;
drop policy if exists "Users can delete own setups" on public.setups;

create policy "Users can read own setups"
  on public.setups for select
  using (auth.uid() = user_id);

create policy "Users can insert own setups"
  on public.setups for insert
  with check (auth.uid() = user_id);

create policy "Users can update own setups"
  on public.setups for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own setups"
  on public.setups for delete
  using (auth.uid() = user_id);

-- Do not create any public-access policy. The four policies above keep
-- every account's setups private from all other accounts.
