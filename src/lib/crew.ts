import 'server-only';
import { sql } from './db';
import { getVolunteer } from './vol-data';
import { adultSql } from './minors';
import { isUuid } from './ids';
import { crewInitials, crewName, firstName } from './crew-name';
import type { Activity } from './types';

// Crew: the people a volunteer has worked an event with, if both of you share.
//   My crew = other volunteers who share at least one event with me (attendance,
//   not practice events, not no-shows), where BOTH have crew_share = true.
//   The feed = their active, attested records from the last 60 days, newest first.
// Crew members are shown as a first name and a last initial with the event, the
// organization, hours and date. Never an email, age or location.
// Only attested hours count: a pending shift never appears here.

export class CrewError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export const EVENT_PAGE = 6;
const FEED_DAYS = 60;

/** SQL: the ids of my crew (volunteer_id), empty unless I am sharing too. */
const crewSql = (volunteerId: string) => sql`
  select distinct theirs.volunteer_id
  from attendance mine
  join event e on e.id = mine.event_id
  join attendance theirs on theirs.event_id = mine.event_id and theirs.volunteer_id <> mine.volunteer_id
  join volunteer other on other.id = theirs.volunteer_id and other.crew_share
    and (${adultSql('other')} or other.guardian_share_ok_at is not null)
  where mine.volunteer_id = ${volunteerId}
    and mine.status <> 'no_show' and theirs.status <> 'no_show' and not e.is_practice
    and exists (select 1 from volunteer me where me.id = ${volunteerId} and me.crew_share
      and (${adultSql('me')} or me.guardian_share_ok_at is not null))`;

/** Whether the volunteer shares, and what the settings screen needs to explain the switch. */
export async function crewSharing(volunteerId: string): Promise<{ on: boolean; at: string | null; minor: boolean; guardianOk: boolean }> {
  const [r] = (await sql`
    select crew_share, crew_share_at, date_of_birth > (now() at time zone 'UTC')::date - interval '18 years' as minor,
           guardian_share_ok_at is not null as guardian_ok
    from volunteer where id = ${volunteerId}`) as unknown as { crew_share: boolean; crew_share_at: Date | null; minor: boolean; guardian_ok: boolean }[];
  return { on: !!r?.crew_share, at: r?.crew_share_at ? new Date(r.crew_share_at).toISOString() : null, minor: !!r?.minor, guardianOk: !!r?.guardian_ok };
}

/** Turns crew sharing on or off. Under 18s can turn it on only after a guardian has approved it. */
export async function setCrewShare(volunteerId: string, on: boolean): Promise<void> {
  if (!isUuid(volunteerId)) throw new CrewError('Sign in first.', 401);
  if (!on) {
    await sql`update volunteer set crew_share = false where id = ${volunteerId}`;
    return;
  }
  const [updated] = await sql`
    update volunteer v set crew_share = true, crew_share_at = now()
    where v.id = ${volunteerId} and (${adultSql('v')} or v.guardian_share_ok_at is not null)
    returning v.id`;
  if (!updated) {
    if (!(await getVolunteer(volunteerId))) throw new CrewError('Sign in first.', 401);
    throw new CrewError('Check with a parent or guardian first. Sharing stays off until they approve it.', 403);
  }
}

/** How many people are in my crew. */
export async function crewCount(volunteerId: string): Promise<number> {
  if (!isUuid(volunteerId)) return 0;
  const [r] = (await sql`select count(*)::int as n from (${crewSql(volunteerId)}) c`) as unknown as { n: number }[];
  return r?.n ?? 0;
}

export type CrewPerson = {
  id: string; // the record id: the kudos key
  name: string; // "Maya L."
  initials: string;
  hours: number; // adjusted if the coordinator adjusted it, else captured
  kudos: number;
  given: boolean; // whether I gave this one kudos
};

/** One event, with every crew member who was there. One card per event in the feed. */
export type CrewEvent = {
  eventId: string;
  org: string;
  event: string;
  activity: Activity;
  starts_at: string;
  people: CrewPerson[]; // by name, then record id
};

