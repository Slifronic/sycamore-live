import Link from 'next/link';
import { requireVolunteer } from '@/lib/vol-data';
import { crewCount, crewFeed, crewSharing } from '@/lib/crew';
import { plural } from '@/lib/format';
import { Illustration } from '@/components/art/Illustration';
import { Stagger } from '@/components/motion/Stagger';
import { CrewEmpty } from './CrewEmpty';
import { CrewFeed } from './CrewFeed';
import { CrewOptIn, CrewStopSharing } from './CrewOptIn';
import s from './crew.module.css';

export const metadata = {
  title: 'Crew',
  description: 'Verified shifts from the people you’ve volunteered with, if they and you share.',
};

// The crew: people you've worked an event with who also share. Their verified
// shifts, newest first, with kudos. Sharing is opt-in and off until you choose.
// Only attested hours appear here.

export const instant = false;

export default async function CrewPage() {
  const vol = await requireVolunteer('/crew');
  const sharing = await crewSharing(vol.id);
  const [count, feed] = sharing.on ? await Promise.all([crewCount(vol.id), crewFeed(vol.id, 0)]) : [0, { events: [], hasMore: false }];
  const countText = !sharing.on ? 'Sharing is off' : count ? plural(count, 'person', 'people') : 'No one yet';

  return (
    <Stagger className={s.page}>
      <header className={s.head}>
        <h1 className={s.title}>Your crew</h1>
        <p className={`${s.count} ${s.headCount}`}>{countText}</p>
      </header>

      {/* On phones this column is transparent; on wide screens it is the side column. */}
      <aside className={s.side} aria-label="Crew summary">
        <div className={s.huddle}>
          <Illustration name="crew-huddle" alt="" width={256} />
        </div>
        <div className={s.summary}>
          <p className={s.sideCount}>{countText}</p>
          <p className={s.sideState}>
            {sharing.on ? 'Crew sharing is on. Your crew sees your verified shifts only.' : 'Crew sharing is off. Nobody sees your shifts.'}
          </p>
          <div className={s.sideLinks}>
            <Link href="/me/account" className={s.link}>
              Change in Me
            </Link>
            {sharing.on && <CrewStopSharing />}
          </div>
        </div>
      </aside>

      <div className={s.main}>
        {!sharing.on && <CrewOptIn minor={sharing.minor} guardianOk={sharing.guardianOk} />}

        {sharing.on && feed.events.length === 0 && <CrewEmpty count={count} />}
        {sharing.on && feed.events.length > 0 && <CrewFeed initial={feed.events} hasMore={feed.hasMore} />}
      </div>
    </Stagger>
  );
}
