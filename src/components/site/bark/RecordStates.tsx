import Link from 'next/link';
import { fmtHours } from '@/lib/hours';
import type { RecordView } from '@/lib/types';
import { BarkSeal } from './art';
import h from './home.module.css';

// The two states a record link can show, side by side in the Trust hero: the
// live featured record as it reads when verified, and a sample of the same
// page after the organization withdraws a record. Same drawing as the home
// page's trust band.

const hrs = (n: number) => (Number.isInteger(n) ? n.toFixed(1) : fmtHours(n));

export function RecordStates({ r }: { r: RecordView | null }) {
  return (
    <div className={h.states}>
      <article className={h.record} aria-label={r ? `Verified record for ${r.volunteer_name}` : 'Sample verified record'}>
        <div className={h.recBody}>
          <div className={h.recHead}>
            <p className={`${h.status} ${h.ok}`}>Verified</p>
            <p className={h.recName}>{r?.volunteer_name ?? 'Ana Reyes'}</p>
            <p className={h.recHours}>
              <b>{hrs(r?.hours_total ?? 3)}</b>hours · {r?.event.title ?? 'Santa Teresa Planting, Phase 1'}
            </p>
            <p className={h.recIssuer}>Issued by {r?.org.name ?? 'Riverside Restoration Crew'}</p>
          </div>
          <BarkSeal id="seal-states" className={h.seal} />
        </div>
        <p className={h.recFoot}>
          {r?.code ? (
            <Link href={`/v/${r.code}`}>Open this record</Link>
          ) : (
            'Sample record: the live one could not be loaded just now.'
          )}
        </p>
      </article>
      <article className={`${h.record} ${h.revoked}`} aria-label="Revoked record, sample data">
        <div className={h.recBody}>
          <div className={h.recHead}>
            <p className={`${h.status} ${h.bad}`}>Revoked</p>
            <p className={h.recName}>Jonah Feldstein</p>
            <p className={h.recHours}>
              <b>2.0</b>hours · Trail mulch day
            </p>
          </div>
          <p className={h.banner}>
            <b>The organization withdrew this record.</b>
            Reason: “Logged at the wrong event.” It no longer counts as a record of service.
          </p>
        </div>
        <p className={h.recFoot}>Sample record, made-up name.</p>
      </article>
    </div>
  );
}
