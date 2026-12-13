'use client';

import { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Celebrate } from '@/components/celebrate/Celebrate';
import { Icon } from '@/components/shell/icons';
import s from './discover.module.css';

// "I'm going" (saved_event). The caller owns the state and the request: this
// button only shows the press (scale .97 on a spring), fills at once when it
// turns on, and fires a small leaves burst on a volunteer's first save.
// Rollback on a failed request is the caller's job, so the button reflects `on`.
export function GoingButton({
  on,
  title,
  onToggle,
  firstSave = false,
  size = 'sm',
  wide = false,
  className = '',
}: {
  on: boolean;
  title: string;
  onToggle: () => void;
  /** True when this is the volunteer's first save ever: the leaves burst plays. */
  firstSave?: boolean;
  size?: 'sm' | 'lg';
  wide?: boolean;
  className?: string;
}) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [fire, setFire] = useState(0);
  const reduce = useReducedMotion();
  return (
    <>
      <motion.button
        ref={anchor}
        type="button"
        // motion adds tabindex="0" for press gestures on the server only; setting it
        // here keeps server and client HTML the same (no hydration mismatch).
        tabIndex={0}
        aria-pressed={on}
        aria-label={on ? `Remove ${title} from your going list` : `I'm going to ${title}`}
        className={`${s.going} ${size === 'lg' ? s.goingLg : ''} ${on ? s.goingOn : ''} ${wide ? s.wide : ''} ${className}`}
        whileTap={reduce ? undefined : { scale: 0.97 }}
        transition={{ type: 'spring', visualDuration: 0.15, bounce: 0 }}
        onClick={() => {
          if (!on && firstSave) setFire((n) => n + 1);
          onToggle();
        }}
      >
        <Icon name={on ? 'check' : 'plus'} size={size === 'lg' ? 20 : 16} />
        <span>{on ? 'Going' : 'I’m going'}</span>
      </motion.button>
      <Celebrate fire={fire} origin={anchor} kind="leaves" />
    </>
  );
}
