-- Supabase Realtime wiring for TaskFlow.
-- Run this once in the Supabase SQL editor *after* `npm run db:push` (or init.sql).
--
-- The app writes one tiny marker row per board mutation; clients subscribe to
-- INSERTs on that table. Markers contain ids only, never card content.

alter table "RealtimeEvent" enable row level security;

drop policy if exists "realtime markers are readable" on "RealtimeEvent";

create policy "realtime markers are readable"
  on "RealtimeEvent"
  for select
  to anon, authenticated
  using (true);

grant select on "RealtimeEvent" to anon, authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'RealtimeEvent'
  ) then
    alter publication supabase_realtime add table "RealtimeEvent";
  end if;
end $$;

-- Optional housekeeping: drop markers older than a day so the table stays small.
-- create extension if not exists pg_cron;
-- select cron.schedule(
--   'taskflow-prune-realtime',
--   '17 * * * *',
--   $$delete from "RealtimeEvent" where "createdAt" < now() - interval '1 day'$$
-- );
