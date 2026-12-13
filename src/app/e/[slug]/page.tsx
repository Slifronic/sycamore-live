import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { eventLinks, publicEvent } from '@/lib/event-public';
import { osmLink } from '@/lib/place-links';
import { fmtTime, requestNow } from '@/lib/format';
import { ShareButton } from '@/components/events/ShareButton';
import { Illustration } from '@/components/art/Illustration';
import { PublicFrame } from '@/components/site/PublicFrame';
import { checkinState, currentVolunteer } from '@/lib/vol-data';
import { goingCounts, savedState } from '@/app/(vol)/discover/going';
import { crewGoingTo } from '@/lib/crew';
import { sceneForActivity } from '@/app/(vol)/discover/scene';
import { StaticMap } from './StaticMap';
import { ActionBar } from './ActionBar';
import s from './event-page.module.css';
import { clip } from '@/components/site/meta';

// Public event page: the one link a coordinator drops in a group chat.
// What, when, where (map and one-tap directions), add to calendar, what to
// bring, and how check-in works. No sign-in; the check-in code is not shown.

const longDay = (d: Date) => new Date(d).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles', weekday: 'long', month: 'long', day: 'numeric' });
// The date block on the poster: "Sat" / "19" / "Dec", in Pacific time like the rest of the page.
const dateBlock = (d: Date) => {
  const part = (o: Intl.DateTimeFormatOptions) => new Date(d).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles', ...o });
  return { dow: part({ weekday: 'short' }), dom: part({ day: 'numeric' }), mon: part({ month: 'short' }) };
};

export async function generateMetadata({ params }: PageProps<'/e/[slug]'>): Promise<Metadata> {
  const e = await publicEvent((await params).slug);
  if (!e) return { title: 'Event not found', robots: { index: false, follow: false } };
  const when = `${longDay(e.starts_at)}, ${fmtTime(e.starts_at)} to ${fmtTime(e.ends_at)}`;
  const base = `${when}${e.place_name ?? e.location ? ` at ${e.place_name ?? e.location}` : ''}. Hosted by ${e.org_name}.`;
  const more = ' Directions, calendar links and how check-in works.';
  const description = clip(base.length + more.length <= 155 ? base + more : base);
  // Shared by link in group chats; kept out of search results.
  return {
    title: `${e.title} · ${e.org_name}`,
    description,
    openGraph: { title: e.title, description: `${when} · ${e.org_name}` },
    twitter: { card: 'summary_large_image', title: e.title, description: `${when} · ${e.org_name}` },
    robots: { index: false },
  };
}

