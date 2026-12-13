'use client';

import { useState } from 'react';
import { toast } from '@/components/shell/Toast';
import type { CrewEvent } from '@/lib/crew';
import { loadCrewPage } from './actions';
import { CrewCard } from './CrewCard';
import s from './crew.module.css';

// The feed, one card per event, EVENT_PAGE events at a time. "Show more" adds the next page.

export function CrewFeed({ initial, hasMore: more }: { initial: CrewEvent[]; hasMore: boolean }) {
  const [events, setEvents] = useState(initial);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(more);
  const [busy, setBusy] = useState(false);

  async function showMore() {
    setBusy(true);
    const res = await loadCrewPage(page + 1);
    setBusy(false);
    if (!res.ok) {
      toast.error('Couldn’t load more', { body: res.error });
      return;
    }
    setEvents((xs) => [...xs, ...res.events]);
    setPage((p) => p + 1);
    setHasMore(res.hasMore);
  }

  return (
    <section aria-label="Crew events">
      <ol className={s.feed}>
        {events.map((ev) => (
          <li key={ev.eventId}>
            <CrewCard event={ev} />
          </li>
        ))}
      </ol>
      {hasMore ? (
        <button type="button" className={s.more} onClick={showMore} disabled={busy}>
          {busy ? 'Loading…' : 'Show more'}
        </button>
      ) : (
        <p className={`hand ${s.handNote}`}>That’s everyone from the last 60 days.</p>
      )}
    </section>
  );
}
