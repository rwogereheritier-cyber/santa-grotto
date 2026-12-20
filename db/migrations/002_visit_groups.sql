-- 002: a visit is now a group of 1–6 people.
-- Additive and safe to run more than once. Run on each Neon branch
-- (development, then production) BEFORE deploying the code that uses it.
-- The old `name` column stays for now ("A, B & C"); a later cleanup drops it.

alter table visits add column if not exists names text[];
update visits set names = array[name] where names is null;
alter table visits alter column names set not null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'visits_names_count') then
    alter table visits add constraint visits_names_count
      check (array_length(names, 1) between 1 and 6) not valid;
  end if;
end $$;
alter table visits validate constraint visits_names_count;
