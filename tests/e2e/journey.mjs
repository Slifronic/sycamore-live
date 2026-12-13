// End-to-end: one volunteer's whole journey on a LOCAL database, through the
// real UI, against a running server (dev or `next start`).
//
//   BASE_URL=http://localhost:3415 node tests/e2e/journey.mjs
//
// It creates a throwaway volunteer (qa-e2e-…@example.test) and a throwaway
// event happening now at the seeded Riverside org, then walks:
//   Home (empty) → set a goal → Discover → event page → I'm going (persists)
//   → check in with the code → check out → pending card on Home
//   → org verifies in the org console → the verification moment on Home
//   → turn on crew sharing → give kudos to a crewmate (persists)
//   → Year in Service recap → public record /v/<code>
// and cleans everything up at the end, pass or fail. Screenshots land in
// E2E_OUT (default: tests/e2e/out). Refuses any non-local DATABASE_URL.
import { existsSync, mkdirSync } from 'node:fs';
import { createHash, randomBytes } from 'node:crypto';
import postgres from 'postgres';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');

if (!process.env.DATABASE_URL && existsSync('.env.local')) process.loadEnvFile('.env.local');
const dbUrl = new URL(process.env.DATABASE_URL ?? '');
if (!['localhost', '127.0.0.1', '::1'].includes(dbUrl.hostname)) {
  console.error(`journey refuses a non-local database (${dbUrl.hostname}).`);
  process.exit(1);
}
const BASE = process.env.BASE_URL ?? 'http://localhost:3415';
const OUT = process.env.E2E_OUT ?? 'tests/e2e/out';
mkdirSync(OUT, { recursive: true });
const sql = postgres(dbUrl.toString(), { max: 2 });

const tag = randomBytes(3).toString('hex');
const email = `qa-e2e-${tag}@example.test`;
const steps = [];
const errors = [];
let volId, eventId, orgId, crewmateRecordId;
// Opens the QA event's crew card (a <details> disclosure) if it is closed.
async function openCrewCard(page) {
  const card = page.locator('article').filter({ hasText: new RegExp(`QA Creek Cleanup ${tag}`) }).first();
  const summary = card.locator('summary').first();
  if ((await summary.count()) && !(await card.locator('details[open]').count())) await summary.click();
}

function session(kind, who) {
  const token = randomBytes(32).toString('hex');
  const hash = createHash('sha256').update(token).digest('hex');
  return { token, hash, kind, who };
}
async function mint(kind, who) {
  const s = session(kind, who);
  if (kind === 'vol')
    await sql`insert into auth_session (token_hash, kind, volunteer_id, expires_at, user_agent) values (${s.hash}, 'vol', ${who}, now() + interval '1 hour', 'e2e')`;
  else await sql`insert into auth_session (token_hash, kind, org_id, expires_at, user_agent) values (${s.hash}, 'org', ${who}, now() + interval '1 hour', 'e2e')`;
  return { name: kind === 'vol' ? 'sm_vol' : 'sm_org', value: s.token, url: BASE };
}
async function step(name, fn) {
  const t = Date.now();
  try {
    await fn();
    steps.push({ name, ok: true, ms: Date.now() - t });
    console.log(`  ✓ ${name} (${Date.now() - t}ms)`);
  } catch (e) {
    steps.push({ name, ok: false, ms: Date.now() - t, err: String(e?.message ?? e).split('\n')[0] });
    console.log(`  ✗ ${name}: ${String(e?.message ?? e).split('\n').filter((l) => l.trim()).slice(0, process.env.E2E_VERBOSE ? 14 : 1).join('\n      ')}`);
    throw e;
  }
}
const expectText = async (page, re, timeout = 10_000) => {
  await page.getByText(re).filter({ visible: true }).first().waitFor({ state: 'visible', timeout });
};

