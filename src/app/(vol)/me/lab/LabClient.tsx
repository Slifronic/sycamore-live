'use client';

import { useRef, useState } from 'react';
import { Sam, type SamHandle, type SamPose } from '@/components/sam/Sam';
import { Celebrate, type CelebrateKind } from '@/components/celebrate/Celebrate';
import { CountUp } from '@/components/motion/CountUp';
import { Illustration } from '@/components/art/Illustration';
import s from './lab.module.css';

const POSES: SamPose[] = ['wave', 'cheer', 'sleepy', 'proud', 'highfive', 'float'];
const TOKENS = ['--sprout', '--sprout-soft', '--on-sprout', '--sun', '--sun-soft', '--berry', '--berry-soft', '--sky', '--seed'];

export function LabClient() {
  const samRef = useRef<SamHandle>(null);
  const [bump, setBump] = useState(0);
  const [fire, setFire] = useState(0);
  const [kind, setKind] = useState<CelebrateKind>('leaves');
  const anchor = useRef<HTMLDivElement>(null);

  const celebrate = (k: CelebrateKind) => {
    setKind(k);
    setFire((n) => n + 1);
  };

  return (
    <div className={s.lab}>
      <header className={s.head}>
        <p className="eyebrow">Dev lab</p>
        <h1 className="figure">Lively foundation</h1>
        <p className="muted small">Every component and state from docs/UI-KIT.md, for QA. Not linked from the app.</p>
      </header>

      <section className={s.block} aria-labelledby="lab-poses">
        <h2 id="lab-poses" className="eyebrow">Sam poses (idle bob on)</h2>
        <div className={s.row}>
          {POSES.map((p) => (
            <figure key={p} className={s.cell}>
              <Sam pose={p} size={120} />
              <figcaption className="small muted">{p}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className={s.block} aria-labelledby="lab-states">
        <h2 id="lab-states" className="eyebrow">States</h2>
        <div className={s.row}>
          <figure className={s.cell}>
            <Sam pose="wave" say="you did this!" size={120} />
            <figcaption className="small muted">speech bubble</figcaption>
          </figure>
          <figure className={s.cell}>
            <Sam ref={samRef} pose="proud" size={120} />
            <figcaption className="small muted">imperative ref</figcaption>
            <button type="button" className="btn" onClick={() => samRef.current?.cheer()}>Cheer (ref)</button>
          </figure>
          <figure className={s.cell}>
            <Sam pose="cheer" bump={bump} size={120} />
            <figcaption className="small muted">bump key</figcaption>
            <button type="button" className="btn" onClick={() => setBump((n) => n + 1)}>Cheer (bump)</button>
          </figure>
          <figure className={s.cell}>
            <Sam pose="sleepy" size={120} say="shh, resting" />
            <figcaption className="small muted">sleepy breathe</figcaption>
          </figure>
          <figure className={s.cell}>
            <Sam pose="float" size={120} idle={false} />
            <figcaption className="small muted">idle off</figcaption>
          </figure>
        </div>
      </section>

      <section className={s.block} aria-labelledby="lab-celebrate">
        <h2 id="lab-celebrate" className="eyebrow">Celebrate</h2>
        <div ref={anchor} className={s.row}>
          <button type="button" className="btn btn-primary" onClick={() => celebrate('leaves')}>Leaves burst</button>
          <button type="button" className="btn" onClick={() => celebrate('hearts')}>Hearts burst</button>
        </div>
        <Celebrate fire={fire} kind={kind} origin={anchor} />
      </section>

      <section className={s.block} aria-labelledby="lab-count">
        <h2 id="lab-count" className="eyebrow">Count-up hours</h2>
        <p className="figure"><CountUp value={36.5} decimals={1} suffix=" hrs" /></p>
      </section>

      <section className={s.block} aria-labelledby="lab-art">
        <h2 id="lab-art" className="eyebrow">Illustration (Sam art until the scenes land)</h2>
        <Illustration name="sam/sam-float" alt="" width={200} height={264} />
      </section>

      <section className={s.block} aria-labelledby="lab-tokens">
        <h2 id="lab-tokens" className="eyebrow">Tokens (current theme)</h2>
        <ul className={s.swatches}>
          {TOKENS.map((t) => (
            <li key={t} className={s.swatch}>
              <span className={s.chip} style={{ background: `var(${t})` }} aria-hidden />
              <code className="small">{t}</code>
            </li>
          ))}
        </ul>
        <p className={`hand ${s.sample}`}>Caveat for short notes, like this one.</p>
      </section>
    </div>
  );
}
