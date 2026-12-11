import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireOrg } from '@/lib/session';
import { sql } from '@/lib/db';
import { isUuid } from '@/lib/ids';
import { hoursTotal, fmtHours } from '@/lib/hours';
import { loadOrgInsights } from '@/lib/insights';
import { BADGES, badgeByKey, type BadgeKey } from '@/lib/badges';
import { ACTIVITY_LABEL, ROLE_LABEL, type Activity, type AttendanceStatus, type Role } from '@/lib/types';
import { ago, fmtDay, initials, lastCame, requestNow } from '@/lib/format';
import { inviteBack, milestoneThanks, sayThanks } from '@/lib/mailto';
import { isMinor, MINOR_MESSAGES_OFF } from '@/lib/minors';
import { volunteerMeta } from '@/lib/page-meta';
import { computeMilestones, computeSkills, nextMilestones, reachedMilestones, type Attended } from '@/lib/milestones';
import { MilestoneList, SkillList } from '@/components/milestones/Counted';
import { Chip } from '@/components/ui/Chip';
import { Icon } from '@/components/shell/icons';
import s from './profile.module.css';

export async function generateMetadata({ params }: PageProps<'/org/volunteers/[id]'>) {
  return volunteerMeta((await params).id);
}

type Row = {
  event_id: string;
  title: string;
  starts_at: Date;
  ends_at: Date;
  activity: Activity;
  role: Role;
  status: AttendanceStatus;
  hours_captured: number;
  hours_adjusted: number | null;
  adjustment_reason: string | null;
  standout: boolean;
  method: string;
  attested_at: Date | null;
};

// One label per state. An unverified row is "Here now" while its event runs
// and "Needs verifying" once it has ended, matching the banner above.
const statusLine = (r: { status: AttendanceStatus; ends_at: Date }, now: number) =>
  r.status === 'attested'
    ? 'Verified'
    : r.status === 'no_show'
      ? 'Marked absent'
      : +new Date(r.ends_at) <= now
        ? 'Needs verifying'
        : r.status === 'checked_out'
          ? 'Checked out'
          : 'Here now';

