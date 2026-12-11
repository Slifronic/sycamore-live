'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { prefersReducedMotion, schedule, unschedule } from './frame';

// The roster-verify frame plays its one fix the first time it scrolls into
// view: the missing check-out is filled in with its reason and the total goes
// from 19.9 to 22.9. The server renders the fixed state, so it is what shows
// without JavaScript, above the fold, and under reduced motion.

export function VerifyFrame({ className, children, label }: { className: string; children: ReactNode; label: string }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    const tot = el?.querySelector<HTMLElement>('[data-total]');
    if (!el || !tot || prefersReducedMotion() || el.getBoundingClientRect().top < window.innerHeight) return;
    const from = Number(tot.dataset.from);
    const to = Number(tot.dataset.total);
    el.dataset.state = 'open';
    tot.textContent = from.toFixed(1);
    let timer = 0;
    let t0 = 0;
    const tick = (now: number) => {
      if (!t0) t0 = now;
      const k = Math.min(1, (now - t0) / 700);
      const e = 1 - Math.pow(1 - k, 3);
      tot.textContent = (from + (to - from) * e).toFixed(1);
      if (k < 1) schedule(tick);
    };
    const io = new IntersectionObserver(
      (es) => {
        if (!es[0].isIntersecting) return;
        io.disconnect();
        timer = window.setTimeout(() => {
          el.dataset.state = 'fixed';
          schedule(tick);
        }, 700);
      },
      { threshold: 0.45 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
      unschedule(tick);
      el.dataset.state = 'fixed';
      tot.textContent = to.toFixed(1);
    };
  }, []);

  return (
    <article ref={ref} className={className} data-state="fixed" aria-label={label}>
      {children}
    </article>
  );
}