/** One page of the crew feed (EVENT_PAGE events at a time). `hasMore` says whether another page exists. */
export async function crewFeed(volunteerId: string, page = 0): Promise<{ events: CrewEvent[]; hasMore: boolean }> {
  if (!isUuid(volunteerId)) return { events: [], hasMore: false };
  const safePage = Number.isInteger(page) && page >= 0 ? page : 0;
  const eventRows = (await sql`
    select e.id, e.title, o.name as org_name, e.activity, e.starts_at
    from record r
    join attendance a on a.id = r.attendance_id
    join event e on e.id = a.event_id
    join org o on o.id = r.org_id
    where r.volunteer_id in (select volunteer_id from (${crewSql(volunteerId)}) c)
      and r.status = 'active' and a.status = 'attested' and not e.is_practice
      and e.starts_at >= now() - make_interval(days => ${FEED_DAYS})
    group by e.id, e.title, o.name, e.activity, e.starts_at
    order by e.starts_at desc, e.id
    limit ${EVENT_PAGE + 1} offset ${safePage * EVENT_PAGE}`) as unknown as {
    id: string; title: string; org_name: string; activity: Activity; starts_at: Date;
  }[];
  const pageRows = eventRows.slice(0, EVENT_PAGE);
  if (pageRows.length === 0) return { events: [], hasMore: false };
  const eventIds = pageRows.map((r) => r.id);
  const personRows = (await sql`
    select r.id, a.event_id, v.name,
           coalesce(a.hours_adjusted, a.hours_captured) as hours,
           (select count(*)::int from kudos k where k.record_id = r.id) as kudos,
           exists (select 1 from kudos k where k.record_id = r.id and k.from_volunteer_id = ${volunteerId}) as given
    from record r
    join attendance a on a.id = r.attendance_id
    join event e on e.id = a.event_id
    join volunteer v on v.id = r.volunteer_id
    where a.event_id in ${sql(eventIds)}
      and r.volunteer_id in (select volunteer_id from (${crewSql(volunteerId)}) c)
      and r.status = 'active' and a.status = 'attested' and not e.is_practice
    order by v.name, r.id`) as unknown as {
    id: string; event_id: string; name: string; hours: number; kudos: number; given: boolean;
  }[];
  const byEvent = new Map<string, CrewPerson[]>();
  for (const r of personRows) {
    const list = byEvent.get(r.event_id) ?? [];
    list.push({
      id: r.id,
      name: crewName(r.name),
      initials: crewInitials(r.name),
      hours: Number(r.hours),
      kudos: Number(r.kudos),
      given: !!r.given,
    });
    byEvent.set(r.event_id, list);
  }
  const events = pageRows.map((r) => ({
    eventId: r.id,
    org: r.org_name,
    event: r.title,
    activity: r.activity,
    starts_at: new Date(r.starts_at).toISOString(),
    people: byEvent.get(r.id) ?? [],
  }));
  return { events, hasMore: eventRows.length > EVENT_PAGE };
}

/** First names of the opted-in crew who saved or checked in to this event. For Discover's "who's going". */
export async function crewGoingTo(eventId: string, volunteerId: string): Promise<string[]> {
  if (!isUuid(eventId) || !isUuid(volunteerId)) return [];
  const rows = (await sql`
    select v.name from volunteer v
    where v.id in (select volunteer_id from (${crewSql(volunteerId)}) c)
      and (exists (select 1 from saved_event s where s.volunteer_id = v.id and s.event_id = ${eventId})
        or exists (select 1 from attendance a where a.volunteer_id = v.id and a.event_id = ${eventId} and a.status in ('checked_in','checked_out','attested')))
    order by v.name`) as unknown as { name: string }[];
  return rows.map((r) => firstName(r.name));
}

/** Whether `ownerId` is in my crew right now. */
async function inCrew(volunteerId: string, ownerId: string): Promise<boolean> {
  const [r] = (await sql`select exists (select 1 from (${crewSql(volunteerId)}) c where c.volunteer_id = ${ownerId}) as ok`) as unknown as { ok: boolean }[];
  return !!r?.ok;
}

export type KudosState = { given: boolean; count: number };

async function kudosState(volunteerId: string, recordId: string): Promise<KudosState> {
  const [r] = (await sql`
    select (select count(*)::int from kudos where record_id = ${recordId}) as count,
           exists (select 1 from kudos where record_id = ${recordId} and from_volunteer_id = ${volunteerId}) as given`) as unknown as KudosState[];
  return { count: Number(r?.count ?? 0), given: !!r?.given };
}

/** One kudos from me on a crew member's verified record. One per person per record. */
export async function addKudos(volunteerId: string, recordId: string): Promise<KudosState> {
  if (!isUuid(volunteerId) || !isUuid(recordId)) throw new CrewError('That record isn’t here any more.', 404);
  const [r] = (await sql`
    select r.volunteer_id as owner
    from record r join attendance a on a.id = r.attendance_id join event e on e.id = a.event_id
    where r.id = ${recordId} and r.status = 'active' and a.status = 'attested' and not e.is_practice`) as unknown as { owner: string | null }[];
  if (!r) throw new CrewError('Only verified shifts can get kudos.', 404);
  if (r.owner === volunteerId) throw new CrewError('You can’t give kudos on your own shift.', 400);
  if (!r.owner || !(await inCrew(volunteerId, r.owner))) throw new CrewError('Kudos are for your crew.', 403);
  await sql`insert into kudos (record_id, from_volunteer_id) values (${recordId}, ${volunteerId}) on conflict do nothing`;
  return kudosState(volunteerId, recordId);
}

/** Takes back my kudos on a record. Harmless if there were none. */
export async function removeKudos(volunteerId: string, recordId: string): Promise<KudosState> {
  if (!isUuid(volunteerId) || !isUuid(recordId)) throw new CrewError('That record isn’t here any more.', 404);
  await sql`delete from kudos where record_id = ${recordId} and from_volunteer_id = ${volunteerId}`;
  return kudosState(volunteerId, recordId);
}
