import { ACTIVITY_LABEL } from "@/lib/types";
import { fmtDay } from "@/lib/format";
import { fmtHours } from "@/lib/hours";
import type { CrewEvent } from "@/lib/crew";
import { KudosButton } from "./KudosButton";
import s from "./crew.module.css";

// One shared shift, written as a row in a log: the event, the org, then the date
// and activity in plain words. The disclosure is one line: up to five avatars, the
// count, the kudos total so far, then "See all" (the summary itself). Opening it
// lists everyone, each with a kudos heart.
// Only the first name and last initial reach the page, never more.

const STACK = 5;

export function CrewCard({ event: ev }: { event: CrewEvent }) {
  const n = ev.people.length;
  const shown = ev.people.slice(0, STACK);
  const more = n - shown.length;
  const total = ev.people.reduce((sum, p) => sum + p.kudos, 0);
  return (
    <article className={s.card}>
      <p className={s.org}>{ev.org}</p>
      <h2 className={s.event}>{ev.event}</h2>
      <p className={s.meta}>
        Verified {fmtDay(ev.starts_at)}, {ACTIVITY_LABEL[ev.activity]}
      </p>

      <details className={s.people}>
        <summary className={s.peopleSummary}>
          <span className={s.stack} aria-hidden>
            {shown.map((p) => (
              <span key={p.id} className={s.avatar}>
                {p.initials}
              </span>
            ))}
            {more > 0 && (
              <span className={`${s.avatar} ${s.avatarMore}`}>+{more}</span>
            )}
          </span>
          <span className={s.crewCount}>
            {n === 1
              ? "1 of your crew was there"
              : `${n} of your crew were there`}
          </span>
          {total > 0 && (
            <span className={s.rowKudos}>
              <svg
                width={14}
                height={14}
                viewBox="0 0 24 24"
                fill="currentColor"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
              </svg>
              {total}
              <span className={s.rowKudosSr}> kudos in total</span>
            </span>
          )}
          <span className={s.seeAll}>{n === 1 ? "See who" : `See all ${n}`}</span>
        </summary>
        <ul className={s.peopleList}>
          {ev.people.map((p) => (
            <li key={p.id} className={s.personRow}>
              <div className={s.personText}>
                <span className={s.avatar} aria-hidden>
                  {p.initials}
                </span>
                <span>
                  <strong>{p.name}</strong>
                  <span className={s.personHrs}>
                    {" "}
                    · {fmtHours(p.hours)} {p.hours === 1 ? "hr" : "hrs"}
                  </span>
                </span>
              </div>
              <KudosButton
                recordId={p.id}
                name={p.name}
                count={p.kudos}
                given={p.given}
              />
            </li>
          ))}
        </ul>
      </details>
    </article>
  );
}
