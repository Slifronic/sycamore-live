import Link from 'next/link';
import { activeSession, pendingAttendance, recordsToAttended, requireVolunteer, volunteerRecords, type VolRecord } from '@/lib/vol-data';
import { computeMilestones, milestoneLine, nextMilestones } from '@/lib/milestones';
import { sql } from '@/lib/db';
import { fmtHours, hoursBetween } from '@/lib/hours';
import { fmtTime, requestNow } from '@/lib/format';
import { EmptyState } from '@/components/ui/EmptyState';
import { Stagger } from '@/components/motion/Stagger';
import { Icon } from '@/components/shell/icons';
import { OrgFolders, type Folder } from '@/components/vol/OrgFolders';
import { orgColor, orgInitials, type OrgColor } from '@/components/vol/org-color';
import { ApplyTracker } from '@/components/vol/ApplyTracker';
import { myApplications } from '@/lib/impact';
import { Hero } from '@/components/vol/home/Hero';
import { RecentShifts, type ShiftRow } from '@/components/vol/home/RecentShifts';
import { EmptyLoops } from '@/components/vol/home/EmptyLoops';
import { PeakMoment, type Verified } from '@/components/vol/home/PeakMoment';
import { samPose, treeStage } from '@/components/vol/home/growth';
import { ActiveCard } from './ActiveCard';
import { GoalCard } from './GoalCard';
import { PendingCard } from './PendingCard';
import { NextUpCard, type NextUpView } from './NextUpCard';
import s from '@/components/vol/home/home.module.css';
import { ROLE_LABEL } from '@/lib/types';

export const metadata = {
  title: 'My hours',
  description: 'Your verified hours, the event you’re checked in to, what’s next, and each organization as a folder of your records.',
};

// The volunteer's home: "your sycamore" (verified hours and the tree that grows with them), the goal,
// the open loops (shifts waiting on an org, what is next), recent verified shifts, then each organization as a folder.
// Only attested hours count. Pending shifts are shown apart and labelled "waiting on <org>". Practice events never appear.

const TZ = 'America/Los_Angeles';
const part = (iso: string | Date, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleDateString('en-US', { timeZone: TZ, ...o });
const ym = (iso: string | number) => new Date(iso).toLocaleDateString('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit' });

// Each folder gets its organization's colour, unless another folder on this
// screen already has it; then the next free one, so no two look alike. Sun
// (butter) means "needs you" elsewhere, so it's used only after the others.
const COLOR_ORDER: OrgColor[] = ['sap', 'sky', 'plum', 'clay', 'sun'];
function distinctColors(folders: Folder[]): Folder[] {
  const used = new Set<OrgColor>();
  return folders.map((f) => {
    const color = used.has(f.color) || f.color === 'sun' ? (COLOR_ORDER.find((c) => !used.has(c)) ?? f.color) : f.color;
    used.add(color);
    return { ...f, color };
  });
}

function folders(records: VolRecord[]): Folder[] {
  const by = new Map<string, VolRecord[]>();
  for (const r of records) by.set(r.org_id, [...(by.get(r.org_id) ?? []), r]);
  const list = [...by.entries()]
    .map(([orgId, rs]) => {
      const hours = rs.filter((r) => r.status === 'active').reduce((n, r) => n + r.hours_total, 0);
      const first = rs.at(-1)!; // records come newest first
      const folder: Folder = {
        orgId,
        name: rs[0]!.org.name,
        initials: orgInitials(rs[0]!.org.name),
        color: orgColor(orgId),
        hours: fmtHours(hours),
        hoursLabel: `${fmtHours(hours)} verified ${hours === 1 ? 'hour' : 'hours'}`,
        count: rs.length,
        since: `since ${part(first.starts_at, { month: 'short', year: 'numeric' })}`,
        records: rs.map((r) => ({
          id: r.id,
          title: r.event.title,
          month: part(r.starts_at, { month: 'short' }).toUpperCase(),
          day: part(r.starts_at, { day: 'numeric' }),
          when: part(r.starts_at, { month: 'short', day: 'numeric', year: 'numeric' }),
          role: ROLE_LABEL[r.role],
          hours: fmtHours(r.hours_total),
          revoked: r.status !== 'active',
          shared: !!r.code,
          adjusted: r.hours_adjusted != null,
        })),
      };
      return { folder, hours };
    })
    .sort((a, b) => b.hours - a.hours)
    .map((x) => x.folder);
  return distinctColors(list);
}


type UpNext = { title: string; slug: string; starts_at: Date; ends_at: Date; place: string | null; org_name: string; saved: boolean };

