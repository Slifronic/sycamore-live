import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { SiteShell } from '@/components/site/SiteShell';
import { FAQ, FaqList, type QA } from '@/components/site/Faq';
import { featuredRecord } from '@/components/site/featured-record';
import { journeyFacts } from '@/components/site/journey-data';
import { OG_IMAGE } from '@/components/site/meta';
import { PLANS, PRICING_NOTE } from '@/components/site/pricing-data';
import { BarkHero } from '@/components/site/bark/BarkHero';
import { BarkBand } from '@/components/site/bark/BarkBand';
import { Count } from '@/components/site/bark/Count';
import { RecordMarquee, type Tile } from '@/components/site/bark/RecordMarquee';
import { TrustRecords } from '@/components/site/bark/TrustRecords';
import { VerifyFrame } from '@/components/site/bark/VerifyFrame';
import { BarkSeal, LinkIcon, LockIcon, PointerIcon, SampleQr, Tick } from '@/components/site/bark/art';
import { fmtHours } from '@/lib/hours';
import { appUrlOr } from '@/lib/app-url';
import h from '@/components/site/bark/home.module.css';

// The public home page: "Peel back the claim, find the proof." The hero is a
// field of sycamore bark over the signed record (BarkHero); every other motion
// on the page is a smaller echo of it. The hero record is the real featured
// record when the database answers; the roster, phone, trust records and
// marquee are sample data with made-up names, and each says so.

const TITLE = 'SycaMore Live · Volunteer hours anyone can check';
const DESCRIPTION =
  'Volunteers scan in and out at the event, the organization confirms the hours in about two minutes, and every record gets a link anyone can check.';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: { title: TITLE, description: DESCRIPTION, url: '/', type: 'website', siteName: 'SycaMore Live', locale: 'en_US', images: [OG_IMAGE] },
};

export const viewport: Viewport = { themeColor: '#f1ecdf', colorScheme: 'light' };

const PROD_ORIGIN = 'https://sycamore-live.vercel.app';

const HOME_QS = ['app', 'forgot', 'inflate', 'minors', 'after', 'location'];
const homeFaq = HOME_QS.map((id) => FAQ.find((q) => q.id === id)).filter((q): q is QA => q !== undefined);

/** Product rules, not customer numbers (there are none yet). */
const RULES = [
  { value: 2, suffix: 'h', label: 'check-in window either side of an event' },
  { value: 0, suffix: 'h', label: 'typed by volunteers: hours come from the scans' },
  { value: 1, suffix: 'link', label: 'to check a record, no account needed' },
];

type Row = { initials: string; name: string; in: string; out: string; hours: string };
const ROSTER: Row[] = [
  { initials: 'MQ', name: 'Marisol Quintero', in: '8:52 AM', out: '12:04 PM', hours: '3.0' },
  { initials: 'HK', name: 'Hana Kobayashi-Reyes', in: '8:57 AM', out: '12:01 PM', hours: '3.0' },
  { initials: 'TE', name: 'Tomás Echeverría', in: '9:03 AM', out: '12:02 PM', hours: '3.0' },
  { initials: 'PR', name: 'Priya Raman', in: '9:05 AM', out: '11:31 AM', hours: '2.4' },
  { initials: 'JF', name: 'Jonah Feldstein', in: '9:06 AM', out: '12:05 PM', hours: '2.9' },
  { initials: 'AB', name: 'Aaliyah Brooks', in: '9:11 AM', out: '12:03 PM', hours: '2.8' },
  { initials: 'WZ', name: 'Wen Li Zhou', in: '9:14 AM', out: '12:00 PM', hours: '2.8' },
];

