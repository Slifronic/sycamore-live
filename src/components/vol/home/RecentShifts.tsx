import Link from 'next/link';
import { Icon } from '@/components/shell/icons';
import { fmtHours } from '@/lib/hours';
import type { OrgColor } from '@/components/vol/org-color';
import s from './home.module.css';

export type ShiftRow = { id: string; org: string; title: string; initials: string; color: OrgColor; activity: string; hours: number; when: string };

// The last few verified shifts, newest first. Each opens its record.
export function RecentShifts({ shifts, total }: { shifts: ShiftRow[]; total: number }) {
  if (shifts.length === 0) return null;
  return (
    <section className={s.section} aria-labelledby="shifts-title">
      <div className={s.sectionHead}>
        <h2 id="shifts-title" className={s.h2}>
          Recent verified shifts
        </h2>
        <span className={s.headLinks}>
          <Link href="/me/recap" className={s.headLink}>
            Your year <Icon name="star" size={16} />
          </Link>
          {total > shifts.length && (
            <Link href="/me/transcript" className={s.headLink}>
              See all {total}
            </Link>
          )}
        </span>
      </div>
      <ul className={s.shifts} style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {shifts.map((r) => (
          <li key={r.id}>
            <Link href={`/me/records/${r.id}`} className={s.shift}>
              {/* The organization's monogram, in its folder colour below. */}
              <span className={`${s.mono} tag-${r.color}`} aria-hidden>
                {r.initials}
              </span>
              <span className={s.shiftBody}>
                <span className={s.shiftOrg}>{r.title}</span>
                <span className={s.shiftMeta}>
                  {r.when}, {r.org}
                </span>
              </span>
              <span className={s.shiftHours}>
                {fmtHours(r.hours)}
                <span>{r.hours === 1 ? 'hr' : 'hrs'}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
