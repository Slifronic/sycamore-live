'use client';

import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type RefObject } from 'react';
import s from './celebrate.module.css';

// A one-shot burst of hand-drawn leaves or hearts. Change `fire` to play it.
// Under reduced motion there is no flight, only one static sparkle for a second.
// Decorative: aria-hidden, pointer-events off.

export type CelebrateKind = 'leaves' | 'hearts';
export type CelebrateOrigin = RefObject<HTMLElement | null> | { x: number; y: number };

// Uneven, hand-made outlines on a 24-unit grid (not geometric shapes).
const LEAF = 'M12 2.4c3.5 1.5 7.7 4.9 7.2 11.2-.3 4.2-3.7 7.7-7.5 8C8.1 22 3.6 18.4 4.5 11.5 5.2 6.2 8.4 3.8 12 2.4Z';
const HEART = 'M12 21C6.2 16.6 2.8 13.1 3.2 8.7 3.5 5.5 5.9 3.4 8.7 3.6c1.5.1 2.6.9 3.3 2 .7-1.1 1.8-1.9 3.3-2 2.8-.2 5.2 1.9 5.5 5.1.4 4.4-3 7.9-8.8 12.3Z';
const TONES: Record<CelebrateKind, string[]> = {
  leaves: ['sprout', 'sun', 'sky', 'sprout'],
  hearts: ['berry', 'berry', 'sun', 'sky'],
};

type Part = { key: number; tone: string; size: number; dx: number; rise: number; fall: number; spin: number; path: string };
type Burst = { id: number; x: number; y: number; parts: Part[] };

const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

function makeParts(kind: CelebrateKind): Part[] {
  const n = 14 + Math.floor(Math.random() * 7); // 14 to 20 pieces
  const tones = TONES[kind];
  return Array.from({ length: n }, (_, key) => ({
    key,
    tone: tones[Math.floor(Math.random() * tones.length)],
    size: Math.round(rand(11, 21)),
    dx: rand(-110, 110),
    rise: rand(70, 150),
    fall: rand(60, 140),
    spin: rand(-260, 260),
    path: kind === 'hearts' ? HEART : LEAF,
  }));
}

function originPoint(o?: CelebrateOrigin) {
  if (o && 'current' in o) {
    const r = o.current?.getBoundingClientRect();
    if (r) return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  } else if (o) {
    return o;
  }
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}

export function Celebrate({ fire, origin, kind = 'leaves' }: { fire: number; origin?: CelebrateOrigin; kind?: CelebrateKind }) {
  const reduce = useReducedMotion();
  const [burst, setBurst] = useState<Burst | null>(null);
  const seen = useRef(fire);

  useEffect(() => {
    if (fire === seen.current) return;
    seen.current = fire;
    if (!fire) return;
    try {
      if ((navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive) navigator.vibrate?.(12);
    } catch {
      // Vibration is not supported here; the burst still plays.
    }
    const { x, y } = originPoint(origin);
    // Reading the origin's position is an external DOM read, and it runs once per `fire` change.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBurst({ id: fire, x, y, parts: reduce ? [] : makeParts(kind) });
  }, [fire, origin, kind, reduce]);

  useEffect(() => {
    if (!burst) return;
    const t = window.setTimeout(() => setBurst(null), 1000);
    return () => window.clearTimeout(t);
  }, [burst]);

  if (!burst) return null;
  return (
    <div className={s.layer} aria-hidden>
      {burst.parts.length === 0 ? (
        <span className={s.sparkle} style={{ left: burst.x, top: burst.y }} />
      ) : (
        burst.parts.map((p) => (
          <motion.svg
            key={`${burst.id}-${p.key}`}
            viewBox="0 0 24 24"
            width={p.size}
            height={p.size}
            className={s.piece}
            style={{ left: burst.x, top: burst.y, marginLeft: -p.size / 2, marginTop: -p.size / 2, color: `var(--${p.tone})` }}
            initial={{ x: 0, y: 0, rotate: 0, opacity: 1, scale: 0.4 }}
            animate={{ x: p.dx, y: [0, -p.rise, p.fall], rotate: p.spin, opacity: [1, 1, 0], scale: 1 }}
            transition={{
              x: { type: 'spring', stiffness: 140, damping: 12 },
              y: { duration: 0.9, times: [0, 0.4, 1], ease: ['easeOut', 'easeIn'] },
              rotate: { duration: 0.9, ease: 'easeOut' },
              opacity: { duration: 0.9, times: [0, 0.6, 1] },
              scale: { duration: 0.18 },
            }}
          >
            <path d={p.path} fill="currentColor" />
          </motion.svg>
        ))
      )}
    </div>
  );
}
