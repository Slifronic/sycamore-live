"use client";

import { useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Celebrate } from "@/components/celebrate/Celebrate";
import { toast } from "@/components/shell/Toast";
import { giveKudos, undoKudos } from "./actions";
import s from "./crew.module.css";

// The heart. It fills and counts up at once (optimistic), then takes the server's
// count. If the server refuses, it goes back to where it was, says why on the card,
// and raises a toast. Giving kudos bursts hearts from the button.

type State = { given: boolean; count: number };

// A heart outline, drawn to match the 24px icon grid in shell/icons.tsx (lucide heart, ISC).
// Move it into icons.tsx as "heart" when that file is next open.
function Heart({ filled }: { filled: boolean }) {
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  );
}

export function KudosButton({
  recordId,
  name,
  count,
  given,
}: {
  recordId: string;
  name: string;
  count: number;
  given: boolean;
}) {
  const [st, setSt] = useState<State>({ given, count });
  const [err, setErr] = useState("");
  const cur = useRef<State>(st);
  const latest = useRef(0);
  const anchor = useRef<HTMLButtonElement>(null);
  const [fire, setFire] = useState(0);
  const reduce = useReducedMotion();

  const set = (next: State) => {
    cur.current = next;
    setSt(next);
  };

  async function press() {
    const prev = cur.current;
    const next: State = {
      given: !prev.given,
      count: prev.count + (prev.given ? -1 : 1),
    };
    const turn = ++latest.current;
    setErr("");
    set(next);
    if (next.given) setFire((n) => n + 1);
    const res = next.given
      ? await giveKudos(recordId)
      : await undoKudos(recordId);
    if (turn !== latest.current) return; // a newer tap has already taken over
    if (!res.ok) {
      set(prev);
      const msg = res.error || "Check your connection and try again.";
      setErr(`Kudos didn’t save. ${msg}`);
      toast.error("Kudos didn’t save", { body: msg });
      return;
    }
    set({ given: res.given, count: res.count });
  }

  return (
    <>
      <button
        ref={anchor}
        type="button"
        className={s.heart}
        aria-pressed={st.given}
        aria-label={`${st.given ? `Take back your kudos for ${name}` : `Give ${name} kudos`} (${st.count})`}
        title={
          st.given ? `Take back your kudos for ${name}` : `Give ${name} kudos`
        }
        onClick={press}
      >
        <Heart filled={st.given} />
        {/* No number until the first kudos: a "0" reads as nobody cared. */}
        {st.count > 0 && (
          <span className={s.heartCount} aria-hidden>
            {/* Keyed on the count, so each change springs in from below. */}
            <motion.span
              key={st.count}
              style={{ display: "inline-block" }}
              initial={reduce ? false : { y: 8, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={
                reduce
                  ? { duration: 0 }
                  : { type: "spring", visualDuration: 0.3, bounce: 0.25 }
              }
            >
              {st.count}
            </motion.span>
          </span>
        )}
        <span className="sr-only">
          kudos for {name}, {st.count}
          {st.given ? ", you gave one" : ""}
        </span>
      </button>
      {err && (
        <p className={s.err} role="status">
          {err}
        </p>
      )}
      <Celebrate fire={fire} origin={anchor} kind="hearts" />
    </>
  );
}
