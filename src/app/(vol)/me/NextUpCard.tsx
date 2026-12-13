import Link from 'next/link';
import { Icon } from '@/components/shell/icons';
import s from '@/components/vol/home/home.module.css';

export type NextUpView = { slug: string; title: string; date: string; month: string; day: string; time: string; org: string; saved: boolean };

// The next event they saved (or the next one at an org they've served with).
// The whole card is the link to the event.
export function NextUpCard({ next }: { next: NextUpView }) {
  return (
    <Link href={`/discover/${next.slug}`} className={`${s.next} hover-lift`}>
      <span className={s.nextDate} aria-hidden>
        <span>{next.month}</span>
        <b>{next.day}</b>
      </span>
      <span className={s.nextBody}>
        <span className={s.nextEyebrow}>{next.saved ? 'Up next' : 'Coming up'}</span>
        <span className={s.nextTitle}>{next.title}</span>
        <span className={s.nextMeta}>
          {next.date} at {next.time} · {next.org}
        </span>
      </span>
      <Icon name="chevron-right" size={20} className={s.nextChev} />
    </Link>
  );
}
