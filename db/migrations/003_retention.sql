-- 003: nightly retention.
-- Keeps one total per day in daily_stats; /api/cron/cleanup then deletes the
-- visit rows of earlier days and stale pairing requests.
-- Safe to run more than once.

create table if not exists public.daily_stats (
  day date primary key,                                         -- Asia/Dubai day
  people_count int not null check (people_count >= 0)           -- names that day (not visits)
);