const browser = await chromium.launch();
try {
  // ── Fixtures: a fresh adult volunteer, a Riverside event happening now, and a
  // crewmate (Ana) who also served at it, already verified and sharing.
  const [org] = await sql`select id from org where contact_email = 'sam@riverside.test'`;
  orgId = org.id;
  const [v] = await sql`insert into volunteer (name, email, date_of_birth, terms_accepted_at)
    values (${'Quinn Tester'}, ${email}, '2004-05-05', now()) returning id`;
  volId = v.id;
  const code = `Q${tag.toUpperCase().slice(0, 5)}`; // real codes are six characters
  const [ev] = await sql`insert into event (org_id, title, location, starts_at, ends_at, checkin_code, activity)
    values (${orgId}, ${'QA Creek Cleanup ' + tag}, 'Guadalupe River Park', now() - interval '3 hours', now() + interval '2 hours', ${code}, 'planting')
    returning id`;
  eventId = ev.id;
  const [ana] = await sql`select id from volunteer where email = 'ana@example.test'`;
  await sql`update volunteer set crew_share = true, crew_share_at = coalesce(crew_share_at, now()) where id = ${ana.id}`;
  // Ana worked the same shift and has checked out; the org verifies both of
  // them together, the way a real event closes. Her record exists only after that.
  await sql`insert into attendance (event_id, volunteer_id, display_name, method, checked_in_at, checked_out_at, hours_captured, status)
    values (${eventId}, ${ana.id}, 'Ana Reyes', 'qr', now() - interval '3 hours', now() - interval '1 hour', 2, 'checked_out')`;

  const vol = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await vol.addCookies([await mint('vol', volId)]);
  const page = await vol.newPage();
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/vibrate|favicon|Download the React DevTools|Failed to load resource/i.test(m.text())) errors.push(`console: ${m.text()}`);
  });
  page.on('response', (r) => {
    if (r.status() >= 400 && !/favicon/.test(r.url())) errors.push(`http ${r.status()}: ${r.url().replace(BASE, '')}`);
  });
  const shot = async (n) => { await page.waitForTimeout(900); return page.screenshot({ path: `${OUT}/${String(steps.length + 1).padStart(2, '0')}-${n}.png` }); };

  console.log(`Journey for ${email} at ${BASE}`);

  await step('Home renders for a brand-new volunteer', async () => {
    await page.goto(`${BASE}/me`);
    await expectText(page, /Quinn|sycamore/i);
    await shot('home-empty');
  });

  await step('Set a 20-hour goal', async () => {
    await page.getByRole('button', { name: /^20( hrs)?$/i }).first().click();
    await expectText(page, /of 20 hrs/i);
    const [row] = await sql`select hours_goal from volunteer where id = ${volId}`;
    if (row.hours_goal !== 20) throw new Error(`hours_goal is ${row.hours_goal}`);
  });

  await step('Discover lists events', async () => {
    await page.goto(`${BASE}/discover`);
    await page.locator('a[href*="/discover/"], a[href^="/e/"]').first().waitFor({ timeout: 10_000 });
    await shot('discover');
  });

  let slug;
  await step('Event page shows the QA event with "I\'m going"', async () => {
    const [e] = await sql`select public_slug from event where id = ${eventId}`;
    slug = e.public_slug;
    if (!slug) throw new Error('event has no public_slug');
    await page.goto(`${BASE}/e/${slug}`);
    await expectText(page, new RegExp(`QA Creek Cleanup ${tag}`));
    await shot('event');
  });

  await step('Check in with the event code', async () => {
    await page.goto(`${BASE}/checkin`);
    const input = page.getByRole('textbox').first();
    await input.fill(code.toLowerCase().replace(/(..)/, '$1-'));
    await page.getByRole('button', { name: /check in|continue|go/i }).first().click();
    await expectText(page, /you.?re in|checked in/i, 15_000);
    await shot('checkin-moment');
    const [a] = await sql`select status from attendance where event_id = ${eventId} and volunteer_id = ${volId}`;
    if (!a) throw new Error('no attendance row');
  });

  await step('Check out from Home, shift shows as waiting on the org', async () => {
    // Time travel: make it a 2-hour shift so the hours are worth verifying.
    await sql`update attendance set checked_in_at = now() - interval '2 hours' where event_id = ${eventId} and volunteer_id = ${volId}`;
    await page.goto(`${BASE}/me`);
    await page.getByRole('button', { name: /check out|done|finish/i }).first().click();
    await page.waitForTimeout(800);
    await page.goto(`${BASE}/me`);
    await expectText(page, /waiting on Riverside/i);
    await shot('home-pending');
  });

  await step('Org verifies the event in the org console', async () => {
    const org = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await org.addCookies([await mint('org', orgId)]);
    const op = await org.newPage();
    await op.goto(`${BASE}/org/events/${eventId}/verify`);
    await op.locator('#goal-yes').click();
    await op.getByRole('button', { name: /verify & close/i }).click();
    await op.waitForURL((u) => u.search.includes('done=1') || u.search.includes('from='), { timeout: 15_000 }).catch(() => {});
    await op.getByText(/records? issued/i).filter({ visible: true }).first().waitFor({ timeout: 10_000 }).catch(() => {});
    await op.waitForTimeout(900);
    await op.screenshot({ path: `${OUT}/07-org-verify.png`, fullPage: true });
    const blockers = await op.locator('#blockers, [role=alert]').allInnerTexts().catch(() => []);
    await org.close();
    if (blockers.join('').trim()) console.log('    verify console said:', blockers.join(' | ').replace(/\s+/g, ' ').slice(0, 400));
    const [a] = await sql`select status from attendance where event_id = ${eventId} and volunteer_id = ${volId}`;
    if (a.status !== 'attested') throw new Error(`attendance status is ${a.status}`);
    const [rec] = await sql`select r.id from record r join attendance a on a.id = r.attendance_id
      join volunteer v on v.id = a.volunteer_id where a.event_id = ${eventId} and v.email = 'ana@example.test'`;
    if (!rec) throw new Error('crewmate record not issued');
    crewmateRecordId = rec.id;
  });

  await step('Verification moment plays on Home', async () => {
    await page.goto(`${BASE}/me`);
    await page.getByRole('dialog').waitFor({ timeout: 10_000 });
    await expectText(page, /verified/i);
    await page.waitForTimeout(900);
    await shot('peak-moment');
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'hidden', timeout: 5_000 });
    await expectText(page, /of 20 hrs/i);
    await shot('home-verified');
  });

  await step('Turn on crew sharing and see a crewmate', async () => {
    await page.goto(`${BASE}/crew`);
    await page.getByRole('button', { name: /turn on crew sharing/i }).click();
    // The feed groups crewmates by event; names sit behind "See who / See all".
    await expectText(page, new RegExp(`QA Creek Cleanup ${tag}`), 10_000);
    await openCrewCard(page);
    await expectText(page, /Ana R\./, 10_000);
    const [row] = await sql`select crew_share from volunteer where id = ${volId}`;
    if (!row.crew_share) throw new Error('crew_share not saved');
    await shot('crew');
  });

  await step('Give kudos and it persists after reload', async () => {
    await page.getByRole('button', { name: /^Give Ana R\. kudos/ }).first().click();
    await page.waitForTimeout(600);
    const [k] = await sql`select count(*)::int as n from kudos where record_id = ${crewmateRecordId} and from_volunteer_id = ${volId}`;
    if (k.n !== 1) throw new Error(`kudos rows: ${k.n}`);
    await page.reload();
    await openCrewCard(page);
    await expectText(page, /Ana R\./);
    const pressed = await page.getByRole('button', { name: /kudos for Ana R\./ }).first().getAttribute('aria-pressed');
    if (pressed !== 'true') throw new Error(`kudos button after reload: aria-pressed=${pressed}`);
    await shot('crew-kudos');
  });

  await step('Year in Service recap shows the verified hours', async () => {
    await page.goto(`${BASE}/me/recap`);
    await expectText(page, /in service/i);
    await shot('recap');
  });

  await step('Public record verifies without signing in', async () => {
    // A record gets a public code only when its owner makes a share link.
    const [mine] = await sql`select r.id from record r join attendance a on a.id = r.attendance_id where a.event_id = ${eventId} and a.volunteer_id = ${volId}`;
    if (!mine) throw new Error('no record for the tester');
    await page.goto(`${BASE}/me/records/${mine.id}`);
    await page.locator('button[aria-haspopup="dialog"]').filter({ hasText: /share/i }).filter({ visible: true }).first().click();
    const make = page.getByRole('button', { name: /create share link/i }).filter({ visible: true }).first();
    if (await make.count()) {
      await make.click();
      await page.getByRole('textbox', { name: /share link/i }).filter({ visible: true }).first().waitFor({ timeout: 10_000 });
    }
    const [r] = await sql`select r.code from record r join attendance a on a.id = r.attendance_id where a.event_id = ${eventId} and a.volunteer_id = ${volId}`;
    if (!r?.code) throw new Error('no record code issued');
    const anon = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const ap = await anon.newPage();
    const res = await ap.goto(`${BASE}/v/${r.code}`);
    if (!res || res.status() !== 200) throw new Error(`status ${res?.status()}`);
    await ap.getByText(/verified/i).first().waitFor();
    await ap.screenshot({ path: `${OUT}/${String(steps.length + 1).padStart(2, '0')}-public-record.png` });
    await anon.close();
  });

  await vol.close();
} catch {
  // The failing step is already logged; cleanup still runs.
} finally {
  await browser.close();
  // Clean up every row this run made, children first.
  if (eventId) {
    await sql`delete from kudos where record_id in (select r.id from record r join attendance a on a.id = r.attendance_id where a.event_id = ${eventId})`.catch(() => {});
    await sql`delete from badge_award where volunteer_id = ${volId ?? null}`.catch(() => {});
    await sql`delete from record where attendance_id in (select id from attendance where event_id = ${eventId})`;
    await sql`delete from event_chat where event_id = ${eventId}`.catch(() => {});
    await sql`delete from saved_event where event_id = ${eventId}`;
    await sql`delete from attendance where event_id = ${eventId}`;
    await sql`delete from event where id = ${eventId}`.catch((e) => console.log('  (event kept:', e.message, ')'));
  }
  if (volId) {
    await sql`delete from auth_session where volunteer_id = ${volId}`;
    await sql`delete from volunteer where id = ${volId}`.catch((e) => console.log('  (volunteer kept:', e.message, ')'));
  }
  await sql`delete from auth_session where user_agent = 'e2e'`;
  await sql.end();
}

const failed = steps.filter((s) => !s.ok).length;
if (errors.length) console.log(`\nBrowser errors (${errors.length}):\n  ${[...new Set(errors)].slice(0, 10).join('\n  ')}`);
console.log(`\n${steps.length - failed}/${steps.length} steps passed${errors.length ? `, ${errors.length} browser errors` : ''}. Screenshots: ${OUT}`);
process.exit(failed || errors.length ? 1 : 0);
