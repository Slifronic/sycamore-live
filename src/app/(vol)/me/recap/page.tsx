import type { Metadata } from 'next';
import { connection } from 'next/server';
import Link from 'next/link';
import { requireVolunteer } from '@/lib/vol-data';
import { loadRecap, pacificYear } from '@/lib/recap';
import { requestNow } from '@/lib/format';
import { Illustration } from '@/components/art/Illustration';
import { Icon } from '@/components/shell/icons';
import { RecapDeck } from './RecapDeck';
import { RecapCards, recapCardCount } from './Cards';
import s from './recap.module.css';

export const metadata: Metadata = { title: 'Year in service', robots: { index: false, follow: false } };
export const instant = false;

// Year in Service: the volunteer's own year as swipeable story cards. Counts
// attested hours only and is always free. ?year=2025 works for any year that
// has records; a year with none shows the empty state.

export default async function RecapPage({ searchParams }: { searchParams: Promise<{ year?: string | string[] }> }) {
  await connection(); // the year and "now" are per request
  const sp = await searchParams;
  const current = pacificYear(requestNow());
  const raw = Number(Array.isArray(sp.year) ? sp.year[0] : sp.year);
  const year = Number.isInteger(raw) && raw >= 2000 && raw <= current ? raw : current;
  const vol = await requireVolunteer(`/me/recap${year === current ? '' : `?year=${year}`}`);
  const recap = await loadRecap(vol.id, year);
  const firstName = vol.name.split(' ')[0] ?? vol.name;
  const sharePath = `/me/recap/share-image?year=${year}`;

  return (
    <div className={s.page}>
      <p className={s.back}>
        <Link href="/me" className={s.backLink}>
          <Icon name="chevron-left" size={18} />
          Home
        </Link>
      </p>

      {recap.empty ? (
        <section className={s.empty} aria-labelledby="recap-empty">
          <div className={s.emptyCopy}>
            <h1 id="recap-empty" className={s.display}>
              No verified hours in {year} yet
            </h1>
            <p className={s.lede}>Shifts show up here once an organization confirms them. Find one and your year starts to fill in.</p>
            <Link href="/discover" className={`btn btn-primary ${s.emptyAction}`}>
              Find your first shift
            </Link>
          </div>
          <Illustration name="empty-events" alt="" width={300} className={s.emptyArt} />
        </section>
      ) : (
        <>
          <h1 className={s.srOnly}>Your {year} in service</h1>
          <RecapDeck count={recapCardCount(recap)}>
            <RecapCards recap={recap} firstName={firstName} sharePath={sharePath} />
          </RecapDeck>
        </>
      )}
    </div>
  );
}
