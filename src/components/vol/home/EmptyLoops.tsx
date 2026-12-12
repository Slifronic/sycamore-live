import Link from 'next/link';
import { Illustration } from '@/components/art/Illustration';
import s from './home.module.css';

// Nothing checked in, waiting, or coming up. One warm line and the one action on this block.
export function EmptyLoops() {
  return (
    <div className={s.emptyLoops}>
      <Illustration name="empty-events" alt="" width={220} className={s.emptyArt} />
      <p className={s.emptyTitle}>Nothing on the calendar yet</p>
      <p className={s.emptyHint}>Save one event you can make and it lands here.</p>
      <Link href="/discover" className={s.emptyAction}>
        Find something this week
      </Link>
    </div>
  );
}