export default async function Home() {
  const vol = await requireVolunteer('/me');
  const [active, records, pending, upNextRows, applications] = await Promise.all([
    activeSession(vol.id),
    volunteerRecords(vol.id),
    pendingAttendance(vol.id),
    // Up next: the next event they saved; else the next one at an
    // organization they've served with (not one already under way).
    sql`
      (select e.title, e.public_slug as slug, e.starts_at, e.ends_at, coalesce(e.place_name, e.location) as place, o.name as org_name, true as saved, 0 as rank
       from saved_event s join event e on e.id = s.event_id join org o on o.id = e.org_id
       where s.volunteer_id = ${vol.id} and e.ends_at > now() and e.attested_at is null and not e.is_practice
       order by e.starts_at limit 1)
      union all
      (select e.title, e.public_slug as slug, e.starts_at, e.ends_at, coalesce(e.place_name, e.location) as place, o.name as org_name, false as saved, 1 as rank
       from event e join org o on o.id = e.org_id
       where e.starts_at > now() and e.attested_at is null and not e.is_practice
         and e.org_id in (select ev.org_id from attendance a join event ev on ev.id = a.event_id where a.volunteer_id = ${vol.id})
         and not exists (select 1 from attendance a where a.event_id = e.id and a.volunteer_id = ${vol.id})
       order by e.starts_at limit 1)
      order by rank limit 1` as unknown as Promise<UpNext[]>,
    // Public listings they marked "I applied" (lib/impact.ts); none before the migration has run.
    myApplications(vol.id).catch(() => []),
  ]);
  const upNext = upNextRows[0];
  const now = requestNow();

  // Verified hours only: attested records. Pending shifts are shown apart and never added here.
  const live = records.filter((r) => r.status === 'active');
  const hours = live.reduce((n, r) => n + r.hours_total, 0);
  const thisMonth = ym(now);
  const monthHours = live.filter((r) => ym(r.starts_at) === thisMonth).reduce((n, r) => n + r.hours_total, 0);
  const orgCount = new Set(records.map((r) => r.org_id)).size;
  const pendingRows = pending.map((p) => ({ ...p, hours: hoursBetween(p.checked_in_at, p.checked_out_at) }));
  const pendingHours = pendingRows.reduce((n, p) => n + p.hours, 0);
  const pendingOrgs = [...new Set(pending.map((p) => p.org.name))];
  const waitingOn = pendingOrgs.length === 1 ? pendingOrgs[0]! : 'your organizations';
  // The closest milestone not yet reached, counted from the records already loaded (lib/milestones.ts).
  const nextMilestone = nextMilestones(computeMilestones(recordsToAttended(records)), 1)[0];

  // Sam's mood: the goal reached, or the last thing that happened (a record's event, a check-in).
  const lastActive = [
    ...live.map((r) => new Date(r.starts_at).getTime()),
    ...(active ? [Date.parse(active.checked_in_at)] : []),
    ...pendingRows.flatMap((p) => (p.checked_in_at ? [Date.parse(p.checked_in_at)] : [])),
  ];
  const pose = samPose({
    goalReached: !!vol.hours_goal && hours >= vol.hours_goal,
    lastActiveMs: lastActive.length ? Math.max(...lastActive) : null,
    nowMs: now,
  });

  const upNextView: NextUpView | null = upNext
    ? {
        slug: upNext.slug,
        title: upNext.title,
        date: part(upNext.starts_at, { weekday: 'short', month: 'short', day: 'numeric' }),
        month: part(upNext.starts_at, { month: 'short' }).toUpperCase(),
        day: part(upNext.starts_at, { day: 'numeric' }),
        time: fmtTime(upNext.starts_at),
        org: upNext.org_name,
        saved: upNext.saved,
      }
    : null;

  // The folders' colours, so a shift's monogram matches its organization's folder.
  const orgFolders = folders(records);
  const tileOf = new Map(orgFolders.map((f) => [f.orgId, { initials: f.initials, color: f.color }]));
  const shifts: ShiftRow[] = live.slice(0, 5).map((r) => ({
    id: r.id,
    org: r.org.name,
    title: r.event.title,
    initials: tileOf.get(r.org_id)?.initials ?? orgInitials(r.org.name),
    color: tileOf.get(r.org_id)?.color ?? orgColor(r.org_id),
    activity: r.activity,
    hours: r.hours_total,
    when: part(r.starts_at, { weekday: 'short', month: 'short', day: 'numeric' }),
  }));
  // Every verified record not yet celebrated is checked on the client (PeakMoment).
  const verified: Verified[] = live.map((r) => ({ id: r.id, org: r.org.name, hours: r.hours_total }));
  const hasLoops = !!active || pendingRows.length > 0 || !!upNextView;
  const firstName = vol.name.trim().split(/\s+/)[0] || 'there';

  return (
    <Stagger className={s.page}>
      <div className={s.heroCol}>
        <Hero hours={hours} monthHours={monthHours} records={records.length} orgs={orgCount} stage={treeStage(hours)} pose={pose} firstName={firstName} />
        <GoalCard goal={vol.hours_goal} attested={hours} pending={pendingHours} waitingOn={waitingOn} />
        {nextMilestone && (
          <Link href="/me/badges#milestones" className={s.milestone}>
            <span>
              Next milestone: <b>{nextMilestone.name}</b>
            </span>
            <span className={s.milestoneEnd}>
              <span className={s.milestoneCount}>{milestoneLine(nextMilestone)}</span>
            </span>
          </Link>
        )}
        <div className={s.loops} aria-label="Open loops">
          {active && <ActiveCard id={active.id} title={active.event.title} org={active.org.name} since={active.checked_in_at} sinceLabel={fmtTime(active.checked_in_at)} />}
          {pendingRows.map((p) => (
            <PendingCard
              key={p.id}
              org={p.org.name}
              title={p.event.title}
              when={part(p.event.starts_at, { weekday: 'short', month: 'short', day: 'numeric' })}
              hours={p.hours}
            />
          ))}
        </div>
      </div>

      <div className={s.side}>
        {upNextView && <NextUpCard next={upNextView} />}
        {!hasLoops && <EmptyLoops />}
        <RecentShifts shifts={shifts} total={live.length} />
      </div>

      <section className={`${s.section} ${s.wide}`} aria-labelledby="orgs-title">
        <div className={s.sectionHead}>
          <h2 id="orgs-title" className={s.h2}>
            Your organizations
          </h2>
          {records.length > 0 && (
            <span className="row" style={{ gap: 16 }}>
              <Link href="/me/transcript" className={s.headLink}>
                Transcript
              </Link>
              <Link href="/me/journey" className={s.headLink}>
                Journey
              </Link>
            </span>
          )}
        </div>
        {records.length ? (
          <>
            <OrgFolders folders={orgFolders} />
            <Link href="/discover" className={s.newRow}>
              <span className={s.newIcon} aria-hidden>
                <Icon name="plus" size={16} />
              </span>
              <span className={s.newText}>
                <b>Serve somewhere new</b>
                <span>Find an upcoming event on Discover</span>
              </span>
              <Icon name="chevron-right" size={16} className={s.nextChev} />
            </Link>
          </>
        ) : (
          <div className="card">
            <EmptyState
              icon="leaf"
              title="Your first record starts at your next event"
              hint="Check in when you arrive. Once the organization confirms your hours, the record lands here."
            />
          </div>
        )}
      </section>

      {applications.length > 0 && (
        <section className={`${s.section} ${s.wide}`} aria-labelledby="apps-title">
          <div className={s.sectionHead}>
            <h2 id="apps-title" className={s.h2}>
              Where you applied
            </h2>
            <Link href="/opportunities" className={s.headLink}>
              Opportunities <Icon name="arrow-right" size={16} />
            </Link>
          </div>
          <div className="card" style={{ display: 'grid', gap: 0, padding: 0 }}>
            {applications.map((ap, i) => (
              <div key={ap.id} style={{ display: 'grid', gap: 8, padding: '16px 16px', borderTop: i ? '1px solid var(--line)' : 0 }}>
                <span>
                  <Link href={`/opportunities/${ap.slug}`} style={{ color: 'var(--ink)', fontWeight: 600 }}>
                    {ap.title}
                  </Link>
                  <span style={{ color: 'var(--ink-3)' }}> · {ap.org_name}</span>
                </span>
                {ap.skills.length > 0 && (
                  <span className="row wrap" style={{ gap: 8 }}>
                    {ap.skills.map((k) => (
                      <span key={k} className="tag">
                        {k}
                      </span>
                    ))}
                  </span>
                )}
                <ApplyTracker compact slug={ap.slug} orgName={ap.org_name} signedIn initial={{ id: ap.id, status: ap.status, applied_at: ap.applied_at }} />
              </div>
            ))}
          </div>
          <p style={{ fontSize: 14, color: 'var(--ink-3)' }}>
            These are your own notes. The organizations don’t report back to SycaMore, so none of this counts as verified hours.
          </p>
        </section>
      )}

      <PeakMoment records={verified} />
    </Stagger>
  );
}

export const instant = false;
