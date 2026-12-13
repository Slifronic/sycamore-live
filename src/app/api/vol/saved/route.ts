import { NextResponse } from 'next/server';
import { goingCounts } from '@/app/(vol)/discover/going';
import { sql } from '@/lib/db';
import { currentVolunteerId } from '@/lib/vol-session';
import { savedEventIds, setSaved } from '@/lib/vol-discover';
import { noStore, volError } from '../_respond';

// Discover's "Save for later", kept per volunteer on the server.
//   GET                              → { event_ids }
//   POST { event_id, saved: bool }   → { saved, going }
// Only the event id is stored. Nothing about why (no resume text, no preferences).
export async function GET() {
  const vid = await currentVolunteerId();
  if (!vid) return NextResponse.json({ error: 'Join first.' }, { status: 401 });
  return NextResponse.json({ event_ids: await savedEventIds(vid) }, { headers: noStore });
}

export async function POST(req: Request) {
  const vid = await currentVolunteerId();
  if (!vid) return NextResponse.json({ error: 'Join first.' }, { status: 401 });
  const body = await req.json().catch(() => null);
  try {
    const eventId = body?.event_id;
    const result = await sql.begin(async (tx) => {
      const saved = await setSaved(vid, eventId, body?.saved, tx);
      const counts = await goingCounts([eventId], tx);
      return { saved, going: counts[eventId] ?? 0 };
    });
    return NextResponse.json(result);
  } catch (e) {
    return volError(e);
  }
}
