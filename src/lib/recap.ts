import type { Activity, Role } from './types.ts';
import { BADGES } from './badges.ts';

// Year in Service: the volunteer's own year, counted from attested records only.
// Everything above the loader is pure (no database, no server-only imports), so
// tests/recap.test.ts can run it. Only attested, non-practice, non-revoked
// attendance counts. Years are Pacific calendar years, like the rest of the app.

const PACIFIC = 'America/Los_Angeles';

/** Friendly labels for the activity a shift was in (the card copy, not the record). */
export const RECAP_ACTIVITY_LABEL: Record<Activity, string> = {
  planting: 'Planting and restoration',
  logistics: 'Food and logistics',
  outreach: 'Outreach and cleanups',
  education: 'Tutoring and teaching',
  general: 'General help',
};

const ACTIVITY_ORDER: Activity[] = ['planting', 'logistics', 'outreach', 'education', 'general'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** One attested shift, as the recap reads it. `hours` is the record figure (adjusted if the coordinator adjusted it). */
export type RecapShift = {
  attendanceId: string;
  title: string;
  orgId: string;
  orgName: string;
  activity: Activity;
  role: Role;
  hours: number;
  startsAt: string; // ISO
};

export type RecapBadge = { key: string; name: string; orgName: string; signedAt: string };

/** The recap for one year. `null` where there is nothing to say. */
export type Recap = {
  year: number;
  hours: number;
  shifts: number;
  orgs: number;
  orgNames: string[];
  top: { activity: Activity; label: string; hours: number; shifts: number } | null;
  longest: RecapShift | null;
  busiest: { month: number; monthName: string; shifts: number; hours: number } | null;
  first: RecapShift | null;
  latest: RecapShift | null;
  badges: RecapBadge[];
  kudos: number;
  rarity: { percent: number; poolSize: number; orgName: string | null } | null;
  empty: boolean; // no verified hours in this year
};

// ---------- pure arithmetic ----------

/** The Pacific calendar year of an instant. */
export function pacificYear(at: string | Date | number): number {
  return Number(new Date(at).toLocaleDateString('en-US', { timeZone: PACIFIC, year: 'numeric' }));
}

/** The Pacific month, 1 to 12. */
export function pacificMonth(at: string | Date | number): number {
  return Number(new Date(at).toLocaleDateString('en-US', { timeZone: PACIFIC, month: 'numeric' }));
}

export const activityLabel = (a: Activity): string => RECAP_ACTIVITY_LABEL[a];

/** Shifts that fall in the year and carry hours, oldest first. */
export function shiftsInYear(shifts: RecapShift[], year: number): RecapShift[] {
  return shifts
    .filter((s) => s.hours > 0 && pacificYear(s.startsAt) === year)
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
}

/**
 * The activity with the most hours; ties go to more shifts, then to the order
 * in ACTIVITY_ORDER, so the same data always gives the same answer.
 */
export function topActivity(shifts: RecapShift[]): Recap['top'] {
  const by = new Map<Activity, { hours: number; shifts: number }>();
  for (const s of shifts) {
    const cur = by.get(s.activity) ?? { hours: 0, shifts: 0 };
    cur.hours += s.hours;
    cur.shifts += 1;
    by.set(s.activity, cur);
  }
  let best: { activity: Activity; hours: number; shifts: number } | null = null;
  for (const a of ACTIVITY_ORDER) {
    const v = by.get(a);
    if (!v) continue;
    if (!best || v.hours > best.hours || (v.hours === best.hours && v.shifts > best.shifts)) best = { activity: a, ...v };
  }
  return best ? { ...best, label: RECAP_ACTIVITY_LABEL[best.activity] } : null;
}

/** The single longest shift. A tie goes to the earlier one. */
export function longestShift(shifts: RecapShift[]): RecapShift | null {
  let best: RecapShift | null = null;
  for (const s of shifts) {
    if (!best || s.hours > best.hours || (s.hours === best.hours && Date.parse(s.startsAt) < Date.parse(best.startsAt))) best = s;
  }
  return best;
}

/**
 * The month with the most shifts (then the most hours, then the earliest month).
 * Months are Pacific calendar months within the given shifts.
 */
export function busiestMonth(shifts: RecapShift[]): Recap['busiest'] {
  const by = new Map<number, { shifts: number; hours: number }>();
  for (const s of shifts) {
    const m = pacificMonth(s.startsAt);
    const cur = by.get(m) ?? { shifts: 0, hours: 0 };
    cur.shifts += 1;
    cur.hours += s.hours;
    by.set(m, cur);
  }
  let best: { month: number; shifts: number; hours: number } | null = null;
  for (const [month, v] of by) {
    if (!best || v.shifts > best.shifts || (v.shifts === best.shifts && (v.hours > best.hours || (v.hours === best.hours && month < best.month)))) {
      best = { month, ...v };
    }
  }
  return best ? { ...best, monthName: MONTHS[best.month - 1]! } : null;
}

/** Whole percent of the pool with fewer hours than `mine`. */
export function percentileBelow(mine: number, pool: number[]): number {
  if (pool.length === 0) return 0;
  const below = pool.filter((h) => h < mine).length;
  return Math.floor((below / pool.length) * 100);
}

/** The pool needs at least this many volunteers before any comparison is shown. */
export const RARITY_MIN_POOL = 20;
/** The volunteer must be in the top quarter (75th percentile or above). */
export const RARITY_MIN_PERCENT = 75;

/**
 * The self-only rarity line. `pool` is every volunteer's hours at the same
 * organization(s) this year, the volunteer included. Null unless the pool has
 * at least 20 people and the volunteer is in the top 25%. Only the number
 * leaves this function; nobody else is named.
 */
export function rarityFor(mine: number, pool: number[], orgName: string | null): Recap['rarity'] {
  if (!(mine > 0) || pool.length < RARITY_MIN_POOL) return null;
  const percent = percentileBelow(mine, pool);
  if (percent < RARITY_MIN_PERCENT) return null;
  return { percent, poolSize: pool.length, orgName };
}

export type RecapInput = {
  year: number;
  shifts: RecapShift[]; // all of the volunteer's attested shifts; the year is picked here
  badges: RecapBadge[]; // all signed badges; the year is picked here by signedAt
  kudos: number;
  /** Hours per volunteer at the same organization(s) this year, self included. */
  pool: number[];
};

/** Pure: builds the whole recap from already-loaded rows. */
export function aggregateRecap(input: RecapInput): Recap {
  const { year } = input;
  const shifts = shiftsInYear(input.shifts, year);
  const hours = shifts.reduce((n, s) => n + s.hours, 0);
  const orgNames = [...new Set(shifts.map((s) => s.orgName))].sort((a, b) => a.localeCompare(b));
  const orgs = new Set(shifts.map((s) => s.orgId)).size;
  const badges = input.badges
    .filter((b) => pacificYear(b.signedAt) === year)
    .sort((a, b) => Date.parse(a.signedAt) - Date.parse(b.signedAt));
  const first = shifts[0] ?? null;
  const latest = shifts[shifts.length - 1] ?? null;
  const top = topActivity(shifts);
  const orgName = orgs === 1 ? shifts[0]!.orgName : null;
  return {
    year,
    hours: Math.round(hours * 100) / 100,
    shifts: shifts.length,
    orgs,
    orgNames,
    top,
    longest: longestShift(shifts),
    busiest: busiestMonth(shifts),
    first,
    latest,
    badges,
    kudos: Math.max(0, Math.floor(input.kudos)),
    rarity: rarityFor(hours, input.pool, orgName),
    empty: shifts.length === 0,
  };
}

/** The years a volunteer has attested shifts in, newest first. Used to say which years exist. */
export function shiftYears(shifts: RecapShift[]): number[] {
  return [...new Set(shifts.filter((s) => s.hours > 0).map((s) => pacificYear(s.startsAt)))].sort((a, b) => b - a);
}

// ---------- loader ----------

type ShiftRow = {
  attendance_id: string; title: string; org_id: string; org_name: string; activity: Activity; role: Role;
  hours: number | string; starts_at: Date;
};
type BadgeRow = { badge: string; signed_at: Date; org_name: string };

/**
 * Loads one volunteer's recap for one year. Attested only: attendance must be
 * attested, the event not a practice, and any record not revoked. The pool
 * and kudos reads are scoped to the same year. Kudos read as 0 until the
 * kudos table exists (the Crew work adds it).
 */
export async function loadRecap(volunteerId: string, year: number): Promise<Recap> {
  // Loaded lazily so the pure functions above stay importable without the database.
  const { sql } = await import('./db');

  const shiftRows = (await sql`
    select a.id as attendance_id, e.title, e.org_id, o.name as org_name, e.activity, a.role,
           coalesce(a.hours_adjusted, a.hours_captured) as hours, e.starts_at
    from attendance a
    join event e on e.id = a.event_id
    join org o on o.id = e.org_id
    left join record r on r.attendance_id = a.id
    where a.volunteer_id = ${volunteerId}
      and a.status = 'attested'
      and not e.is_practice
      and coalesce(r.status, 'active') <> 'revoked'
    order by e.starts_at`) as unknown as ShiftRow[];

  const shifts: RecapShift[] = shiftRows.map((r) => ({
    attendanceId: r.attendance_id,
    title: r.title,
    orgId: r.org_id,
    orgName: r.org_name,
    activity: r.activity,
    role: r.role,
    hours: Number(r.hours),
    startsAt: new Date(r.starts_at).toISOString(),
  }));

  const badgeRows = (await sql`
    select b.badge, b.signed_at, o.name as org_name
    from badge_award b join org o on o.id = b.org_id
    where b.volunteer_id = ${volunteerId}
    order by b.signed_at`) as unknown as BadgeRow[];
  const badges: RecapBadge[] = badgeRows.map((b) => ({
    key: b.badge,
    name: BADGES.find((d) => d.key === b.badge)?.name ?? b.badge,
    orgName: b.org_name,
    signedAt: new Date(b.signed_at).toISOString(),
  }));

  // The pool: every volunteer with attested hours at the organizations this
  // volunteer served with in this year. Only the hours go back, never names.
  const orgIds = [...new Set(shifts.filter((s) => pacificYear(s.startsAt) === year && s.hours > 0).map((s) => s.orgId))];
  let pool: number[] = [];
  if (orgIds.length) {
    const poolRows = (await sql`
      select a.volunteer_id, sum(coalesce(a.hours_adjusted, a.hours_captured))::float as hours
      from attendance a
      join event e on e.id = a.event_id
      left join record r on r.attendance_id = a.id
      where e.org_id = any(${orgIds}::uuid[])
        and a.volunteer_id is not null
        and a.status = 'attested'
        and not e.is_practice
        and coalesce(r.status, 'active') <> 'revoked'
        and extract(year from (e.starts_at at time zone 'America/Los_Angeles'))::int = ${year}
      group by a.volunteer_id`) as unknown as { volunteer_id: string; hours: number }[];
    pool = poolRows.map((r) => Number(r.hours)).filter((h) => h > 0);
  }

  return aggregateRecap({ year, shifts, badges, kudos: await kudosReceived(volunteerId, year), pool });
}

/** Kudos received this year. 0 while the kudos table doesn't exist yet; a failed query is logged and counts as 0. */
async function kudosReceived(volunteerId: string, year: number): Promise<number> {
  const { sql } = await import('./db');
  try {
    const [t] = (await sql`select to_regclass('public.kudos') as name`) as unknown as { name: string | null }[];
    if (!t?.name) return 0;
    const [r] = (await sql`
      select count(*)::int as n from kudos k
      join record r on r.id = k.record_id
      where r.volunteer_id = ${volunteerId} and r.status = 'active'
        and extract(year from (k.created_at at time zone 'America/Los_Angeles'))::int = ${year}`) as unknown as { n: number }[];
    return r?.n ?? 0;
  } catch (e) {
    // The recap still renders without kudos, but a real query failure is logged, not hidden.
    console.error('recap: kudos count failed', e);
    return 0;
  }
}
