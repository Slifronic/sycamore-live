'use client';

import { useEffect, useRef, useState } from 'react';
import { Celebrate } from '@/components/celebrate/Celebrate';
import { Sam } from '@/components/sam/Sam';
import c from './checkin.module.css';

// The moment right after a successful check-in: Sam cheers with a short line,
// a small leaves burst goes off, and the event is named. It is honest about
// what happened: the hours have started, and they are not verified yet.
export function CheckinMoment({ title, orgName }: { title: string; orgName: string }) {
  const [bump, setBump] = useState(0);
  const [fire, setFire] = useState(0);
  const anchor = useRef<HTMLElement>(null);
  // One short delay after mount, so Sam hops and the leaves fly as the page settles.
  useEffect(() => {
    const t = window.setTimeout(() => {
      setBump(1);
      setFire(1);
    }, 150);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <section className={c.moment} aria-labelledby="checkin-moment-title">
      <div className={c.momentSam}>
        <Sam pose="cheer" bump={bump} size={150} say="you’re in! have fun out there" />
      </div>
      <div className={c.momentText}>
        <h2 id="checkin-moment-title" className={c.momentTitle}>
          You’re checked in
        </h2>
        <p className={c.momentEvent}>{title}</p>
        <p className={c.momentNote}>
          Your hours start now. {orgName} will verify them after.
        </p>
      </div>
      <span ref={anchor} className={c.momentAnchor} aria-hidden />
      <Celebrate fire={fire} origin={anchor} kind="leaves" />
    </section>
  );
}
