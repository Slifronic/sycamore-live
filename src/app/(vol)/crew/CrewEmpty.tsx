import Link from 'next/link';
import { Sam } from '@/components/sam/Sam';
import { plural } from '@/lib/format';
import s from './crew.module.css';

// Sharing is on, but no shifts from the crew show yet. Sam, one warm line, one button.
// With a crew but no recent shifts, the line says so; with no crew, it says how one grows.

export function CrewEmpty({ count }: { count: number }) {
  return (
    <section className={s.empty} aria-labelledby="crew-empty-title">
      <Sam pose="wave" size={144} />
      <h2 id="crew-empty-title" className={s.emptyText}>
        {count === 0 ? 'Your crew shows up after your first shared shift' : 'No shifts from your crew in the last 60 days'}
      </h2>
      <p className={s.emptySub}>
        {count === 0
          ? 'Volunteer at an event, then the people you work alongside appear here once they share too.'
          : `${plural(count, 'person', 'people')} in your crew, but nobody has a verified shift lately.`}
      </p>
      <Link href="/discover" className={s.cta}>
        Find an event
      </Link>
    </section>
  );
}
