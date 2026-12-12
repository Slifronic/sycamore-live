'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { LIGHT, field, paint, platesUnder, smooth, type Plate } from './paint';
import { finePointer, prefersReducedMotion, schedule, unschedule } from './frame';
import h from './home.module.css';

// The one memorable thing on the site: a field of sycamore bark plates over the
// signed record. Under a mouse, plates flip and lift away to show the record
// and the evidence slips beneath. Touch and reduced motion get the calm still
// state: the record and slips already uncovered, nothing moving.
//
// The server renders the copy, the record and the slips as plain HTML; the
// canvas is empty until this script paints it, so without JavaScript the
// content simply shows on the pale ground. Hooks into the markup by data
// attributes: data-peel="copy" | "copy-sm" | "sub" | "record", data-slip
// (data-hide marks the one slip left under the bark to be found).

const SEED = 1207;

export function BarkHero({ children, labelledBy }: { children: ReactNode; labelledBy: string }) {
  const hero = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const sec = hero.current;
    const cv = canvas.current;
    const ctx = cv?.getContext('2d');
    if (!sec || !cv || !ctx) return;

    const RM = prefersReducedMotion();
    const FINE = finePointer();
    const live = FINE && !RM;
    // Touch without reduced motion: still at rest, and a tap peels the plates
    // around it for a moment before they settle back.
    const tap = !FINE && !RM;
    const q = <T extends Element>(sel: string) => sec.querySelector<T>(sel);
    const recEl = q<HTMLElement>('[data-peel="record"]');

    let W = 0;
    let H = 0;
    let dpr = 1;
    let plates: Plate[] = [];
    let f: ReturnType<typeof field> | null = null;
    let tex: HTMLCanvasElement | null = null;
    let R = 160;
    let cell = 72;
    let last = 0;
    let running = false;
    let built = false;
    let dead = false;
    let recOpen = !live;
    // The hidden slip fades with the plates over it, so the gaps between plates
    // never show a sliver of it at rest.
    let hideEl: HTMLElement | null = null;
    let hideCover: Plate[] = [];
    const ptr = { x: 0, y: 0, on: false, px: 0, py: 0 };

    const narrow = () => window.innerWidth < 700;
    const copyEl = () => q<HTMLElement>(narrow() ? '[data-peel="copy-sm"]' : '[data-peel="copy"]');

    function pinRect(r: DOMRect | null | undefined, pad: number, set: Set<Plate>) {
      if (!r || !r.width || !f) return;
      const c = cv!.getBoundingClientRect();
      platesUnder(f, r.left - c.left - pad, r.top - c.top - pad, r.right - c.left + pad, r.bottom - c.top + pad, set);
    }

    // The copy's layout box, ignoring the entrance transforms (lines rise, the
    // sub fades up), so the clearing is measured where the text comes to rest.
    function restRect(el: HTMLElement, base: HTMLElement, br: DOMRect, w = el.offsetWidth): DOMRect {
      let x = 0;
      let y = 0;
      let n: HTMLElement | null = el;
      while (n && n !== base) {
        x += n.offsetLeft;
        y += n.offsetTop;
        n = n.offsetParent as HTMLElement | null;
      }
      if (n !== base) return el.getBoundingClientRect();
      return new DOMRect(br.left + x, br.top + y, w, el.offsetHeight);
    }

    // The rects of the text itself, line by line (a block's own box is as wide
    // as its column, which would clear plates well away from the words), moved
    // to where the entrance transforms leave them at rest.
    function lineRects(el: HTMLElement, base: HTMLElement, br: DOMRect): DOMRect[] {
      const rest = restRect(el, base, br);
      const cur = el.getBoundingClientRect();
      const dx = rest.left - cur.left;
      const dy = rest.top - cur.top;
      const range = document.createRange();
      range.selectNodeContents(el);
      const out: DOMRect[] = [];
      for (const r of range.getClientRects()) if (r.width > 1 && r.height > 1) out.push(new DOMRect(r.left + dx, r.top + dy, r.width, r.height));
      range.detach();
      return out.length ? out : [rest];
    }

    // From 600px up, a clearing of pith under every line of copy: headline,
    // sub, buttons and the small print. Plates sit around it, never under text.
    function clearCopy(set: Set<Plate>, pad: number) {
      const base = q<HTMLElement>('[data-peel="clear"]');
      if (!base || window.innerWidth < 600) return;
      const br = base.getBoundingClientRect();
      base.querySelectorAll<HTMLElement>('h1 > span > span').forEach((t) => lineRects(t, base, br).forEach((r) => pinRect(r, pad, set)));
      base.querySelectorAll<HTMLElement>('[data-peel="copy"] > *').forEach((el) => {
        if (el.tagName === 'P') lineRects(el, base, br).forEach((r) => pinRect(r, pad, set));
        else el.querySelectorAll<HTMLElement>('a').forEach((a) => pinRect(restRect(a, base, br), pad, set));
      });
    }

    function pins(entrance: boolean) {
      if (!f) return;
      const set = new Set<Plate>();
      // A calm margin round the copy, and the plates actually under its text.
      // The hidden slip may keep a margin plate, never one under the text.
      const clear = new Set<Plate>();
      clearCopy(clear, 18);
      clear.forEach((pl) => set.add(pl));
      const under = new Set<Plate>();
      clearCopy(under, 0);
      const ce = copyEl();
      // Small screens get a wider clear margin: their plates are small and sit close to the text.
      const pad = narrow() ? 12 : 4;
      pinRect(ce?.getBoundingClientRect(), pad, set);
      if (narrow()) {
        pinRect(q('[data-peel="sub"]')?.getBoundingClientRect(), pad, set);
        pinRect(q('h1')?.getBoundingClientRect(), pad, set);
      }
      const rec = new Set<Plate>();
      pinRect(recEl?.getBoundingClientRect(), 4, rec);
      rec.forEach((pl) => set.add(pl));

      const t0 = performance.now();
      const cb = cv!.getBoundingClientRect();
      const ox = (ce?.getBoundingClientRect().left ?? cb.left) - cb.left;
      // Evidence slips are readable at rest. With a mouse, one stays under the
      // bark to be found; the hint line tells the visitor to look.
      for (const pl of plates) pl.rest = 0;
      const shown = new Set<Plate>();
      sec!.querySelectorAll<HTMLElement>('[data-slip]').forEach((sl) => {
        const r = sl.getBoundingClientRect();
        if (!r.width) return;
        if (live && sl.dataset.hide) return;
        pinRect(r, 6, shown);
      });
      shown.forEach((pl) => set.add(pl));
      // Copy text, the record and visible slips always win: a plate they share with the hidden slip stays lifted.
      hideEl = null;
      hideCover = [];
      if (live)
        sec!.querySelectorAll<HTMLElement>('[data-slip][data-hide]').forEach((sl) => {
          const cover = new Set<Plate>();
          pinRect(sl.getBoundingClientRect(), 0, cover);
          // The plates over it stay on the bark: a small group (two to four on
          // desktop) that hides the slip until the pointer lifts one.
          const r = sl.getBoundingClientRect();
          const c = cv!.getBoundingClientRect();
          const mx = r.left - c.left + r.width / 2;
          const my = r.top - c.top + r.height / 2;
          const free = [...cover].filter((pl) => !shown.has(pl) && !under.has(pl) && !rec.has(pl));
          free.forEach((pl) => set.delete(pl));
          hideCover = free.sort((a, b) => Math.hypot(a.cx - mx, a.cy - my) - Math.hypot(b.cx - mx, b.cy - my)).slice(0, 4);
          hideEl = sl;
        });
      // No lone plates adrift in a clearing: a plate with fewer than three
      // resting neighbours lifts with the clearing, so the bark is a field with
      // a clearing, not scattered tiles. The group over the hidden slip stays
      // whole when it has at least two plates.
      const keep = new Set<Plate>(hideCover.length >= 2 ? hideCover : []);
      // Phones keep the gentler rule: their bark is bands, not a field.
      const dense = W >= 700;
      const need = dense ? 3 : 2;
      const near = cell * (dense ? 2.05 : 1.9);
      for (let pass = 0; pass < (dense ? 3 : 2); pass++) {
        const free = plates.filter((pl) => !set.has(pl));
        for (const pl of free) {
          if (keep.has(pl)) continue;
          let n = 0;
          for (const o of free) if (o !== pl && !set.has(o) && Math.hypot(o.cx - pl.cx, o.cy - pl.cy) < near && ++n >= need) break;
          if (n < need) set.add(pl);
        }
      }
      // From tablet up, a patch of bark cut off from the field by the clearings
      // (the channel between the copy and the record) lifts too, except the
      // small group over the hidden slip. Nothing floats on its own.
      if (dense) {
        const alive = plates.filter((pl) => !set.has(pl));
        const seen = new Set<Plate>();
        for (const s0 of alive) {
          if (seen.has(s0)) continue;
          const comp = [s0];
          seen.add(s0);
          for (let i = 0; i < comp.length; i++)
            for (const o of alive) if (!seen.has(o) && Math.hypot(o.cx - comp[i].cx, o.cy - comp[i].cy) < near) (seen.add(o), comp.push(o));
          if (comp.some((pl) => pl.bbox[0] <= 0 || pl.bbox[1] <= 0 || pl.bbox[2] >= W || pl.bbox[3] >= H)) continue;
          for (const pl of comp) if (!keep.has(pl)) set.add(pl);
        }
      }
      for (const pl of plates) {
        const was = pl.pin;
        pl.pin = set.has(pl);
        if (pl.pin && !was && entrance) {
          pl.p = 0;
          pl.enterAt = t0 + 120 + Math.min(520, Math.abs(pl.cx - ox) * 0.4 + pl.seedR * 180);
          pl.dir = -Math.PI / 2 + (pl.seedR - 0.5) * 1.6;
        }
      }
    }

    function settle() {
      for (const pl of plates) pl.p = pl.pin ? 1 : pl.rest;
    }

    function build(entrance: boolean) {
      const b = cv!.getBoundingClientRect();
      W = Math.round(b.width);
      H = Math.round(b.height);
      if (!W || !H) return;
      dpr = Math.min(window.devicePixelRatio || 1, FINE ? 2 : 1.5);
      cv!.width = Math.round(W * dpr);
      cv!.height = Math.round(H * dpr);
      // Desktop plates are about 55px wide and 75px tall (the field stretches
      // them 1.4x), so the bark reads as a rich field round a clearing rather
      // than a thin border.
      cell = W < 700 ? Math.max(46, W / 8) : Math.max(50, Math.min(56, W / 27));
      R = cell * (W < 700 ? 2.3 : 3.3);
      f = field(W, H, cell, SEED, 1.4, LIGHT.plates.length);
      plates = f.plates;
      tex = document.createElement('canvas');
      tex.width = cv!.width;
      tex.height = cv!.height;
      const t = tex.getContext('2d')!;
      t.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint(t, plates, W, H, LIGHT, SEED);
      pins(entrance && live);
      if (!(entrance && live)) settle();
      built = true;
      render();
      kick();
    }

    function syncHide() {
      if (!hideEl) return;
      // Nothing left over it: show it like the other slips rather than lose it.
      let m = hideCover.length ? 0 : 1;
      for (const pl of hideCover) if (pl.p > m) m = pl.p;
      hideEl.style.opacity = String(Math.min(1, m * 5));
    }

    function render() {
      if (!tex) return;
      syncHide();
      ctx!.setTransform(1, 0, 0, 1, 0, 0);
      ctx!.clearRect(0, 0, cv!.width, cv!.height);
      ctx!.drawImage(tex, 0, 0);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      const holes = new Path2D();
      let any = false;
      for (const pl of plates)
        if (pl.p > 0.02) {
          holes.addPath(pl.hole);
          any = true;
        }
      if (any) {
        ctx!.globalCompositeOperation = 'destination-out';
        ctx!.fill(holes);
        ctx!.globalCompositeOperation = 'source-over';
      }
      for (const pl of plates) {
        const p = pl.p;
        if (p <= 0.02 || p >= 0.995) continue;
        const a = 1 - smooth(0.78, 1, p);
        if (a < 0.01) continue;
        const lift = 34 * p;
        const ox = Math.cos(pl.dir) * lift;
        const oy = Math.sin(pl.dir) * lift - 10 * p;
        const rot = pl.spin * 0.22 * p;
        const flip = Math.max(0.18, Math.cos(p * 1.35));
        const grow = 1 + 0.1 * p;
        const [x0, y0, x1, y1] = pl.bbox;
        const w = x1 - x0;
        const hh = y1 - y0;
        if (w < 1 || hh < 1) continue;
        const tf = (dx: number, dy: number) => {
          ctx!.translate(pl.cx + dx, pl.cy + dy);
          ctx!.rotate(pl.dir);
          ctx!.scale(flip, grow);
          ctx!.rotate(-pl.dir + rot);
          ctx!.translate(-pl.cx, -pl.cy);
        };
        // A hard contact shadow, then a soft one, on the pale layer below.
        ctx!.save();
        ctx!.globalAlpha = 0.26 * a;
        tf(ox * 0.35 + 6 * p, oy * 0.35 + 16 * p);
        ctx!.fillStyle = '#2f2914';
        ctx!.fill(pl.drawn);
        ctx!.restore();
        ctx!.save();
        ctx!.globalAlpha = 0.14 * a;
        tf(ox * 0.2 + 14 * p, oy * 0.2 + 30 * p);
        ctx!.scale(1.04, 1.04);
        ctx!.fillStyle = '#2f2914';
        ctx!.fill(pl.drawn);
        ctx!.restore();
        // Edge thickness: the broken rim shows as the plate tips up.
        ctx!.save();
        ctx!.globalAlpha = a;
        tf(ox - Math.cos(pl.dir) * 5 * p, oy - Math.sin(pl.dir) * 5 * p + 3 * p);
        ctx!.fillStyle = '#8b7752';
        ctx!.fill(pl.drawn);
        ctx!.restore();
        // The plate turning over: its pale underside takes over as it flips.
        ctx!.save();
        ctx!.globalAlpha = a;
        tf(ox, oy);
        ctx!.clip(pl.drawn);
        ctx!.drawImage(tex, x0 * dpr, y0 * dpr, w * dpr, hh * dpr, x0, y0, w, hh);
        ctx!.fillStyle = `rgba(246,240,222,${0.75 * smooth(0.15, 0.85, p)})`;
        ctx!.fillRect(x0, y0, w, hh);
        ctx!.lineWidth = 4;
        ctx!.strokeStyle = `rgba(255,250,236,${0.8 * p})`;
        ctx!.stroke(pl.drawn);
        ctx!.restore();
      }
    }

    function step(now: number) {
      if (dead) return;
      const dt = last ? Math.min(3, (now - last) / 16.67) : 1;
      last = now;
      const up = 1 - Math.pow(1 - 0.16, dt);
      const down = 1 - Math.pow(1 - 0.05, dt);
      const pinUp = 1 - Math.pow(1 - 0.14, dt);
      let busy = false;
      const mvx = ptr.x - ptr.px;
      const mvy = ptr.y - ptr.py;
      ptr.px = ptr.x;
      ptr.py = ptr.y;
      for (const pl of plates) {
        let tgt: number;
        if (pl.pin) {
          if (pl.enterAt && now < pl.enterAt) {
            tgt = 0;
            busy = true;
          } else tgt = 1;
        } else {
          if (ptr.on) {
            const dx = pl.cx - ptr.x;
            const dy = pl.cy - ptr.y;
            const d = Math.hypot(dx, dy);
            if (d < R) {
              const k = 1 - smooth(R * 0.3, R, d);
              if (k > pl.peak) pl.peak = k;
              pl.hold = now + 1700;
              pl.dir = Math.atan2(dy + mvy * 4, dx + mvx * 4);
            }
          }
          if (now < pl.hold) {
            tgt = Math.max(pl.peak, pl.rest);
            busy = true;
          } else {
            pl.peak = 0;
            tgt = pl.rest;
          }
        }
        const k = tgt > pl.p ? (pl.pin ? pinUp : up) : down;
        pl.p += (tgt - pl.p) * k;
        if (Math.abs(tgt - pl.p) < 0.002) pl.p = tgt;
        else busy = true;
      }
      render();
      if (busy) schedule(step);
      else {
        running = false;
        last = 0;
      }
    }

    function kick() {
      if (RM || !built || dead) return;
      if (!running) {
        running = true;
        last = 0;
        schedule(step);
      }
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      const b = cv.getBoundingClientRect();
      ptr.x = e.clientX - b.left;
      ptr.y = e.clientY - b.top;
      if (!ptr.on) {
        ptr.px = ptr.x;
        ptr.py = ptr.y;
      }
      ptr.on = true;
      kick();
    };
    const onLeave = () => {
      ptr.on = false;
      kick();
    };
    // Tap to peel. Pointer events only and passive: a drag stays a scroll, and
    // only a short, still touch counts as a tap.
    const down = { x: 0, y: 0, t: 0, on: false };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      down.x = e.clientX;
      down.y = e.clientY;
      down.t = performance.now();
      down.on = true;
    };
    const onCancel = () => {
      down.on = false;
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' || !down.on) return;
      down.on = false;
      const now = performance.now();
      if (now - down.t > 450 || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) return;
      const b = cv.getBoundingClientRect();
      const x = e.clientX - b.left;
      const y = e.clientY - b.top;
      for (const pl of plates) {
        if (pl.pin) continue;
        const dx = pl.cx - x;
        const dy = pl.cy - y;
        const d = Math.hypot(dx, dy);
        if (d >= R) continue;
        pl.peak = Math.max(pl.peak, 1 - smooth(R * 0.3, R, d));
        pl.hold = now + 1100;
        pl.dir = Math.atan2(dy, dx);
      }
      kick();
    };
    // Keyboard: focus inside the record peels it open, so a focus ring is never under bark.
    const onFocus = () => {
      if (recOpen) return;
      recOpen = true;
      pins(false);
      for (const pl of plates) if (pl.pin) pl.p = 1;
      render();
      kick();
    };

    if (live) {
      sec.addEventListener('pointermove', onMove, { passive: true });
      sec.addEventListener('pointerleave', onLeave);
    }
    if (tap) {
      sec.addEventListener('pointerdown', onDown, { passive: true });
      sec.addEventListener('pointerup', onUp, { passive: true });
      sec.addEventListener('pointercancel', onCancel, { passive: true });
    }
    recEl?.addEventListener('focusin', onFocus);
    sec.dataset.live = live ? 'peel' : tap ? 'tap' : 'still';

    build(true);

    let lastW = 0;
    let lastH = 0;
    let timer = 0;
    const ro = new ResizeObserver(() => {
      const b = cv.getBoundingClientRect();
      if (Math.abs(b.width - lastW) < 2 && Math.abs(b.height - lastH) < 48) return;
      lastW = b.width;
      lastH = b.height;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => build(false), 140);
    });
    ro.observe(sec);

    // The copy can change size without the section doing so (font swap, wrap):
    // re-pin the clearing whenever its box changes.
    let lastCopy = '';
    const copyBox = q<HTMLElement>('[data-peel="clear"]');
    const roCopy = new ResizeObserver(() => {
      if (!copyBox || dead || !built) return;
      const sig = `${copyBox.offsetWidth}x${copyBox.offsetHeight}`;
      if (sig === lastCopy) return;
      lastCopy = sig;
      repin();
    });
    if (copyBox) roCopy.observe(copyBox);

    // Web fonts change the copy's size: re-pin once they land.
    function repin() {
      pins(false);
      if (!live) settle();
      render();
      kick();
    }
    document.fonts?.ready.then(() => {
      if (dead || !built) return;
      repin();
    });

    return () => {
      dead = true;
      unschedule(step);
      ro.disconnect();
      roCopy.disconnect();
      window.clearTimeout(timer);
      sec.removeEventListener('pointermove', onMove);
      sec.removeEventListener('pointerleave', onLeave);
      sec.removeEventListener('pointerdown', onDown);
      sec.removeEventListener('pointerup', onUp);
      sec.removeEventListener('pointercancel', onCancel);
      recEl?.removeEventListener('focusin', onFocus);
      if (hideEl) hideEl.style.opacity = '';
      delete sec.dataset.live;
      plates = [];
      tex = null;
      f = null;
    };
  }, []);

  return (
    <section ref={hero} className={h.hero} id="top" aria-labelledby={labelledBy}>
      <canvas ref={canvas} className={h.bark} aria-hidden="true" />
      {children}
    </section>
  );
}
