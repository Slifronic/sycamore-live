'use client';

import Image from 'next/image';
import { motion, useAnimate, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { SPRING } from '@/components/motion/tokens';
import s from './sam.module.css';

// Sam, the sycamore-seed mascot. The poses are hand-drawn webp art in public/art/sam
// (transparent). Never redraw Sam in SVG.

export type SamPose = 'wave' | 'cheer' | 'sleepy' | 'proud' | 'highfive' | 'float';

export type SamHandle = { cheer: () => void };

// Measured pixel sizes of each pose file. Each pose keeps its own ratio, and the
// reserved box matches the file, so nothing shifts when it loads.
const POSE_PX: Record<SamPose, { w: number; h: number }> = {
  wave: { w: 388, h: 467 },
  cheer: { w: 418, h: 466 },
  sleepy: { w: 378, h: 450 },
  proud: { w: 369, h: 475 },
  highfive: { w: 396, h: 480 },
  float: { w: 364, h: 480 },
};

export type SamProps = {
  pose: SamPose;
  /** Rendered height in px (default 120). The width follows the pose's own ratio. */
  size?: number;
  /** 3s gentle bob of about 3px (default true). */
  idle?: boolean;
  /** Speech-bubble text, set in Caveat. The bubble springs in when it changes. */
  say?: string;
  priority?: boolean;
  /** Alt text. Empty (the default) means decorative. */
  alt?: string;
  /** Change this number to make Sam cheer, for example from a click handler. */
  bump?: number;
  className?: string;
  /** Exposes `cheer()` for an imperative hop. */
  ref?: Ref<SamHandle>;
};

export function Sam({ pose, size = 120, idle = true, say, priority = false, alt = '', bump, className, ref }: SamProps) {
  const reduce = useReducedMotion();
  const still = !!reduce;
  const [hopScope, animateHop] = useAnimate<HTMLDivElement>();
  const { w, h } = POSE_PX[pose];

  // Spring hop with a wobble. Skipped under reduced motion.
  const cheer = useCallback(() => {
    if (still || !hopScope.current) return;
    // Keyframes can't take a spring (springs accept two keyframes only), so use an overshoot curve.
    void animateHop(
      hopScope.current,
      { y: [0, -26, 0], rotate: [0, -7, 5, -3, 0], scale: [1, 1.06, 0.98, 1] },
      { duration: 0.8, times: [0, 0.4, 0.75, 1], ease: [0.34, 1.56, 0.64, 1] },
    );
  }, [still, hopScope, animateHop]);

  useImperativeHandle(ref, () => ({ cheer }), [cheer]);

  // Cheer when the pose changes to cheer, or when `bump` changes. Mounting does not cheer.
  const prevPose = useRef(pose);
  const prevBump = useRef(bump);
  useEffect(() => {
    if (prevPose.current === pose) return;
    prevPose.current = pose;
    if (pose === 'cheer') cheer();
  }, [pose, cheer]);
  useEffect(() => {
    if (prevBump.current === bump) return;
    prevBump.current = bump;
    cheer();
  }, [bump, cheer]);

  const bobOn = idle && !still;
  const breatheOn = pose === 'sleepy' && !still;

  return (
    <div className={`${s.sam} ${className ?? ''}`} style={{ ['--sam-size' as string]: `${size}px` }}>
      {say && (
        <motion.div
          key={say}
          className={s.bubble}
          initial={{ opacity: 0, scale: 0.6, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={still ? { duration: 0 } : SPRING}
        >
          <span className="hand">{say}</span>
        </motion.div>
      )}
      <div ref={hopScope} className={s.hop}>
        <motion.div
          className={s.bob}
          animate={bobOn ? { y: [0, -3, 0] } : { y: 0 }}
          transition={bobOn ? { duration: 3, repeat: Infinity, ease: 'easeInOut' } : { duration: 0 }}
        >
          <motion.div
            className={s.breathe}
            animate={breatheOn ? { scaleY: [1, 1.015, 1] } : { scaleY: 1 }}
            transition={breatheOn ? { duration: 4, repeat: Infinity, ease: 'easeInOut' } : { duration: 0 }}
          >
            <Image
              src={`/art/sam/sam-${pose}.webp`}
              width={w}
              height={h}
              alt={alt}
              priority={priority}
              className={s.img}
              draggable={false}
            />
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
