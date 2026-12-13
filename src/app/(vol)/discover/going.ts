import 'server-only';
import type postgres from 'postgres';
import { sql } from '@/lib/db';
import { isUuid } from '@/lib/ids';

// "N going" for an event: each volunteer who said they're going (a saved_event
// row) or checked in (an attendance row) counts once, plus walk-ins who have no
// account. These are counts only. No names or ids leave the server from here.

/** Going counts for many events at once, keyed by event id. */
export async function goingCounts(eventIds: string[], db: postgres.Sql | postgres.TransactionSql = sql): Promise<Record<string, number>> {
  const ids = [...new Set(eventIds)].filter((id) => isUuid(id));
  if (!ids.length) return {};
  const rows = (await db`
    select e.id as event_id,
      (select count(distinct x.vid) from (
          select volunteer_id as vid from saved_event where event_id = e.id
          union all
          select volunteer_id as vid from attendance where event_id = e.id and volunteer_id is not null
        ) x)
      + (select count(*) from attendance a where a.event_id = e.id and a.volunteer_id is null) as going
    from event e
    where e.id = any(${ids}::uuid[])`) as unknown as { event_id: string; going: number | string }[];
  const out: Record<string, number> = {};
  for (const r of rows) out[r.event_id] = Number(r.going);
  return out;
}

/** Whether this volunteer already said they're going, and how many saves they have in all. */
export async function savedState(volunteerId: string, eventId: string): Promise<{ on: boolean; total: number }> {
  const [row] = (await sql`
    select
      exists(select 1 from saved_event where volunteer_id = ${volunteerId} and event_id = ${eventId}) as on,
      (select count(*) from saved_event where volunteer_id = ${volunteerId}) as total`) as unknown as { on: boolean; total: number | string }[];
  return { on: !!row?.on, total: Number(row?.total ?? 0) };
}
