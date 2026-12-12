'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Celebrate } from '@/components/celebrate/Celebrate';
import { CountUp } from '@/components/motion/CountUp';
import { Illustration } from '@/components/art/Illustration';
import { Sam } from '@/components/sam/Sam';
import { decimalsFor } from './growth';
import s from './home.module.css';

// The peak moment: the first time a verified record is seen, the seal stamps in,
// Sam cheers, leaves burst and the hours count up. Seen record ids live in
// localStorage under 'sm:celebrated'. The very first visit ever marks what is
// already there as seen, without a celebration.
//
// Bounce is used here and nowhere else on Home. Reduced motion: a fade only.

export const CELEBRATED_KEY = 'sm:celebrated';

export type Verified = { id: string; org: string; hours: number };

function readSeen(): string[] | null {
  try {
    const raw = window.localStorage.getItem(CELEBRATED_KEY);
    if (raw === null) return null;
    const list: unknown = JSON.parse(raw);
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : null;
  } catch {
    return null; // storage blocked or corrupt: treated as a first visit, nothing is celebrated
  }
}

function writeSeen(ids: string[]) {
  try {
    window.localStorage.setItem(CELEBRATED_KEY, JSON.stringify(ids));
  } catch {
    // Storage is full or blocked; the moment still plays, it just may repeat next visit.
  }
}

export function PeakMoment({ records }: { records: Verified[] }) {
  const [moment, setMoment] = useState<Verified | null>(null);

  useEffect(() => {
    const ids = records.map((r) => r.id);
    const seen = readSeen();
    if (seen === null) {
      writeSeen(ids);
      return;
    }
    const known = new Set(seen);
    const fresh = records.filter((r) => !known.has(r.id));
    if (fresh.length === 0) return;
    writeSeen([...new Set([...seen, ...ids])]);
    // records come newest first, so the first unseen one is the newest.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMoment(fresh[0]!);
  }, [records]);

  if (!moment) return null;
  return <Moment item={moment} onClose={() => setMoment(null)} />;
}

function Moment({ item, onClose }: { item: Verified; onClose: () => void }) {
  const reduce = !!useReducedMotion();
  const dialogRef = useRef<HTMLDivElement>(null);
  const stampRef = useRef<HTMLDivElement>(null);
  const [fire, setFire] = useState(0);

  // Focus moves into the dialog, and comes back to what had it when it closes.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    // Sam hops and the leaves burst once the seal has landed.
    const t = window.setTimeout(() => setFire(1), reduce ? 0 : 320);
    return () => {
      window.clearTimeout(t);
      document.body.style.overflow = prevOverflow;
      opener?.focus?.();
    };
  }, [reduce]);

  // Esc closes. Tab cycles inside the dialog and can't leave it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const dialog = dialogRef.current;
      const items = [...dialog.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')];
      const first = items[0];
      const last = items.at(-1);
      if (!first || !last) return;
      const active = document.activeElement;
      if (!dialog.contains(active)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && (active === first || active === dialog)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const hours = item.hours;
  return (
    <motion.div
      className={s.moment}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reduce ? 0 : 0.2 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="moment-title" tabIndex={-1} className={s.momentCard} style={{ outline: 'none' }}>
        <motion.div
          ref={stampRef}
          className={s.stamp}
          initial={reduce ? { opacity: 0 } : { scale: 1.4, rotate: -8, opacity: 0 }}
          animate={reduce ? { opacity: 1 } : { scale: 1, rotate: -3, opacity: 1 }}
          transition={reduce ? { duration: 0.2 } : { type: 'spring', visualDuration: 0.45, bounce: 0.35 }}
        >
          <Illustration name="seal" alt="" width={150} priority />
        </motion.div>
        <div className={s.momentSam}>
          <Sam pose="cheer" size={120} bump={fire} alt="" />
        </div>
        <p id="moment-title" className={s.momentTitle}>
          On the record.
        </p>
        <p className={s.momentLine} aria-live="polite">
          {item.org} verified <CountUp value={hours} decimals={decimalsFor(hours)} duration={1} suffix={hours === 1 ? ' hr' : ' hrs'} delay={0.2} />
        </p>
        <div className={s.momentActions}>
          <Link href={`/me/records/${item.id}`} className={`${s.momentBtn} ${s.momentPrimary}`} onClick={onClose}>
            Share
          </Link>
          <button type="button" className={s.momentBtn} onClick={onClose}>
            Nice!
          </button>
        </div>
      </div>
      <Celebrate fire={fire} origin={stampRef} kind="leaves" />
    </motion.div>
  );
}
