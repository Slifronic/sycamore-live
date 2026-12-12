// One requestAnimationFrame for the whole marketing site. The hero peel, the
// record marquee and the count-ups queue work here and run in the same frame,
// so no two components ever drive their own loops.

type Task = (t: number) => void;

const tasks = new Set<Task>();
let rafId = 0;

function run(t: number) {
  rafId = 0;
  const list = [...tasks];
  tasks.clear();
  for (const f of list) f(t);
}

/** Run `fn` on the next frame (once; queue it again to keep going). */
export function schedule(fn: Task) {
  tasks.add(fn);
  if (!rafId) rafId = requestAnimationFrame(run);
}

/** Drop a queued task, e.g. when its component unmounts. */
export function unschedule(fn: Task) {
  tasks.delete(fn);
  if (!tasks.size && rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
}

export const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = () => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
