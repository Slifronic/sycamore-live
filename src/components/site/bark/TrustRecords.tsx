'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { prefersReducedMotion } from './frame';
import h from './home.module.css';

// The trust band's two records, one at a time: a verified one and a revoked
// one, chosen with a two-button toggle (aria-pressed). Without JavaScript both
// records show, one under the other. The verified record's seal presses in
// once, the first time it scrolls into view; above the fold or under reduced
// motion it is simply there.

export function TrustRecords({ verified, revoked }: { verified: ReactNode; revoked: ReactNode }) {
  const [show, setShow] = useState<'valid' | 'revoked' | null>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Hydrated: switch from "both records" to the toggle. A microtask keeps the
    // first client render identical to the server's.
    queueMicrotask(() => setShow('valid'));
    const seal = root.current?.querySelector<SVGElement>('[data-seal]');
    if (!seal || prefersReducedMotion() || seal.getBoundingClientRect().top < window.innerHeight) return;
    seal.classList.add(h.sealWait);
    const io = new IntersectionObserver(
      (es) => {
        if (!es[0].isIntersecting) return;
        seal.classList.remove(h.sealWait);
        io.disconnect();
      },
      { threshold: 0.45 },
    );
    io.observe(seal);
    return () => {
      io.disconnect();
      seal.classList.remove(h.sealWait);
    };
  }, []);

  return (
    <div ref={root}>
      <div className={h.toggle} role="group" aria-label="Show a record" hidden={show === null}>
        <button type="button" aria-pressed={show === 'valid'} onClick={() => setShow('valid')}>
          A verified record
        </button>
        <button type="button" aria-pressed={show === 'revoked'} onClick={() => setShow('revoked')}>
          A revoked record
        </button>
      </div>
      <div className={h.recs}>
        <div hidden={show === 'revoked'}>{verified}</div>
        <div hidden={show === 'valid'}>{revoked}</div>
      </div>
    </div>
  );
}