// One volunteer, as this organization knows them: contact, totals, every event
// with you, badges and milestones. Scoped to the signed-in organization: a
// volunteer who never came to one of its events is a 404, and nothing another
// organization recorded is read.
export default async function VolunteerProfile({ params }: PageProps<'/org/volunteers/[id]'>) {
  const { id } = await params;
  const org = await requireOrg(`/org/volunteers/${id}`);
  if (!isUuid(id)) notFound();
  const rows = (await sql`
    select e.id as event_id, e.title, e.starts_at, e.ends_at, e.activity, a.role, a.status, a.hours_captured, a.hours_adjusted,
           a.adjustment_reason, a.standout, a.method, a.attested_at
    from attendance a join event e on e.id = a.event_id
    where a.volunteer_id = ${id} and e.org_id = ${org.id} and not e.is_practice
    order by e.starts_at desc`) as unknown as Row[];
  if (rows.length === 0) notFound();
  const [vol] = (await sql`select id, name, email, created_at from volunteer where id = ${id}`) as unknown as { id: string; name: string; email: string; created_at: Date }[];
  if (!vol) notFound();

  const now = requestNow();
  const [ins, minor, unread, awards] = await Promise.all([
    loadOrgInsights(org.id),
    isMinor(id),
    sql`select count(*)::int as n from message where org_id = ${org.id} and volunteer_id = ${id} and direction = 'in' and read_at is null` as unknown as Promise<{ n: number }[]>,
    sql`select badge, evidence_note, signed_at from badge_award where org_id = ${org.id} and volunteer_id = ${id} order by signed_at desc` as unknown as Promise<
      { badge: BadgeKey; evidence_note: string | null; signed_at: Date }[]
    >,
  ]);
  const summary = ins.volunteers.find((v) => v.volunteer_id === id);
  const verified = rows.filter((r) => r.status === 'attested');
  const total = verified.reduce((n, r) => n + hoursTotal(r), 0);
  const standouts = verified.filter((r) => r.standout).length;
  const first = verified.length ? verified[verified.length - 1].starts_at : rows[rows.length - 1].starts_at;
  const last = verified.length ? verified[0].starts_at : null;
  const next = ins.events.find((e) => !e.is_practice && new Date(e.starts_at).getTime() > now && !e.attested_at);

  const earned = new Set(awards.map((a) => a.badge));
  const ready = summary?.badgesReady ?? [];
  const inProgress = BADGES.filter((b) => !earned.has(b.key) && !ready.includes(b.key) && summary).map((b) => ({ b, p: b.progress(summary!.stats) })).filter((x) => x.p > 0);

  // Counted from this organization's verified rows only, like the hour letter.
  const attended: Attended[] = verified.map((r) => ({
    org_id: org.id, org_name: org.name, starts_at: r.starts_at, role: r.role, activity: r.activity, hours: hoursTotal(r), status: 'attested', is_practice: false,
  }));
  const milestones = computeMilestones(attended, { orgId: org.id });
  const skills = computeSkills(attended, { orgId: org.id });

  const nudge =
    summary?.milestone
      ? { label: 'Thank them', href: milestoneThanks(org, vol.name, vol.email, summary.milestone.hours, next) }
      : summary?.status === 'away'
        ? { label: 'Invite back', href: inviteBack(org, vol.name, vol.email, next) }
        : summary?.status === 'new'
          ? { label: 'Say thanks', href: sayThanks(org, vol.name, vol.email, next) }
          : null;
  const fact = last ? lastCame(last, new Date(now)).replace('Last came', 'Last verified visit') : 'No verified events yet';
  // Events that ended but aren't verified yet: the one thing on this page that needs the coordinator.
  const waiting = rows.filter((r) => (r.status === 'checked_out' || r.status === 'checked_in') && +new Date(r.ends_at) <= now);

  // Verified hours per month for the last 12 months (Pacific time), oldest first.
  const monthKey = (d: Date | number) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit' });
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now);
    d.setUTCDate(15);
    d.setUTCMonth(d.getUTCMonth() - (11 - i));
    return { key: monthKey(d), label: d.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'narrow' }), name: d.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', year: 'numeric' }), hours: 0 };
  });
  for (const r of verified) {
    const m = months.find((x) => x.key === monthKey(r.starts_at));
    if (m) m.hours += hoursTotal(r);
  }
  const peak = Math.max(1, ...months.map((m) => m.hours));
  const yearNow = monthKey(now).slice(0, 4);
  const thisYear = verified.filter((r) => monthKey(r.starts_at).startsWith(yearNow)).reduce((n, r) => n + hoursTotal(r), 0);

  return (
    <div className={`page ${s.page}`}>
      <nav aria-label="Breadcrumb" className={s.crumbs}>
        <Link href="/org/volunteers">Volunteers</Link>
        <Icon name="chevron-right" size={14} />
        <span aria-current="page">{vol.name}</span>
      </nav>

      <header className={s.head}>
        <span className={s.mono} aria-hidden>
          {initials(vol.name)}
        </span>
        <div className={s.headText}>
          <h1 className={s.name}>{vol.name}</h1>
          <p className={s.meta}>
            <span>{summary ? ROLE_LABEL[summary.topRole] : 'Volunteer'}</span>
            <span className={s.dot} aria-hidden>
              ·
            </span>
            <span>{fact}</span>
            {minor && (
              <>
                <span className={s.dot} aria-hidden>
                  ·
                </span>
                <span>Under 18</span>
              </>
            )}
          </p>
          <p className={s.contact}>
            <a href={`mailto:${vol.email}`}>{vol.email}</a>
          </p>
        </div>
        <div className={s.actions}>
          {minor ? (
            <span className={`btn ${s.off}`} aria-disabled="true" title={MINOR_MESSAGES_OFF}>
              <Icon name="message" size={16} /> Messages off
            </span>
          ) : (
            <Link className={`btn ${waiting.length ? "" : "btn-primary"}`} href={`/org/messages?v=${id}`}>
              <Icon name="message" size={16} /> Message{unread[0]?.n ? ` (${unread[0].n} new)` : ''}
            </Link>
          )}
          {nudge && (
            <a className="btn" href={nudge.href}>
              {nudge.label}
            </a>
          )}
          {verified.length > 0 && (
            <Link className="btn btn-quiet" href={`/org/volunteers/${id}/letter`}>
              <Icon name="report" size={16} /> Hour letter
            </Link>
          )}
        </div>
      </header>

      {minor && <p className={s.note}>{MINOR_MESSAGES_OFF} They still get your announcements and their record.</p>}

      {waiting.length > 0 && (
        <div className={s.needs} role="status">
          <Icon name="clock" size={20} />
          <p className={s.needsText}>
            <strong>
              {waiting.length === 1 ? '1 event waiting for you to verify' : `${waiting.length} events waiting for you to verify`}
            </strong>
            <span>
              {waiting[0].title} · {fmtDay(waiting[0].starts_at)}
            </span>
          </p>
          <Link className="btn btn-primary btn-sm" href={`/org/events/${waiting[0].event_id}/verify`}>
            Verify hours
          </Link>
        </div>
      )}

      <dl className={s.kpis}>
        <div>
          <dt>Verified hours</dt>
          <dd className="figure">{fmtHours(total)}</dd>
          {thisYear !== total && <dd className={s.kpiSub}>{fmtHours(thisYear)} in {yearNow}</dd>}
        </div>
        <div>
          <dt>Verified events</dt>
          <dd className="figure">{verified.length}</dd>
        </div>
        <div>
          <dt>Standout stars</dt>
          <dd className="figure">{standouts}</dd>
        </div>
        <div>
          <dt>With you since</dt>
          <dd className={`figure ${s.since}`}>{new Date(first).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles', month: 'short', year: 'numeric' })}</dd>
        </div>
      </dl>

      <div className={s.cols}>
        <section className={`card ${s.timeline}`} aria-labelledby="h-events">
          <div className="card-head">
            <h2 id="h-events" className={s.h2}>
              Events with you
            </h2>
            <span className="small muted">
              {rows.length === 1 ? '1 event' : `${rows.length} events`}
              {waiting.length > 0 && ` · ${waiting.length} waiting`}
            </span>
          </div>
          <ol className={s.events}>
            {rows.map((r) => {
              const h = hoursTotal(r);
              const adjusted = r.hours_adjusted != null && Number(r.hours_adjusted) !== Number(r.hours_captured);
              return (
                <li key={r.event_id} className={s.event}>
                  <span className={s.when}>
                    <span className={s.day}>{new Date(r.starts_at).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles', day: 'numeric' })}</span>
                    <span className={s.mon}>{new Date(r.starts_at).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles', month: 'short', year: '2-digit' })}</span>
                  </span>
                  <span className={s.what}>
                    <Link href={`/org/events/${r.event_id}`} className={s.title}>
                      {r.title}
                    </Link>
                    <span className={s.detail}>
                      {ROLE_LABEL[r.role]} · {ACTIVITY_LABEL[r.activity]}
                      {r.standout && (
                        <span className={s.star}>
                          {' '}
                          · <Icon name="star" size={14} /> Standout
                        </span>
                      )}
                    </span>
                    {adjusted && r.adjustment_reason && <span className={s.reason}>Changed from {fmtHours(Number(r.hours_captured))} hrs: {r.adjustment_reason}</span>}
                  </span>
                  <span className={s.side}>
                    {r.status === 'attested' ? (
                      <>
                        <strong className={s.h}>
                          {fmtHours(h)}
                          <span className={s.unit}> hrs</span>
                        </strong>
                        <span className={s.verified}>
                          <Icon name="check" size={14} /> Verified
                        </span>
                      </>
                    ) : (
                      <Chip tone={r.status === 'no_show' || statusLine(r, now) === 'Checked out' ? 'ink' : statusLine(r, now) === 'Here now' ? 'green' : 'amber'} className={s.chip}>
                        {statusLine(r, now)}
                      </Chip>
                    )}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>

        <aside className={s.rail}>
          <section className="card card-pad" aria-labelledby="h-months">
            <h2 id="h-months" className={s.h2}>
              Hours by month
            </h2>
            <ol className={s.months} aria-label="Verified hours in each of the last 12 months">
              {months.map((m) => (
                <li key={m.key} className={s.month} title={`${m.name}: ${fmtHours(m.hours)} hrs`}>
                  <span className={s.monthVal} aria-hidden>
                    {m.hours > 0 ? fmtHours(m.hours) : ''}
                  </span>
                  <span className={s.monthBar} data-on={m.hours > 0 || undefined} style={{ height: `${Math.max(4, (m.hours / peak) * 40)}px` }} />
                  <span className={s.monthLabel} aria-hidden>
                    {m.label}
                  </span>
                  <span className="sr-only">
                    {m.name}: {fmtHours(m.hours)} hours
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <section className="card card-pad" aria-labelledby="h-badges">
            <h2 id="h-badges" className={s.h2}>
              Badges
            </h2>
            {awards.length + ready.length + inProgress.length === 0 ? (
              <p className="small muted">No badge progress yet. Badges count verified events and hours with you.</p>
            ) : (
              <ul className={s.badges}>
                {ready.map((k) => (
                  <li key={k} className={s.badge}>
                    <span className={s.badgeName}>{badgeByKey[k].name}</span>
                    <Link href="/org/badges" className={`chip chip-amber ${s.chipLink}`}>
                      Ready to sign
                    </Link>
                  </li>
                ))}
                {awards.map((a) => (
                  <li key={a.badge} className={s.badge}>
                    <span className={s.badgeName}>{badgeByKey[a.badge].name}</span>
                    <span className={s.signed}>Signed {ago(a.signed_at, new Date(now))}</span>
                  </li>
                ))}
                {inProgress.map(({ b, p }) => {
                  const pct = Math.min(99, Math.round(p * 100));
                  return (
                    <li key={b.key} className={s.badgeProg}>
                      <span className={s.badge}>
                        <span className={s.badgeName}>{b.name}</span>
                        <span className={s.signed}>{pct}%</span>
                      </span>
                      <span className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={`${b.name}: ${pct}% of the way`}>
                        <span style={{ width: `${pct}%` }} />
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="card card-pad" aria-labelledby="h-milestones">
            <h2 id="h-milestones" className={s.h2}>
              Milestones
            </h2>
            <MilestoneList reached={reachedMilestones(milestones)} next={nextMilestones(milestones).slice(0, 2)} empty="Milestones start counting at the first verified event." />
          </section>

          <section className="card card-pad" aria-labelledby="h-skills">
            <h2 id="h-skills" className={s.h2}>
              Skills practiced
            </h2>
            <SkillList lines={skills} byOrg={false} empty="Skills appear after a verified event." />
          </section>

          <p className={s.footnote}>
            Joined SycaMore {fmtDay(vol.created_at)}. Everything here comes from check-ins and your sign-off; nothing on this page was typed in.
          </p>
        </aside>
      </div>
    </div>
  );
}

export const instant = false;
