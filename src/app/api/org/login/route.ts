import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { RateLimitError } from '@/lib/rate-limit';
import { pinSignIn, PIN_MISMATCH } from '@/lib/pin-login';
import { setOrgCookie } from '@/lib/session';

// Contract: { email, pin } → { org } and sets the org session cookie.
//
// The same rules as the sign-in form (src/app/org/actions.ts, signIn): the email must be the
// organization's contact email or one of its coordinators' emails, the PIN is compared per
// organization with a lock after 10 wrong tries an hour, and 8 wrong tries per 15 minutes per address.
// A wrong email and a wrong PIN get the same answer.
export async function POST(req: Request) {
  const { email, pin } = (await req.json().catch(() => ({}))) as { email?: string; pin?: string };
  const code = String(pin ?? '').replace(/\D/g, '');
  if (code.length !== 6) return NextResponse.json({ error: 'Your PIN is 6 digits.' }, { status: 400 });
  try {
    const found = await pinSignIn(String(email ?? ''), code);
    if (!found) return NextResponse.json({ error: PIN_MISMATCH }, { status: 401 });
    await setOrgCookie(found.id);
    const [org] = await sql`select id, name, coordinator_name from org where id = ${found.id}`;
    return NextResponse.json({ org });
  } catch (e) {
    if (e instanceof RateLimitError) return NextResponse.json({ error: e.message }, { status: 429 });
    throw e;
  }
}