const TILES: [Tile[], Tile[]] = [
  [
    { name: 'Marisol Quintero', org: 'Riverside Restoration Crew', event: 'Creek cleanup', hours: '3.0' },
    { name: 'Kofi Mensah-Hart', org: 'Second Harvest Pantry, Eastside', event: 'Sort shift', hours: '4.0' },
    { name: 'Ines Haddad', org: 'Northgate Library Friends', event: 'Book sale setup', hours: '2.5' },
    { name: 'Jonah Feldstein', org: 'Riverside Restoration Crew', event: 'Trail mulch day', hours: '2.0', revoked: true },
    { name: 'Lucia Varga', org: 'Alder Street Animal Rescue', event: 'Kennel morning', hours: '2.0' },
    { name: 'Ana Lobo', org: 'Westbrook Youth Soccer', event: 'Field day', hours: '3.5' },
    { name: 'Priya Raman', org: 'Riverside Restoration Crew', event: 'Creek cleanup', hours: '2.4' },
  ],
  [
    { name: 'Hana Kobayashi-Reyes', org: 'Riverside Restoration Crew', event: 'Creek cleanup', hours: '3.0' },
    { name: 'Sam Oyelaran', org: 'Calle Verde Community Garden', event: 'Bed build', hours: '3.0' },
    { name: 'Rosa Delgado-Imam', org: 'Second Harvest Pantry, Eastside', event: 'Holiday boxes', hours: '4.5' },
    { name: 'Mateo Ilić', org: 'Northgate Library Friends', event: 'Reading buddies', hours: '1.5' },
    { name: 'Noor Abadi', org: 'Alder Street Animal Rescue', event: 'Adoption day', hours: '5.0' },
    { name: 'Wen Li Zhou', org: 'Riverside Restoration Crew', event: 'Creek cleanup', hours: '2.8' },
    { name: 'Dev Ramaswamy', org: 'Riverside Restoration Crew', event: 'Creek cleanup', hours: '3.0' },
  ],
];

/** Hours as the roster shows them: one decimal for whole hours (3.0), the exact value otherwise. */
const hrs = (n: number) => (Number.isInteger(n) ? n.toFixed(1) : fmtHours(n));

const short = (name: string) => {
  const [first, ...rest] = name.split(' ');
  return rest.length ? `${first} ${rest[rest.length - 1][0]}.` : first;
};

