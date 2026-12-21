-- Santa's Grotto: Neon (Postgres) schema.
-- Matches the Production branch. Safe to run more than once.
-- Run it in the Neon SQL editor on any new branch (e.g. the Vercel
-- Development branch) before pointing the app at it.

create table if not exists public.devices (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  label text,
  role text check (role in ('entry','display')),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  token_hash text unique,
  last_seen_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.visits (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 24), -- legacy: names joined "A, B & C", cut to 24 chars with "…"
  names text[] not null constraint visits_names_count check (array_length(names, 1) between 1 and 6),
  day date not null default (now() at time zone 'Asia/Dubai')::date,
  created_at timestamptz not null default now(),
  shown_at timestamptz not null default now(),
  deleted boolean not null default false
);

create index if not exists visits_day_shown_idx
  on public.visits (day, shown_at desc) where deleted = false;

-- One total per Dubai day, written by /api/cron/cleanup before it deletes
-- that day's visits (db/migrations/003_retention.sql).
create table if not exists public.daily_stats (
  day date primary key,
  people_count int not null check (people_count >= 0)
);
