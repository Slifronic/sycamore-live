import { fmtHours } from '@/lib/hours';
import { ROLE_LABEL, type RecordView } from '@/lib/types';

// The record wording from the shared contract, used on /me/records/[id] and
// the public /v/<code> page. Every value comes from the attested record.

export const longDate = (ymd: string) =>
  new Date(`${ymd}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' });

export const roleWords = (role: RecordView['role']) => ROLE_LABEL[role].toLowerCase();

// contactBelow: the page shows the organization's contact card right after, so the phone isn't repeated here.
export function RecordWording({ r, className, fineClassName, contactBelow = false }: { r: RecordView; className?: string; fineClassName?: string; contactBelow?: boolean }) {
  return (
    <>
      <p className={className}>
        {/* Two bold runs only: who attests, and how much. */}
        <strong>{r.org.name}</strong> states that {r.volunteer_name} served as {roleWords(r.role)} at {r.event.title} on {longDate(r.event.date)}, for{' '}
        <strong>{fmtHours(r.hours_total)} attested hours</strong>:{' '}
        {fmtHours(r.hours_captured)} captured by check-in and check-out
        {r.hours_adjusted != null && (
          <>
            , adjusted to {fmtHours(r.hours_adjusted)} by {r.adjusted_by}: “{r.adjustment_reason?.trim()}”
          </>
        )}
        {/* A reason that already ends a sentence ("…by the team lead.") doesn't get a second period. */}
        {r.hours_adjusted != null && /[.!?]$/.test(r.adjustment_reason?.trim() ?? '') ? '' : '.'} The organization confirmed this when it closed the event.
      </p>
      <p className={fineClassName}>
        SycaMore Live recorded these hours and did not observe the work itself. Questions about this service go to {r.org.name}{contactBelow ? ' (contact below)' : ` at ${r.org.contact_phone}`}.
      </p>
    </>
  );
}