export default async function Home() {
  const record = await featuredRecord();
  const f = journeyFacts(record);
  // The address shown in the drawn URL bars: the site's own host, or the
  // production one while running locally, so a drawing never reads "localhost".
  const appHost = new URL(appUrlOr(PROD_ORIGIN)).host;
  const host = /^(localhost|127\.0\.0\.1)(:|$)/.test(appHost) ? new URL(PROD_ORIGIN).host : appHost;
  const captured = record ? hrs(record.hours_captured) : null;
  const hours = hrs(record?.hours_total ?? 3);
  const free = PLANS.find((p) => p.name === 'Free')!;
  const core = PLANS.find((p) => p.featured)!;

  return (
    <SiteShell>
      {/* ── Hero: bark over the record ─────────────────────────────────── */}
      <BarkHero labelledBy="hero-h">
        <div className={`${h.wrap} ${h.heroGrid}`}>
          <div className={h.heroCopy} data-peel="clear">
            <h1 id="hero-h">
              <span className={h.ln}>
                <span>Volunteer hours</span>
              </span>{' '}
              <span className={h.ln}>
                <span>anyone can check.</span>
              </span>
            </h1>
            <div data-peel="copy">
              <p className={`${h.heroSub} ${h.fade}`} style={{ ['--d' as string]: '.3s' }} data-peel="sub">
                Volunteers scan a QR code in and out. The organization confirms the roster. Each record gets a public link.
              </p>
              <div className={`${h.ctas} ${h.fade}`} style={{ ['--d' as string]: '.42s' }}>
                <Link className={`${h.btn} ${h.primary}`} href="/org/start">
                  Start free
                </Link>
                <Link className={`${h.btn} ${h.ghost}`} href={f.href}>
                  See a verified record
                </Link>
              </div>
              <p className={`${h.heroNote} ${h.fade}`} style={{ ['--d' as string]: '.52s' }} data-peel="copy-sm">
                Free for volunteers. Free to start for organizations, no card. Volunteering, not organizing? <Link href="/join">Join free</Link>
              </p>
            </div>
          </div>

          <div className={h.recWrap}>
            <figure className={`${h.record} ${h.heroRec}`} data-peel="record" aria-label={record ? `Verified record for ${f.volunteer}` : 'Sample verified record'}>
              <div className={h.recBar}>
                <LockIcon />
                {host}/v/{f.code}
              </div>
              <div className={h.recBody}>
                <div className={h.recHead}>
                  <p className={`${h.status} ${h.ok}`}>Verified</p>
                  <p className={h.recName}>{f.volunteer}</p>
                  <p className={h.recHours}>
                    <b>{hours}</b>verified hours
                  </p>
                </div>
                <BarkSeal id="seal-hero" className={h.seal} />
                <dl className={h.recFacts}>
                  <div>
                    <dt>Issued by</dt>
                    <dd>{f.org}</dd>
                  </div>
                  <div>
                    <dt>Event</dt>
                    <dd>
                      {f.event} · {f.day}
                      {f.place ? ` · ${f.place}` : ''}
                    </dd>
                  </div>
                  <div>
                    <dt>Role</dt>
                    <dd>{f.role}</dd>
                  </div>
                  <div>
                    <dt>From scans</dt>
                    <dd>{captured ? `${captured} h captured · ${hours} h attested on ${f.attested}` : `Captured by check-in and check-out · confirmed ${f.attested}`}</dd>
                  </div>
                </dl>
              </div>
              <p className={h.recFoot}>
                {f.org} makes this statement, not SycaMore. To confirm, call <span className={h.nowrap}>{f.phone}</span>. <Link href="/trust">How records work</Link>
                {!record && <span className={h.sampleNote}> Sample record: the live one could not be loaded just now.</span>}
              </p>
            </figure>
            <div aria-hidden="true">
              <p className={`${h.slip} ${h.sTop}`} data-slip="">
                <b>Scanned in</b> {f.first}’s phone, at the sign-in table
              </p>
              <p className={`${h.slip} ${h.sLeft}`} data-slip="">
                <b>Scanned out</b> Timed on the server
              </p>
              <p className={`${h.slip} ${h.sBot}`} data-slip="" data-hide="1">
                <b>{f.attested}</b> Verified and locked
              </p>
            </div>
          </div>
        </div>
        <p className={h.hint} aria-hidden="true">
          <PointerIcon />
          <span data-for="peel">Peel the bark to find the proof</span>
          <span data-for="tap">Tap the bark to peel it back</span>
        </p>
      </BarkHero>

      {/* ── How it works ───────────────────────────────────────────────── */}
      <section className={h.section} id="how" aria-labelledby="how-h">
        <div className={h.wrap}>
          <div className={h.secHead}>
            <h2 id="how-h">
              From the <span className={h.nowrap}>sign-in</span> table to a signed record.
            </h2>
            <p>
              The same four moves at every event. Nobody types hours, and nobody chases a signature afterwards.{' '}
              <Link href="/how-it-works">How it works, step by step</Link>
            </p>
          </div>
          <div className={h.stepsWrap}>
            <span className={h.seam} aria-hidden="true" />
            <ol className={h.steps}>
              <li className={`${h.step} ${h.settle}`}>
                <div className={h.vig} aria-hidden="true">
                  <div className={h.miniEv}>
                    <b>{f.event}</b>
                    <span>{f.day}</span>
                    {f.place && <span>{f.place}</span>}
                  </div>
                  <span className={`${h.status} ${h.ok} ${h.miniTag}`}>QR ready to print</span>
                </div>
                <div>
                  <h3>Make the event</h3>
                  <p>Title, time and place. One QR code for the sign-in table.</p>
                </div>
              </li>
              <li className={`${h.step} ${h.settle}`}>
                <div className={`${h.vig} ${h.vigQr}`} aria-hidden="true">
                  <SampleQr className={h.qr} />
                  <small>Scan again when you leave.</small>
                </div>
                <div>
                  <h3>Scan in, scan out</h3>
                  <p>The phone camera opens it. No app to download.</p>
                </div>
              </li>
              <li className={`${h.step} ${h.settle}`}>
                <div className={h.vig} aria-hidden="true">
                  <div className={h.miniRows}>
                    <div className={h.miniRow}>
                      <b>{short(f.volunteer)}</b>
                      <span className={h.num}>{hours}</span>
                    </div>
                    <div className={h.miniRow}>
                      <b>Dev R.</b>
                      <span className={`${h.status} ${h.warn}`}>No check-out</span>
                    </div>
                    <div className={h.miniRow}>
                      <b>Hana K.</b>
                      <span className={h.num}>3.0</span>
                    </div>
                  </div>
                </div>
                <div>
                  <h3>Verify the roster</h3>
                  <p>About two minutes. A missing check-out gets a printed reason.</p>
                </div>
              </li>
              <li className={`${h.step} ${h.settle}`}>
                <div className={`${h.vig} ${h.vigShare}`} aria-hidden="true">
                  <b>{f.volunteer}</b>
                  <span className={`${h.status} ${h.ok} ${h.miniTag}`}>Verified · {hours} hours</span>
                  <span className={h.linkPill}>
                    <LinkIcon />
                    {host}/v/{f.code}
                  </span>
                </div>
                <div>
                  <h3>Share the link</h3>
                  <p>Each verified record gets a public page anyone can open.</p>
                </div>
              </li>
            </ol>
          </div>
        </div>
      </section>

      {/* ── For organizations ─────────────────────────────────────────── */}
      <section className={`${h.section} ${h.flush}`} id="organizations" aria-labelledby="np-h">
        <div className={h.wrap}>
          <div className={h.secHead}>
            <h2 id="np-h">Confirm the roster in about two&nbsp;minutes.</h2>
            <p>
              Hours arrive filled in from the scans. Fix what’s missing, give the reason, close the event. <Link href="/organizations">For organizations</Link>
            </p>
          </div>
          <div className={h.bento}>
            <VerifyFrame className={`${h.frame} ${h.bVerify} ${h.settle}`} label="Roster verify screen, sample data">
              <div className={h.frameCap}>
                <h3>Roster verify</h3>
                <p>Coordinator, on a laptop · sample data</p>
              </div>
              <div className={h.ui}>
                <div className={h.uiBar}>
                  <span>
                    <b>Creek cleanup</b> · Sat, Dec 12 · 9:00&nbsp;AM–12:00&nbsp;PM
                  </span>
                  <span>{host}/org/verify</span>
                </div>
                <div className={h.roster} role="table" aria-label="Roster">
                  <div className={`${h.rRow} ${h.rHead}`} role="row">
                    <span role="columnheader">Volunteer</span>
                    <span role="columnheader" className={h.tIn}>
                      In
                    </span>
                    <span role="columnheader">Out</span>
                    <span role="columnheader" className={h.hCol}>
                      Hours
                    </span>
                  </div>
                  {ROSTER.slice(0, 1).map((r) => (
                    <RosterRow key={r.name} r={r} />
                  ))}
                  <div className={`${h.rRow} ${h.rFix}`} role="row">
                    <span className={h.who} role="cell">
                      <span className={h.av} aria-hidden="true">
                        DR
                      </span>
                      <b>Dev Ramaswamy</b>
                    </span>
                    <span className={`${h.t} ${h.tIn}`} role="cell">
                      8:55 AM
                    </span>
                    <span className={h.swap} role="cell">
                      <span className={h.before} aria-hidden="true">
                        <span className={`${h.status} ${h.warn}`}>No check-out</span>
                      </span>
                      <span className={h.after}>
                        <span className={h.t}>12:00 PM</span>{' '}
                        <span className={h.reason}>
                          <span className={h.why}>Reason: </span>phone died
                        </span>
                      </span>
                    </span>
                    <span className={`${h.hCol} ${h.swap}`} role="cell">
                      <span className={h.before} aria-hidden="true">
                        —
                      </span>
                      <span className={h.after}>3.0</span>
                    </span>
                  </div>
                  {ROSTER.slice(1).map((r) => (
                    <RosterRow key={r.name} r={r} />
                  ))}
                </div>
                <div className={h.rTotal}>
                  <p>
                    <b className={h.num} data-total="22.9" data-from="19.9">
                      22.9
                    </b>{' '}
                    hrs · 8 people
                  </p>
                  <span className={`${h.btn} ${h.primary}`} aria-hidden="true">
                    Verify &amp; close
                  </span>
                </div>
              </div>
            </VerifyFrame>

            <article className={`${h.frame} ${h.bQr} ${h.settle}`} aria-label="QR check-in screen, sample data">
              <div className={h.frameCap}>
                <h3>QR check-in</h3>
              </div>
              <div className={h.ui}>
                <SampleQr className={h.qr} />
                <p>Point your phone camera here, or type the 6-character code. Scan again when you leave.</p>
              </div>
              <div className={h.faces}>
                <span className={h.stack} aria-hidden="true">
                  <span className={h.av}>MQ</span>
                  <span className={h.av}>DR</span>
                  <span className={h.av}>HK</span>
                  <span className={h.av}>TE</span>
                </span>
                <span>
                  Checked in <b className={h.num}>8</b> of 10 · newest 9:14&nbsp;AM
                </span>
              </div>
            </article>

            <article className={`${h.frame} ${h.bStat} ${h.settle}`} aria-label="Time to verify an event">
              <p className={h.big}>
                <span className={h.num}>~2</span>
                <small>min</small>
              </p>
              <div>
                <h3>To verify a whole event.</h3>
                <p>Rows lock once verified. A later change means revoking the record, and the link says so.</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* ── For volunteers ─────────────────────────────────────────────── */}
      <section className={`${h.section} ${h.vSection}`} id="volunteers" aria-labelledby="vol-h">
        <div className={`${h.wrap} ${h.vol}`}>
          <div className={h.volCopy}>
            <h2 id="vol-h">Scan in, scan out. The hours are&nbsp;yours.</h2>
            <p>Free for volunteers, always. The phone camera opens check-in in the browser, and every verified event becomes a record you can share.</p>
            <ul className={h.chips} aria-label="Rules for volunteers">
              <li className={h.chip}>No app download</li>
              <li className={h.chip}>No coordinates stored</li>
              <li className={h.chip}>Under 13 can’t join</li>
              <li className={h.chip}>13–17: a guardian OKs sharing</li>
            </ul>
            <p className={h.more}>
              <Link href="/volunteers">For volunteers</Link>
              <Link href="/opportunities">Find a place to serve</Link>
            </p>
          </div>
          <div className={h.volArt}>
            <div className={`${h.phone} ${h.settle}`} role="img" aria-label="A volunteer’s hours on a phone, sample data: 41.5 verified hours toward a 50-hour goal">
              <div className={h.phoneIn}>
                <div className={h.phTop} aria-hidden="true">
                  <span>9:41</span>
                  <span>My hours</span>
                </div>
                <div className={h.phHero}>
                  <p>Marisol · verified hours</p>
                  <b className={h.num}>
                    <Count value={41.5} decimals={1} />
                  </b>
                  <div className={h.phGoal}>
                    <i />
                  </div>
                  <p className={h.phGoalText}>50-hour goal: 8.5 to go</p>
                </div>
                <div className={h.phList}>
                  <div className={h.phItem}>
                    <b>Creek cleanup</b>
                    <span className={h.hr}>3.0</span>
                    <span>Riverside Restoration Crew · Dec&nbsp;12</span>
                  </div>
                  <div className={h.phItem}>
                    <b>Native plant nursery</b>
                    <span className={h.hr}>2.5</span>
                    <span>Riverside Restoration Crew · Nov&nbsp;21</span>
                  </div>
                  <div className={h.phItem}>
                    <b>Saturday sort shift</b>
                    <span className={h.hr}>4.0</span>
                    <span>Second Harvest Pantry, Eastside · Nov&nbsp;7</span>
                  </div>
                  <div className={`${h.phItem} ${h.up}`}>
                    <b>Shoreline bird count</b>
                    <span className={`${h.hr} ${h.dim}`}>3.0</span>
                    <span>Upcoming · Dec&nbsp;19</span>
                  </div>
                </div>
                <span className={`${h.btn} ${h.primary} ${h.phShare}`}>Share this record</span>
              </div>
            </div>
            <div className={`${h.frame} ${h.join} ${h.settle}`} role="img" aria-label="The join screen, sample data">
              <div className={h.frameCap}>
                <h3>Join in one step</h3>
              </div>
              <div className={h.ui}>
                <div className={h.field}>
                  <span>Your name</span>
                  <i>Ines Haddad</i>
                </div>
                <div className={h.field}>
                  <span>Email</span>
                  <i>ines@example.com</i>
                </div>
                <div className={h.field}>
                  <span>Birth date</span>
                  <i>Apr 3, 2010</i>
                </div>
                <p className={h.note}>You’re 16, so you can join and keep your hours. Sharing a record waits for a guardian’s OK.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── The public record ──────────────────────────────────────────── */}
      <section className={h.dark} id="record" aria-labelledby="rec-h">
        <div className={`${h.section} ${h.noBottom}`}>
          <div className={h.wrap}>
            <div className={h.trust}>
              <div className={h.trustCopy}>
                <h2 id="rec-h">The organization signs it. Anyone can check&nbsp;it.</h2>
                <p>Schools and scholarship committees open the link themselves. No account needed.</p>
                <dl className={h.pairs}>
                  <div>
                    <dt>Who vouches</dt>
                    <dd>The organization, by name, with a phone number to call. Never the volunteer.</dd>
                  </div>
                  <div>
                    <dt>What changed</dt>
                    <dd>Captured and adjusted hours sit side by side, with the reason printed.</dd>
                  </div>
                  <div>
                    <dt>If it’s taken back</dt>
                    <dd>The same link says Revoked. A record is never edited in place.</dd>
                  </div>
                </dl>
                <p className={h.more}>
                  <Link href="/trust">How the record holds up</Link>
                </p>
              </div>
              <div className={`${h.trustArt} ${h.settle}`}>
                <TrustRecords
                  verified={
                    <article className={h.record} aria-label="Verified record page, sample data">
                      <div className={h.recBar}>
                        <LockIcon />
                        {host}/v/SYC-RVR7-DVRM
                      </div>
                      <div className={h.recBody}>
                        <div className={h.recHead}>
                          <p className={`${h.status} ${h.ok}`}>Verified</p>
                          <p className={h.recName}>Dev Ramaswamy</p>
                          <p className={h.recHours}>
                            <b>3.0</b>hours · Creek cleanup, Sat, Dec 12, 2026
                          </p>
                          <p className={h.recIssuer}>Issued by Riverside Restoration Crew</p>
                        </div>
                        <BarkSeal id="seal-trust" className={h.seal} stamp />
                        <ol className={h.hist} aria-label="Record history">
                          <li>
                            <time>8:55 AM</time>
                            <span>Scanned in at the sign-in table</span>
                          </li>
                          <li>
                            <time>12:00 PM</time>
                            <span>No scan out, flagged at close</span>
                          </li>
                          <li>
                            <time>12:11 PM</time>
                            <span>
                              Check-out set to 12:00 PM by the coordinator. <em>Reason: phone died</em>
                            </span>
                          </li>
                          <li>
                            <time>12:14 PM</time>
                            <span>Verified and locked · 3.0 hours attested</span>
                          </li>
                        </ol>
                      </div>
                      <p className={h.recFoot}>Riverside Restoration Crew makes this statement, not SycaMore. Call (408) 555-0142.</p>
                    </article>
                  }
                  revoked={
                    <article className={`${h.record} ${h.revoked}`} aria-label="Revoked record page, sample data">
                      <div className={h.recBar}>
                        <LockIcon />
                        {host}/v/SYC-RVR7-WTHD
                      </div>
                      <div className={h.recBody}>
                        <div className={h.recHead}>
                          <p className={`${h.status} ${h.bad}`}>Revoked</p>
                          <p className={h.recName}>Jonah Feldstein</p>
                          <p className={h.recHours}>
                            <b>2.0</b>hours · Trail mulch day, Sat, Oct 3, 2026
                          </p>
                          <p className={h.recIssuer}>Issued by Riverside Restoration Crew</p>
                        </div>
                        <p className={h.banner}>
                          <b>Riverside Restoration Crew withdrew this record.</b>
                          Revoked October 9, 2026. Reason: “Logged at the wrong event.” It no longer counts as a record of service.
                        </p>
                      </div>
                      <p className={h.recFoot}>Questions go to the organization: (408) 555-0142.</p>
                    </article>
                  }
                />
                <p className={h.sampleCap}>Sample records with made-up names. Phone numbers use the fictional 555 range.</p>
              </div>
            </div>

            <dl className={h.stats} aria-label="Product rules">
              {RULES.map((r) => (
                <div key={r.label} className={h.stat}>
                  <dt>{r.label}</dt>
                  <dd className={h.big}>
                    <Count value={r.value} className={h.num} />
                    {r.suffix && <small>{r.suffix}</small>}
                  </dd>
                </div>
              ))}
            </dl>
            <p className={h.statsNote}>Product rules, not customer numbers: SycaMore Live is a student demo.</p>
          </div>
        </div>

        <RecordMarquee rows={TILES} label="Sample records, made-up names" caption="Sample records with made-up names and organizations." />
      </section>

      {/* ── Pricing ────────────────────────────────────────────────────── */}
      <section className={h.section} id="pricing" aria-labelledby="pr-h">
        <div className={h.wrap}>
          <div className={h.secHead}>
            <h2 id="pr-h">Free to start. Always free for volunteers.</h2>
            <p>Organizations pay for more events and coordinators. Nobody pays to check a record.</p>
          </div>
          <div className={h.plans}>
            {[free, core].map((p, i) => (
              <article key={p.name} className={`${h.plan} ${i ? `${h.planAlt} ${h.dark}` : ''} ${h.settle}`} aria-labelledby={`plan-${p.name}`}>
                <h3 id={`plan-${p.name}`}>{p.name}</h3>
                <p className={h.price}>
                  ${p.monthly}
                  <small>{p.monthly === 0 ? 'forever' : `a month, or $${p.annual} a year`}</small>
                </p>
                <p className={h.sub}>{p.blurb}</p>
                <ul className={h.ticks}>
                  {p.features.map((x) => (
                    <li key={x}>
                      <Tick />
                      {x}
                    </li>
                  ))}
                </ul>
                <Link className={`${h.btn} ${i ? h.ghost : h.primary}`} href={p.cta.href}>
                  {p.cta.label}
                </Link>
              </article>
            ))}
            <p className={h.planSide}>
              <b>Volunteers</b>
              <span>Free, always. Nothing to install, and no card ever.</span>
              <Link href="/pricing">All four plans</Link>
            </p>
          </div>
          <p className={h.planNote}>{PRICING_NOTE}</p>
        </div>
      </section>

      {/* ── FAQ ────────────────────────────────────────────────────────── */}
      <section className={`${h.section} ${h.flush}`} id="faq" aria-labelledby="faq-h">
        <div className={`${h.wrap} ${h.faq}`}>
          <div className={h.faqHead}>
            <h2 id="faq-h">Questions coordinators ask first.</h2>
            <p className={h.more}>
              <Link href="/faq">All questions</Link>
            </p>
          </div>
          <div className={h.qa}>
            <FaqList items={homeFaq} openFirst={false} />
          </div>
        </div>
      </section>

      {/* ── Closing CTA, a window peeled out of dark bark ─────────────── */}
      <section className={h.close} id="start" aria-labelledby="cta-h">
        <BarkBand seed={108} window />
        <div className={h.wrap}>
          <div className={h.closeCard} data-bark-window="">
            <h2 id="cta-h">Run your next event on SycaMore.</h2>
            <p>Set-up takes about a minute. The first verify takes about two. Volunteers never pay.</p>
            <div className={h.ctas}>
              <Link className={`${h.btn} ${h.primary}`} href="/org/start">
                Start free
              </Link>
              <Link className={`${h.btn} ${h.ghost}`} href={f.href}>
                Check a record
              </Link>
            </div>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}

function RosterRow({ r }: { r: Row }) {
  return (
    <div className={h.rRow} role="row">
      <span className={h.who} role="cell">
        <span className={h.av} aria-hidden="true">
          {r.initials}
        </span>
        <b>{r.name}</b>
      </span>
      <span className={`${h.t} ${h.tIn}`} role="cell">
        {r.in}
      </span>
      <span className={h.t} role="cell">
        {r.out}
      </span>
      <span className={h.hCol} role="cell">
        {r.hours}
      </span>
    </div>
  );
}