export default async function PublicEventPage({ params }: PageProps<'/e/[slug]'>) {
  await connection();
  const e = await publicEvent((await params).slug);
  if (!e) notFound();
  const l = eventLinks(e);
  const ended = new Date(e.ends_at).getTime() < requestNow();
  const live = !ended && new Date(e.starts_at).getTime() <= requestNow();
  const pin = e.place_lat != null && e.place_lng != null;
  const phase = checkinState(e, requestNow());
  const verified = phase === 'verified';
  const checkinOpen = !ended && phase === 'open';

  // Signed in or not: the going count is public (a number only); your own save is yours.
  const vol = await currentVolunteer();
  const [going, mine, crew] = await Promise.all([goingCounts([e.id]), vol ? savedState(vol.id, e.id) : null, vol ? crewGoingTo(e.id, vol.id) : Promise.resolve([] as string[])]);
  const goingN = going[e.id] ?? 0;
  // Up to three opted-in crew first names, shown only to a signed-in volunteer.
  const crewNames = crew.slice(0, 3);
  const crewLine = crewNames.length === 0 ? null : crewNames.length === 1 ? `${crewNames[0]} is going` : `${crewNames.slice(0, -1).join(', ')} and ${crewNames.at(-1)} are going`;
  const day = dateBlock(e.starts_at);
  const scene = sceneForActivity(e.activity);

  return (
    <PublicFrame>
    <div className={s.page}>
      <header className={s.poster}>
        {/* The activity's scene, inside the poster beside the date (phone) or along the right side (wider). Decorative. */}
        <div className={s.posterArt} aria-hidden>
          <Illustration name={scene} alt="" width={300} priority />
        </div>
        <div className={s.dateBlock}>
          <span className={s.dow}>{day.dow}</span>
          <span className={s.dom}>{day.dom}</span>
          <span className={s.mon}>{day.mon}</span>
        </div>
        <div className={s.text}>
          <p className={s.org}>{e.org_name}</p>
          <h1 className={s.title}>{e.title}</h1>
          <p className={s.when}>
            <span className="sr-only">{longDay(e.starts_at)}, </span>
            {fmtTime(e.starts_at)} to {fmtTime(e.ends_at)}
          </p>
          {(e.place_name ?? e.location) && <p className={s.place}>{e.place_name ?? e.location}</p>}
        </div>
        {/* The primary action: in the poster on a wide screen, a sticky bar at the bottom of a phone (see ActionBar's CSS). */}
        {!verified && !ended && (
          <ActionBar
            key={e.id}
            slug={e.public_slug}
            eventId={e.id}
            title={e.title}
            signedIn={!!vol}
            initialOn={!!mine?.on}
            firstSave={!!mine && mine.total === 0}
            checkinOpen={checkinOpen}
          />
        )}
        <div className={s.meta}>
          {e.tags.map((t) => (
            <span key={t.id} className={`tag tag-${t.color}`}>
              {t.name}
            </span>
          ))}
        </div>
        {/* Nobody yet: one quiet line in the poster, under the action it explains. */}
        {goingN === 0 && !crewLine && !ended && <p className={s.goingNone}>No one has said they’re going yet.</p>}
      </header>

      {goingN === 0 && !crewLine ? null : (
        <section className={`card ${s.goingCard}`} aria-label="Who is going">
          <p className={s.goingCount}>{goingN === 0 ? 'No one has said they’re going yet' : <><strong>{goingN}</strong> going</>}</p>
          {crewLine && <p className={s.crew}>{crewLine}</p>}
        </section>
      )}

      {ended ? (
        <p className="notice notice-green">This event has ended. Thank you to everyone who came{e.attested_at ? '; hours are verified and on everyone’s records.' : '.'}</p>
      ) : live ? (
        <p className="notice notice-green">
          <strong>Happening now.</strong> Scan the QR code at the sign-in table when you arrive.
        </p>
      ) : null}

      {(pin || l.location) && (
        <section className={`card ${s.where}`} aria-labelledby="where">
          {pin && <StaticMap lat={e.place_lat!} lng={e.place_lng!} label={e.place_name ?? e.location ?? 'the meeting point'} href={osmLink(e.place_lat!, e.place_lng!)} />}
          <div className={s.whereBody}>
            <h2 id="where" className={s.h2}>
              {e.place_name ?? e.location}
            </h2>
            {e.place_address && e.place_address !== e.place_name && <p className="muted">{e.place_address}</p>}
            <div className="row wrap" style={{ gap: 8 }}>
              {l.directions && (
                <a className="btn" href={l.directions} target="_blank" rel="noopener">
                  Directions (Google Maps)
                </a>
              )}
              {l.apple && (
                <a className="btn" href={l.apple} target="_blank" rel="noopener">
                  Apple Maps
                </a>
              )}
              {pin && (
                <a className={s.textLink} href={osmLink(e.place_lat!, e.place_lng!)} target="_blank" rel="noopener">
                  Larger map
                </a>
              )}
            </div>
          </div>
        </section>
      )}

      {!ended && (
        <section className={s.cal} aria-labelledby="cal">
          <h2 id="cal" className={s.h2}>
            Add it to your calendar
          </h2>
          <div className="row wrap" style={{ gap: 8 }}>
            <a className="btn" href={l.google} target="_blank" rel="noopener">
              Google Calendar
            </a>
            <a className="btn" href={l.ics}>
              Apple / iPhone
            </a>
            <a className="btn" href={l.outlook} target="_blank" rel="noopener">
              Outlook
            </a>
            <a className={s.textLink} href={l.ics}>
              Download .ics
            </a>
          </div>
        </section>
      )}

      {(e.volunteer_notes || e.goal_text) && (
        <section className={s.notes} aria-labelledby="know">
          <h2 id="know" className={s.h2}>
            Good to know
          </h2>
          {e.volunteer_notes && <p className={s.noteText}>{e.volunteer_notes}</p>}
          {e.goal_text && (
            <p>
              <strong>The goal:</strong> {e.goal_text}
            </p>
          )}
        </section>
      )}

      <section className={`card ${s.hours}`} aria-labelledby="hours">
        <h2 id="hours" className={s.h2}>
          Your hours count
        </h2>
        <p>
          {/* The organizer's own notes often explain sign-in already; don't say it twice. */}
          {!/\b(scan|qr|sign[- ]in)\b/i.test(e.volunteer_notes ?? '') && 'When you arrive, scan the QR code at the sign-in table with your phone camera, and scan out when you leave. '}
          {e.org_name} confirms the hours after the event, and you get a record anyone can check, for school, scholarships or applications.
        </p>
      </section>

      <footer className={s.foot}>
        <div className={s.footRow}>
          <p className="small muted">
            Questions? Call {e.org_name} at <a href={`tel:${e.org_phone.replace(/[^\d+]/g, '')}`}>{e.org_phone}</a> or write to <a href={`mailto:${e.org_email}`}>{e.org_email}</a>.
          </p>
          <ShareButton url={l.page} title={e.title} text={`${e.title} · ${longDay(e.starts_at)}, ${fmtTime(e.starts_at)}`} />
        </div>
      </footer>
    </div>
    </PublicFrame>
  );
}

export const instant = false;
