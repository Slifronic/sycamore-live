'use server';

import { revalidatePath } from 'next/cache';
import { currentVolunteerId } from '@/lib/vol-session';
import { limit, RateLimitError } from '@/lib/rate-limit';
import { addKudos, CrewError, crewFeed, removeKudos, setCrewShare, type CrewEvent, type KudosState } from '@/lib/crew';

// Kudos and the crew switch. Every action re-checks who is signed in and what
// they may do; the browser's optimistic state is only ever a guess.

export type KudosResult = ({ ok: true } & KudosState) | { ok: false; error: string };
export type CrewPageResult = { ok: true; events: CrewEvent[]; hasMore: boolean } | { ok: false; error: string };
export type CrewShareResult = { ok: true; on: boolean } | { ok: false; error: string };

// One person can give 120 kudos (or take them back) an hour: plenty for a crew, not for a script.
const KUDOS_PER_HOUR = 120;

async function kudos(recordId: string, change: (vid: string) => Promise<KudosState>): Promise<KudosResult> {
  const vid = await currentVolunteerId();
  if (!vid) return { ok: false, error: 'Sign in first.' };
  try {
    await limit(`kudos:${vid}`, KUDOS_PER_HOUR, 3600);
    return { ok: true, ...(await change(vid)) };
  } catch (e) {
    if (e instanceof CrewError || e instanceof RateLimitError) return { ok: false, error: e.message };
    throw e;
  }
}

export async function giveKudos(recordId: string): Promise<KudosResult> {
  return kudos(recordId, (vid) => addKudos(vid, recordId));
}

export async function undoKudos(recordId: string): Promise<KudosResult> {
  return kudos(recordId, (vid) => removeKudos(vid, recordId));
}

/** The next page of crew events (page 1 is the second page). */
export async function loadCrewPage(page: number): Promise<CrewPageResult> {
  const vid = await currentVolunteerId();
  if (!vid) return { ok: false, error: 'Sign in first.' };
  const feed = await crewFeed(vid, page);
  return { ok: true, ...feed };
}

/** Turns crew sharing on or off for the signed-in volunteer. */
export async function setCrewSharing(on: boolean): Promise<CrewShareResult> {
  const vid = await currentVolunteerId();
  if (!vid) return { ok: false, error: 'Sign in first.' };
  try {
    await setCrewShare(vid, on);
  } catch (e) {
    if (e instanceof CrewError) return { ok: false, error: e.message };
    throw e;
  }
  revalidatePath('/crew');
  revalidatePath('/me/account');
  return { ok: true, on };
}
