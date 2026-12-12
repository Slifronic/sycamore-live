import 'server-only';
import { endSession, readSession, startSession } from './auth-session';
import { sql } from './db';

// Volunteer sign-in: a server-side session (see auth-session.ts) that names
// the volunteer. Callers only ever see the volunteer id.

export async function currentVolunteerId(): Promise<string | null> {
  const preview = await noSignInVolunteerId();
  if (preview) return preview;
  return (await readSession('vol'))?.volunteer_id ?? null;
}

// Local preview only: SYCAMORE_NO_SIGNIN=1 on `next dev` treats every visitor
// as the seeded demo volunteer, so the app can be looked at without signing in.
// Only under NODE_ENV=development (never production, test or a custom value) and never on Vercel.
async function noSignInVolunteerId(): Promise<string | null> {
  if (
    process.env.SYCAMORE_NO_SIGNIN !== '1' ||
    process.env.NODE_ENV !== 'development' ||
    process.env.VERCEL
  ) {
    return null;
  }
  const email = process.env.SYCAMORE_NO_SIGNIN_AS || 'ana@example.test';
  const [row] = (await sql`select id from volunteer where email = ${email}`) as unknown as {
    id: string;
  }[];
  return row?.id ?? null;
}

export async function setVolunteerCookie(volunteerId: string) {
  await startSession('vol', { volunteer_id: volunteerId });
}

export async function clearVolunteerCookie() {
  await endSession('vol');
}
