'use client';

import { useEffect, useRef } from 'react';
import { DARK, field, paint, platesUnder, type Plate } from './paint';
import h from './home.module.css';

// The same bark in canopy greens, drawn once (and again on resize), behind a
// dark band. With `window`, every plate covering the element marked
// data-bark-window in the same parent is punched out, so that element sits in
// the pale layer under the bark, as if the bark had been peeled back there.
// Nothing moves; reduced motion needs no special case.

export function BarkBand({ seed, window: punch = false, className }: { seed: number; window?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const dk = ref.current;
    const parent = dk?.parentElement;
    if (!dk || !parent || !dk.getContext) return;
    let dead = false;

    const draw = () => {
      if (dead) return;
      const b = dk.getBoundingClientRect();
      const W = Math.round(b.width);
      const H = Math.round(b.height);
      if (!W || !H) return;
      const d = Math.min(window.devicePixelRatio || 1, 1.5);
      dk.width = Math.round(W * d);
      dk.height = Math.round(H * d);
      const c = dk.getContext('2d');
      if (!c) return;
      c.setTransform(d, 0, 0, d, 0, 0);
      const cell = W < 700 ? (punch ? Math.max(30, W / 12) : Math.max(46, W / 8)) : Math.max(56, Math.min(112, W / (punch ? 20 : 14)));
      const f = field(W, H, cell, seed, 1.4, DARK.plates.length);
      paint(c, f.plates, W, H, DARK, seed);
      if (!punch) return;
      const card = parent.querySelector<HTMLElement>('[data-bark-window]');
      if (!card) return;
      const cb = card.getBoundingClientRect();
      const pad = W < 700 ? 4 : 20;
      const set = new Set<Plate>();
      platesUnder(f, cb.left - b.left - pad, cb.top - b.top - pad, cb.right - b.left + pad, cb.bottom - b.top + pad, set);
      // Drop stranded plates (fewer than two neighbours left) so no islands float in the pale layer.
      for (let pass = 0; pass < 2; pass++) {
        const keep = f.plates.filter((pl) => !set.has(pl));
        keep.forEach((pl) => {
          let n = 0;
          for (const q of keep) if (q !== pl && Math.hypot(q.cx - pl.cx, q.cy - pl.cy) < cell * 1.7) n++;
          if (n < 2) set.add(pl);
        });
      }
      const holes = new Path2D();
      set.forEach((pl) => holes.addPath(pl.hole));
      c.globalCompositeOperation = 'destination-out';
      c.fill(holes);
      c.globalCompositeOperation = 'source-over';
    };

    let w0 = 0;
    let h0 = 0;
    const ro = new ResizeObserver(() => {
      const r = dk.getBoundingClientRect();
      if (Math.abs(r.width - w0) > 2 || Math.abs(r.height - h0) > 2) {
        w0 = r.width;
        h0 = r.height;
        draw();
      }
    });
    ro.observe(dk);
    document.fonts?.ready.then(draw);
    return () => {
      dead = true;
      ro.disconnect();
    };
  }, [seed, punch]);

  return <canvas ref={ref} className={`${h.barkDark} ${className ?? ''}`} aria-hidden="true" />;
}
