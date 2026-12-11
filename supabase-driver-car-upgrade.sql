-- Morris Racing v3: account-scoped driver profiles, car profiles, and setup links
-- Safe to run on an existing Morris Racing Supabase project.
-- Supabase Dashboard > SQL Editor > New query > paste this entire file > Run

create extension if not exists pgcrypto;

create table if not exists public.drivers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  nickname text not null default '',
  notes text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cars (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  car_number text not null default '',
  chassis text not null default '',
  class_name text not null default '',
  notes text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Create the setup table when this is a new project. Existing projects keep all rows.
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

alter table public.setups add column if not exists driver_id uuid;
alter table public.setups add column if not exists car_id uuid;

-- Add relationships once, without disturbing an existing upgraded project.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'setups_driver_id_fkey' and conrelid = 'public.setups'::regclass) then
    alter table public.setups add constraint setups_driver_id_fkey foreign key (driver_id) references public.drivers(id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'setups_car_id_fkey' and conrelid = 'public.setups'::regclass) then
    alter table public.setups add constraint setups_car_id_fkey foreign key (car_id) references public.cars(id) on delete restrict;
  end if;
end $$;

create index if not exists drivers_user_active_name_idx on public.drivers (user_id, active desc, name);
create index if not exists cars_user_active_name_idx on public.cars (user_id, active desc, name);
create index if not exists setups_user_updated_idx on public.setups (user_id, updated_at desc);
create index if not exists setups_user_driver_idx on public.setups (user_id, driver_id);
create index if not exists setups_user_car_idx on public.setups (user_id, car_id);
create index if not exists setups_user_track_idx on public.setups (user_id, track);

alter table public.drivers enable row level security;
alter table public.cars enable row level security;
alter table public.setups enable row level security;

-- Re-running this file is safe.
drop policy if exists "Users can read own drivers" on public.drivers;
drop policy if exists "Users can insert own drivers" on public.drivers;
drop policy if exists "Users can update own drivers" on public.drivers;
drop policy if exists "Users can delete own drivers" on public.drivers;
create policy "Users can read own drivers" on public.drivers for select using (auth.uid() = user_id);
create policy "Users can insert own drivers" on public.drivers for insert with check (auth.uid() = user_id);
create policy "Users can update own drivers" on public.drivers for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own drivers" on public.drivers for delete using (auth.uid() = user_id);

drop policy if exists "Users can read own cars" on public.cars;
drop policy if exists "Users can insert own cars" on public.cars;
drop policy if exists "Users can update own cars" on public.cars;
drop policy if exists "Users can delete own cars" on public.cars;
create policy "Users can read own cars" on public.cars for select using (auth.uid() = user_id);
create policy "Users can insert own cars" on public.cars for insert with check (auth.uid() = user_id);
create policy "Users can update own cars" on public.cars for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own cars" on public.cars for delete using (auth.uid() = user_id);

drop policy if exists "Users can read own setups" on public.setups;
drop policy if exists "Users can insert own setups" on public.setups;
drop policy if exists "Users can update own setups" on public.setups;
drop policy if exists "Users can delete own setups" on public.setups;
create policy "Users can read own setups" on public.setups for select using (auth.uid() = user_id);
create policy "Users can insert own setups" on public.setups for insert with check (
  auth.uid() = user_id
  and (driver_id is null or exists (select 1 from public.drivers d where d.id = driver_id and d.user_id = auth.uid()))
  and (car_id is null or exists (select 1 from public.cars c where c.id = car_id and c.user_id = auth.uid()))
);
create policy "Users can update own setups" on public.setups for update using (auth.uid() = user_id) with check (
  auth.uid() = user_id
  and (driver_id is null or exists (select 1 from public.drivers d where d.id = driver_id and d.user_id = auth.uid()))
  and (car_id is null or exists (select 1 from public.cars c where c.id = car_id and c.user_id = auth.uid()))
);
create policy "Users can delete own setups" on public.setups for delete using (auth.uid() = user_id);

-- Existing setups remain intact and initially show as unassigned.
-- Open an old setup, choose its driver and car, then save it to assign it.
