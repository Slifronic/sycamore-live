import 'server-only';
import { sql } from './db';
import { safeEqual } from './auth-tokens';
import { clientIp, limit, RateLimitError } from './rate-limit';
import { clearOrgCookie, setOrgCookie } from './session';

// PIN sign-in needs two things: an email that belongs to the organization (its
// contact email, or the email of one of its coordinators) and the PIN. A 6-digit
// PIN alone can be guessed, so every organization gets its own lock: 10 wrong tries
// an hour against that organization, whichever address was typed. The same generic
// answer comes back for a wrong email, a wrong PIN and a locked organization, so
// the form can't be used to find out which organizations exist.

export const PIN_MISMATCH = 'That email and PIN don’t match.';

const MAX_MISSES = 10;
const MISS_WINDOW = 3600;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Gives back a slot taken by `limit` for a try that turned out right. */
async function release(key: string) {
  await sql`update rate_limit set hits = greatest(hits - 1, 0) where key = ${key}`;
}

/**
 * Takes a slot under `key` before the PIN is compared, in one atomic upsert, so
 * parallel guesses can't all slip in under the limit. Returns false when the key
 * is already locked.
 */
async function take(key: string, max: number, windowSec: number): Promise<boolean> {
  try {
    await limit(key, max, windowSec);
    return true;
  } catch (e) {
    if (e instanceof RateLimitError) return false;
    throw e;
  }
}

/** The organization a correct email and PIN sign in to, or null. */
export async function orgForPin(rawEmail: string, pin: string): Promise<{ id: string } | null> {
  const email = rawEmail.trim().toLowerCase();
  if (!EMAIL.test(email) || email.length > 200 || !/^\d{6}$/.test(pin)) return null;
  const candidates = (await sql`
    select o.id, o.coordinator_pin from org o
    where o.pin_enabled and (
      lower(o.contact_email) = ${email}
      or exists (select 1 from org_member m join account a on a.id = m.account_id where m.org_id = o.id and lower(a.email) = ${email})
    )
    order by o.created_at limit 50`) as unknown as { id: string; coordinator_pin: string }[];
  // Every organization this email reaches takes a slot first. A locked one is
  // skipped, even for the right PIN, until its hour passes.
  const taken: { id: string; pin: string; key: string }[] = [];
  for (const org of candidates) {
    const key = `pin:org:${org.id}`;
    if (await take(key, MAX_MISSES, MISS_WINDOW)) taken.push({ id: org.id, pin: org.coordinator_pin, key });
  }
  const match = taken.find((o) => safeEqual(pin, o.pin));
  // Only wrong tries count: a right PIN gives back every slot it took, so a team
  // signing in together never locks itself out, and a coordinator of several
  // organizations never spends another organization's tries. A wrong PIN keeps
  // its slot at every organization it was tried against.
  if (match) {
    await Promise.all(taken.map((o) => release(o.key)));
    return { id: match.id };
  }
  return null;
}

const IP_MISSES = 8;
const IP_WINDOW = 900;

/**
 * The whole PIN sign-in for the form and the API: 8 wrong tries per 15 minutes
 * per address, then the per-organization lock in orgForPin. Only misses count at
 * either level, so a team behind one event Wi-Fi can all sign in. Throws
 * RateLimitError when this address is locked.
 */
export async function pinSignIn(email: string, pin: string): Promise<{ id: string } | null> {
  const key = `pin:ip:${await clientIp()}`;
  // Throws when locked. The slot is taken before the check, as in orgForPin.
  await limit(key, IP_MISSES, IP_WINDOW);
  const org = await orgForPin(email, pin);
  if (org) await release(key);
  return org;
}

/**
 * Starts the PIN session, then checks the PIN once more. A sign-in that read the
 * old PIN just before the owner made a new one could otherwise create its session
 * after rotatePin ended every PIN session, and keep the old PIN's access.
 * Returns false (and ends the session) when the PIN changed or PIN sign-in was
 * turned off in between.
 */
export async function startPinSession(orgId: string, pin: string): Promise<boolean> {
  await setOrgCookie(orgId);
  const [still] = await sql`select 1 from org where id = ${orgId} and pin_enabled and coordinator_pin = ${pin}`;
  if (still) return true;
  await clearOrgCookie();
  return false;
}
