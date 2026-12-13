import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireOrg } from '@/lib/session';
import { getEvent, getRoster } from '@/lib/org-data';
import { loadOrgInsights } from '@/lib/insights';
import { ago, fmtDay, requestNow } from '@/lib/format';
import { PageHeader } from '@/components/PageHeader';
import { Icon } from '@/components/shell/icons';
import { Stagger } from '@/components/motion/Stagger';
import { Illustration } from '@/components/art/Illustration';
import { sql } from '@/lib/db';
import { FocusOnMount } from './FocusOnMount';
import { VerifyConsole } from './VerifyConsole';
import s from './verify.module.css';
import { orgEventMeta } from '@/lib/page-meta';

export async function generateMetadata({ params }: PageProps<'/org/events/[id]/verify'>) {
  const { id } = await params;
  return orgEventMeta(id, (t) => ({ title: `Verify ${t}`, description: `Check the hours for ${t}, fill in anyone who didn’t scan out, and verify & close to issue every record.` }), { title: 'Verify hours', description: 'Check the hours, fill in anyone who didn’t scan out, and verify & close to issue every record.' });
}

export default async function VerifyPage({ params, searchParams }: PageProps<'/org/events/[id]/verify'>) {
  const { id } = await params;
  const org = await requireOrg(`/org/events/${id}/verify`);
  const event = await getEvent(org.id, id);
  if (!event) notFound();
  const roster = await getRoster(id);

  if (event.attested_at) {
    // Shown right after Verify & close (and on any later visit). `from` is the
    // org's verified hours before this verify, so the screen can say what changed.
    const ins = await loadOrgInsights(org.id);
    const issued = roster.filter((r) => r.status === 'attested').length;
    const fromParam = (await searchParams).from;
    const fromRaw = typeof fromParam === 'string' && fromParam !== '' ? Number(fromParam) : NaN;
    const from = Number.isFinite(fromRaw) && fromRaw >= 0 ? fromRaw : null;
    const added = from != null ? Math.round((ins.totals.verifiedHours - from) * 100) / 100 : 0;
    const t = ins.totals;
    // The next event still waiting to be verified (oldest first), and how many are waiting.
    const [waitingRow] = (await sql`
      select id, title, count(*) over () as waiting from event
      where org_id = ${org.id} and id <> ${id} and not is_practice and attested_at is null and ends_at < now()
      order by ends_at asc limit 1
    `) as unknown as { id: string; title: string; waiting: string }[];
    const waiting = waitingRow ? { id: waitingRow.id, title: waitingRow.title, count: Number(waitingRow.waiting) } : null;
    return (
      <Stagger className={s.doneWrap}>
        <section className={s.doneHead}>
          <div className={s.seal}>
            <Illustration name="seal" alt="Verified seal" width={144} priority />
          </div>
          <p className={s.doneEyebrow}>{event.title}</p>
          <h1 id="done-title" tabIndex={-1} className={s.doneTitle}>
            {issued} {issued === 1 ? 'record' : 'records'} issued
          </h1>
          <FocusOnMount id="done-title" />
          <p className={s.doneLede}>
            {event.is_practice
              ? 'That’s the whole loop. On a real event, every volunteer could now share their record from their phone.'
              : 'Volunteers now see these hours on their own record, and can share it from their phone.'}
          </p>
          {waiting && (
            <p className={s.doneWaiting}>
              {waiting.count} more {waiting.count === 1 ? 'event is' : 'events are'} waiting to be verified.
            </p>
          )}
        </section>
        {!event.is_practice && (
          <dl className={s.stats}>
            <div className={s.stat}>
              <dt className={s.statLabel}>Verified hours</dt>
              <dd className={s.statValue}>
                {t.verifiedHours.toLocaleString(undefined, { maximumFractionDigits: 1 })}
                <span className={s.statUnit}>hrs</span>
              </dd>
              <dd className={s.statFoot}>{added > 0 ? `+${added.toLocaleString()} added just now` : `${t.attendances.toLocaleString()} attendances`}</dd>
            </div>
            <div className={s.stat}>
              <dt className={s.statLabel}>Unique volunteers</dt>
              <dd className={s.statValue}>{t.uniqueVolunteers.toLocaleString()}</dd>
              <dd className={s.statFoot}>people with an attested record</dd>
            </div>
            <div className={s.stat}>
              <dt className={s.statLabel}>Verified within 24h</dt>
              <dd className={s.statValue}>
                {t.verifiedWithin24h.toLocaleString()}
                <span className={s.statUnit}>of {t.verifiedEvents.toLocaleString()}</span>
              </dd>
              <dd className={s.statFoot}>events, timed from their end</dd>
            </div>
          </dl>
        )}
        <div className={s.doneActions}>
          {waiting ? (
            <>
              <Link className="btn btn-primary" href={`/org/events/${waiting.id}/verify`}>
                Verify the next event
              </Link>
              <Link className="btn" href="/org/events">
                Back to events
              </Link>
            </>
          ) : (
            <>
              <Link className="btn btn-primary" href="/org/events">
                Back to events
              </Link>
              <Link className="btn" href={`/org/events/${id}/story`}>
                Tell the story
              </Link>
            </>
          )}
          <details className={s.more}>
            <summary>More</summary>
            <div className={s.moreList}>
              {waiting && (
                <Link className={s.quietLink} href={`/org/events/${id}/story`}>
                  Tell the story
                </Link>
              )}
              <Link className={s.quietLink} href="/org/reports">
                Funder report
              </Link>
              {ins.badgeReady.length > 0 && (
                <Link className={s.quietLink} href="/org/badges">
                  Sign {ins.badgeReady.length} {ins.badgeReady.length === 1 ? 'badge' : 'badges'}
                </Link>
              )}
            </div>
          </details>
        </div>
      </Stagger>
    );
  }

  const before = (await loadOrgInsights(org.id)).totals.verifiedHours;

  return (
    <div className="page" style={{ gap: 16 }}>
      <PageHeader
        eyebrow={
          <span className="row wrap" style={{ gap: 8 }}>
            <span className="chip chip-amber" style={{ letterSpacing: 0, textTransform: 'none' }}>
              <Icon name="clock" size={14} strokeWidth={2} /> Needs verification
            </span>
            <span style={{ whiteSpace: 'nowrap' }}>
              <Link href={`/org/events/${id}`}>{fmtDay(event.starts_at)}</Link>
              {new Date(event.ends_at).getTime() < requestNow() ? ` · ended ${ago(event.ends_at)}` : null}
            </span>
          </span>
        }
        title={`Verify ${event.title}`}
        lede={`${roster.length} people. Hours come from the scans; check them, answer the goal, verify.`}
      />
      <VerifyConsole eventId={id} before={before} goalText={event.goal_text} signer={`${org.coordinator_name}, ${org.name}`} coordinator={org.coordinator_name} endsAt={new Date(event.ends_at).toISOString()} initial={JSON.parse(JSON.stringify(roster))} />
    </div>
  );
}

export const instant = false;
