import { Sam } from '@/components/sam/Sam';
import { fmtHours } from '@/lib/hours';
import s from '@/components/vol/home/home.module.css';

// One shift checked out and waiting on its organization. Never shows as verified:
// the hours are the check-in to check-out span, marked as waiting.
export function PendingCard({ org, title, when, hours }: { org: string; title: string; when: string; hours: number | null }) {
  return (
    <section className={s.loop} aria-label={`Waiting on ${org}`}>
      <div className={s.loopSam}>
        <Sam pose="sleepy" size={76} alt="" />
      </div>
      <div className={s.loopBody}>
        <p className={s.loopTitle}>{hours && hours > 0 ? `${fmtHours(hours)} hrs waiting on ${org}` : `Waiting on ${org}`}</p>
        <p className={s.loopMeta}>
          {title} · {when}
        </p>
        <p className={s.loopNote}>They confirm it, then it counts.</p>
      </div>
    </section>
  );
}
