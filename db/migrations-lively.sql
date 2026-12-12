-- Crew and kudos (the lively round). Idempotent: safe to run again, and on a
-- database that already has these columns or the table.
--   psql -d <database> -f db/migrations-lively.sql
--
-- crew_share: the volunteer lets people they've volunteered with see their verified
-- shifts (first name, last initial, event, org, hours, date). Off by default; minors
-- can only turn it on once a guardian has approved (guardian_share_ok_at, lib/minors.ts).
-- crew_share_at: when they last turned it on.
alter table volunteer add column if not exists crew_share boolean not null default false;
alter table volunteer add column if not exists crew_share_at timestamptz;

-- kudos: one heart per person per record. Only someone in the owner's crew can give one.
create table if not exists kudos (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references record(id) on delete cascade,
  from_volunteer_id uuid not null references volunteer(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (record_id, from_volunteer_id)
);
create index if not exists kudos_record_idx on kudos (record_id);
