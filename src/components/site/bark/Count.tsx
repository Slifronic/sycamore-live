'use client';

import { useEffect, useRef } from 'react';
import { prefersReducedMotion, schedule, unschedule } from './frame';

// A number that counts up once, the first time it scrolls into view. The true
// value is what the server renders, so print, no-JS and reduced motion all see
// it; only a number still below the fold is reset to zero before it counts.

export function Count({ value, decimals = 0, className }: { value: number; decimals?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || el.getBoundingClientRect().top < window.innerHeight) return;
    el.textContent = (0).toFixed(decimals);
    let t0 = 0;
    const tick = (now: number) => {
      if (!t0) t0 = now;
      const k = Math.min(1, (now - t0) / 1100);
      const e = 1 - Math.pow(1 - k, 3);
      el.textContent = (k < 1 ? value * e : value).toFixed(decimals);
      if (k < 1) schedule(tick);
    };
    const io = new IntersectionObserver(
      (es) => {
        if (!es[0].isIntersecting) return;
        io.disconnect();
        schedule(tick);
      },
      { threshold: 0.45 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      unschedule(tick);
      el.textContent = value.toFixed(decimals);
    };
  }, [value, decimals]);

  return (
    <span ref={ref} className={className}>
      {value.toFixed(decimals)}
    </span>
  );
}
