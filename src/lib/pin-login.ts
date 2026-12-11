import 'server-only';
import { sql } from './db';
import { safeEqual } from './auth-tokens';
import { clientIp, limit, RateLimitError } from './rate-limit';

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
    order by o.created_at limit 5`) as unknown as { id: string; coordinator_pin: string }[];
  for (const org of candidates) {
    const key = `pin:org:${org.id}`;
    // Only wrong tries count, so a team signing in together at an event never
    // locks itself out. Once 10 wrong tries land within the hour, even the right
    // PIN is refused until the window passes.
    const [r] = (await sql`
      select hits from rate_limit where key = ${key} and window_start > now() - make_interval(secs => ${MISS_WINDOW})`) as unknown as { hits: number }[];
    if (r && r.hits >= MAX_MISSES) continue;
    if (safeEqual(pin, org.coordinator_pin)) return { id: org.id };
    try {
      await limit(key, MAX_MISSES, MISS_WINDOW);
    } catch (e) {
      if (!(e instanceof RateLimitError)) throw e;
    }
  }
  return null;
}

const IP_MISSES = 8;
const IP_WINDOW = 900;

/**
 * The whole PIN sign-in for the form and the API: 8 wrong tries per 15 minutes
 * per address, then the per-organization lock in orgForPin. Only misses count at
 * either level, so a team behind one event Wi-Fi can all sign in.
 * Throws RateLimitError when this address is locked.
 */
export async function pinSignIn(email: string, pin: string): Promise<{ id: string } | null> {
  const key = `pin:ip:${await clientIp()}`;
  const [r] = (await sql`
    select hits, extract(epoch from (window_start + make_interval(secs => ${IP_WINDOW}) - now()))::int as left
    from rate_limit where key = ${key} and window_start > now() - make_interval(secs => ${IP_WINDOW})`) as unknown as { hits: number; left: number }[];
  if (r && r.hits >= IP_MISSES) throw new RateLimitError(Math.max(1, r.left));
  const org = await orgForPin(email, pin);
  if (!org) {
    try {
      await limit(key, IP_MISSES, IP_WINDOW);
    } catch (e) {
      if (!(e instanceof RateLimitError)) throw e;
    }
  }
  return org;
}
