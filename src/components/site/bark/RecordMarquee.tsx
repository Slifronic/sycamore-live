'use client';

import { useEffect, useRef } from 'react';
import { BarkBand } from './BarkBand';
import { prefersReducedMotion, schedule, unschedule } from './frame';
import h from './home.module.css';

// Two rows of sample records drifting in opposite directions, scrubbed by the
// page's own scroll (no autoplay: it moves only while you scroll). Each row is
// the set three times so the -33% start never shows an edge. Reduced motion:
// the rows stay put.

export type Tile = { name: string; org: string; event: string; hours: string; revoked?: boolean };

function Set_({ tiles, hidden }: { tiles: Tile[]; hidden?: boolean }) {
  return (
    <div className={h.mqSet} aria-hidden={hidden || undefined}>
      {tiles.map((t) => (
        <div key={t.name + t.event} className={h.tile}>
          <div className={h.tileTop}>
            <span className={`${h.status} ${t.revoked ? h.bad : h.ok}`}>{t.revoked ? 'Revoked' : 'Verified'}</span>
            <span className={h.tileH}>{t.hours}</span>
          </div>
          <b>{t.name}</b>
          <span className={h.tileO}>
            {t.org}
            <br />
            {t.event}
          </span>
        </div>
      ))}
    </div>
  );
}

export function RecordMarquee({ rows, caption, label }: { rows: [Tile[], Tile[]]; caption: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = ref.current;
    if (!mq || prefersReducedMotion()) return;
    const rowEls = Array.from(mq.querySelectorAll<HTMLElement>('[data-dir]'));
    let on = false;
    const upd = () => {
      const off = (window.innerHeight - mq.getBoundingClientRect().top) * 0.28;
      for (const r of rowEls) r.style.transform = `translate3d(calc(-33.333% + ${(off * Number(r.dataset.dir)).toFixed(1)}px),0,0)`;
    };
    const io = new IntersectionObserver(
      (e) => {
        on = e[0].isIntersecting;
        if (on) schedule(upd);
      },
      { rootMargin: '200px 0px' },
    );
    io.observe(mq);
    const onScroll = () => on && schedule(upd);
    const onResize = () => schedule(upd);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    upd();
    return () => {
      io.disconnect();
      unschedule(upd);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <div ref={ref} className={h.marquee} role="region" aria-label={label}>
      <BarkBand seed={77} className={h.barkMq} />
      <div className={h.mqRows}>
        {rows.map((tiles, i) => (
          <div key={i} className={h.mqRow} data-dir={i ? -1 : 1}>
            <Set_ tiles={tiles} />
            <Set_ tiles={tiles} hidden />
            <Set_ tiles={tiles} hidden />
          </div>
        ))}
      </div>
      <p className={`${h.wrap} ${h.mqCap}`}>{caption}</p>
    </div>
  );
}
