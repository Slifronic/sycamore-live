'use client';

import { useEffect, useRef, useState } from 'react';
import { Sam } from '@/components/sam/Sam';
import { toast } from '@/components/shell/Toast';
import { setCrewSharing } from './actions';
import s from './crew.module.css';

// Sharing is opt-in and off until the volunteer turns it on. Under 18s see a note
// instead, and the button stays off until a guardian has approved (lib/crew.ts).

export function CrewOptIn({ minor, guardianOk }: { minor: boolean; guardianOk: boolean }) {
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const blocked = minor && !guardianOk;

  async function turnOn() {
    setBusy(true);
    const res = await setCrewSharing(true);
    setBusy(false);
    if (!res.ok) {
      toast.error('That didn’t save', { body: res.error });
      return;
    }
    toast.success('Crew sharing is on', { body: 'Your crew can see your verified shifts.' });
  }

  return (
    <section className={s.optIn} aria-labelledby="crew-optin-title">
      <div className={s.optSam}>
        <Sam pose="highfive" size={132} />
      </div>
      <div className={s.optBody}>
        <h2 id="crew-optin-title" className={s.optTitle}>
          Share your verified shifts with people you’ve volunteered with?
        </h2>
        {blocked && <p className={s.note}>Check with a parent or guardian first. Sharing stays off until they approve it.</p>}
        <div className={s.optActions}>
          <button type="button" className={s.cta} onClick={turnOn} disabled={busy || blocked}>
            Turn on crew sharing
          </button>
          <button type="button" className={s.link} onClick={() => setOpen(true)} aria-haspopup="dialog">
            What’s shared
          </button>
        </div>
      </div>
      <WhatsShared open={open} onClose={() => setOpen(false)} />
    </section>
  );
}

/** Turning it off again, shown in the crew summary. */
export function CrewStopSharing() {
  const [busy, setBusy] = useState(false);
  return (
    <div>
      <button
        type="button"
        className={s.linkQuiet}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const res = await setCrewSharing(false);
          setBusy(false);
          if (!res.ok) toast.error('That didn’t save', { body: res.error });
          else toast('Crew sharing is off', { body: 'Your crew no longer sees your shifts.' });
        }}
      >
        Stop sharing
      </button>
    </div>
  );
}

// The explainer: exactly what a crew member sees, nothing more.
function WhatsShared({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={dialog} className={s.sheet} aria-labelledby="crew-shared-title" onClose={onClose} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={s.sheetInner}>
        <h2 id="crew-shared-title" className={s.sheetTitle}>
          What your crew sees
        </h2>
        <ul className={s.sheetList}>
          <li>Your first name and last initial</li>
          <li>The event</li>
          <li>The organization</li>
          <li>Your verified hours</li>
          <li>The date</li>
        </ul>
        <p className={s.sheetText}>Nothing else. No email, age or location. Only shifts an organization has verified.</p>
        <p className={s.sheetText}>You can turn it off anytime, here or in Me.</p>
        <button type="button" className={s.cta} onClick={onClose}>
          Got it
        </button>
      </div>
    </dialog>
  );
}
