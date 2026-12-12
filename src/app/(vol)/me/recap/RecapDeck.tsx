'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Icon } from '@/components/shell/icons';
import s from './recap.module.css';

// The story carousel: native horizontal scroll-snap, one card per snap. Prev
// and Next buttons, the arrow keys, and progress segments at the top that fill
// with the scroll position. Under reduced motion the jumps are instant.

export function RecapDeck({ count, children }: { count: number; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [fill, setFill] = useState<number[]>(() => Array.from({ length: count }, (_, i) => (i === 0 ? 1 : 0)));

  // Card i is "reached" when the scroll position is at it. Segment i fills from 0 to 1 as the reader moves from card i-1 to card i.
  const measure = useCallback(() => {
    const el = track.current;
    if (!el || el.children.length < 2) return;
    const first = el.children[0] as HTMLElement;
    const second = el.children[1] as HTMLElement;
    const step = second.offsetLeft - first.offsetLeft;
    if (step <= 0) return;
    const pos = Math.min(Math.max(el.scrollLeft / step, 0), count - 1);
    setIndex(Math.round(pos));
    setFill(Array.from({ length: count }, (_, i) => Math.min(Math.max(pos - i + 1, 0), 1)));
  }, [count]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [measure]);

  // Mark the card in view, so the desktop layout can quiet its neighbours and
  // assistive tech knows which card is current.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    Array.from(el.children).forEach((c, i) => {
      if (i === index) c.setAttribute('aria-current', 'true');
      else c.removeAttribute('aria-current');
    });
  }, [index]);

  const goTo = useCallback(
    (to: number) => {
      const el = track.current;
      if (!el) return;
      const next = Math.min(Math.max(to, 0), count - 1);
      const card = el.children[next] as HTMLElement | undefined;
      if (!card) return;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      // Desktop snaps each card to the deck's left edge; the phone snaps it to the centre.
      const atStart = getComputedStyle(card).scrollSnapAlign.includes('start');
      const left = atStart ? card.offsetLeft - parseFloat(getComputedStyle(el).paddingLeft) : card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2;
      el.scrollTo({ left, behavior: reduce ? 'auto' : 'smooth' });
    },
    [count],
  );

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goTo(index + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goTo(index - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      goTo(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      goTo(count - 1);
    }
  };

  return (
    <section className={s.deck} aria-roledescription="carousel" aria-label="Your year in service" onKeyDown={onKeyDown}>
      <div className={s.progress} aria-hidden>
        {fill.map((f, i) => (
          <button key={i} type="button" tabIndex={-1} className={s.seg} onClick={() => goTo(i)}>
            <span className={s.segFill} style={{ transform: `scaleX(${f})` }} />
          </button>
        ))}
      </div>
      <div ref={track} className={s.track} tabIndex={0} aria-label="Cards. Use the arrow keys to move between them." role="group">
        {children}
      </div>
      <nav className={s.nav} aria-label="Move through the cards">
        <button type="button" className={`btn ${s.navBtn}`} onClick={() => goTo(index - 1)} disabled={index === 0} aria-label="Previous card">
          <Icon name="chevron-left" size={20} />
          <span>Prev</span>
        </button>
        <p className={s.count} aria-live="polite">
          {index + 1} of {count}
        </p>
        <button type="button" className={`btn ${s.navBtn}`} onClick={() => goTo(index + 1)} disabled={index >= count - 1} aria-label="Next card">
          <span>Next</span>
          <Icon name="chevron-right" size={20} />
        </button>
      </nav>
    </section>
  );
}
