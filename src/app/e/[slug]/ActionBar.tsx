'use client';

import Link from 'next/link';
import { useState } from 'react';
import { GoingButton } from '@/app/(vol)/discover/GoingButton';
import s from './event-page.module.css';

// The one primary action, in the thumb zone at the bottom of the phone.
//   signed out: join (with ?next= so they land back here, or on /checkin on the day)
//   signed in, before the day: "I'm going" (saved_event), optimistic, rolls back on error
//   signed in, check-in open: "Check in now", the existing /checkin path
// Nothing here is shown once the event has ended or been verified.
export function ActionBar({
  slug,
  eventId,
  title,
  signedIn,
  initialOn,
  firstSave,
  checkinOpen,
}: {
  slug: string;
  eventId: string;
  title: string;
  signedIn: boolean;
  initialOn: boolean;
  firstSave: boolean;
  checkinOpen: boolean;
}) {
  const [on, setOn] = useState(initialOn);
  const [error, setError] = useState('');

  async function toggle() {
    const next = !on;
    setOn(next);
    setError('');
    const res = await fetch('/api/vol/saved', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ event_id: eventId, saved: next }),
    }).catch(() => null);
    if (!res?.ok) {
      // The server is the record: put the button back the way it was.
      setOn(!next);
      const data = await res?.json().catch(() => null);
      setError(data?.error ?? 'Couldn’t save that just now. Check your connection and try again.');
    }
  }

  let action: React.ReactNode;
  if (!signedIn) {
    const next = checkinOpen ? '/checkin' : `/e/${slug}`;
    action = (
      <Link className={`btn btn-big ${s.sprout}`} href={`/join?next=${encodeURIComponent(next)}`}>
        {checkinOpen ? 'Join to check in' : 'Join to say you’re going'}
      </Link>
    );
  } else if (checkinOpen) {
    action = (
      <Link className={`btn btn-big ${s.sprout}`} href="/checkin">
        Check in now
      </Link>
    );
  } else {
    // The sprout class makes it the solid primary action (it overrides the outline "I'm going" style).
    action = <GoingButton size="lg" wide on={on} title={title} firstSave={firstSave && !on} onToggle={toggle} className={s.sprout} />;
  }

  return (
    <div className={s.bar}>
      <div className={s.barInner}>
        {action}
        {error && (
          <p className={`notice notice-red small ${s.barError}`} role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
