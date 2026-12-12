'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { fmtHours } from '@/lib/hours';
import { goalProgress } from '@/components/vol/home/growth';
import s from '@/components/vol/home/home.module.css';

// The personal goal, as a bar: earned hours in sprout, pending hours as a hatched
// segment labelled "waiting on <org>" (never counted as earned). No goal yet:
// a one-tap picker (20, 40, 60, or custom). Saves through the existing PATCH /api/vol/me.
const PRESETS = [20, 40, 60];

export function GoalCard({ goal, attested, pending, waitingOn }: { goal: number | null; attested: number; pending: number; waitingOn: string }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [custom, setCustom] = useState(false);

  const save = async (value: number | null) => {
    setBusy(true);
    setError('');
    const res = await fetch('/api/vol/me', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ hours_goal: value }) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false);
    if (!res?.ok) return setError(data?.error ?? 'No connection. Try again.');
    setEditing(false);
    setCustom(false);
    router.refresh();
  };

  if (!goal || editing) {
    return (
      <Picker
        goal={goal}
        busy={busy}
        error={error}
        custom={custom}
        onCustom={() => setCustom(true)}
        onPick={(n) => void save(n)}
        onCancel={goal ? () => { setEditing(false); setCustom(false); setError(''); } : undefined}
        onRemove={goal ? () => void save(null) : undefined}
      />
    );
  }

  const g = goalProgress(attested, pending, goal);
  const pendingWidth = Math.max(0, g.pendingEndPct - g.attestedPct);
  const reachedLine = g.reached ? `Goal reached: ${fmtHours(attested)} of ${goal} hrs` : `${fmtHours(attested)} of ${goal} hrs, ${fmtHours(g.toGo)} to go`;

  return (
    <div className={s.goal}>
      <div
        className={s.goalBar}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={goal}
        aria-valuenow={attested}
        aria-valuetext={`${fmtHours(attested)} of ${goal} verified hours${pending ? `, ${fmtHours(pending)} waiting on ${waitingOn}, not counted yet` : ''}`}
        aria-label="Your personal goal"
      >
        <span className={s.goalFill} style={{ width: `${g.attestedPct}%` }} />
        {pendingWidth > 0 && (
          <span className={s.goalPending} style={{ left: `${g.attestedPct}%`, width: `${pendingWidth}%` }} title={`${fmtHours(pending)} hrs waiting on ${waitingOn}, not counted yet`} />
        )}
      </div>
      <p className={s.goalText}>
        <b>{reachedLine}</b>
        <button type="button" className={s.goalEdit} onClick={() => setEditing(true)}>
          Change goal
        </button>
      </p>
    </div>
  );
}

function Picker({
  goal,
  busy,
  error,
  custom,
  onCustom,
  onPick,
  onCancel,
  onRemove,
}: {
  goal: number | null;
  busy: boolean;
  error: string;
  custom: boolean;
  onCustom: () => void;
  onPick: (n: number) => void;
  onCancel?: () => void;
  onRemove?: () => void;
}) {
  return (
    <div className={s.picker}>
      <p className={s.pickerTitle}>{goal ? 'Change your goal' : 'What’s your goal?'}</p>
      <p className={s.pickerHint}>Private, and only you see it. Verified hours fill it.</p>
      {custom ? (
        <form
          className={s.pickerCustom}
          onSubmit={(e) => {
            e.preventDefault();
            onPick(Number(new FormData(e.currentTarget).get('goal')));
          }}
        >
          <label htmlFor="goal-hours" className="sr-only">
            Goal in hours
          </label>
          <input id="goal-hours" className="input" name="goal" type="number" inputMode="numeric" min={1} max={2000} step={1} defaultValue={goal ?? 40} required autoFocus />
          <button className="btn btn-primary" disabled={busy}>
            Save goal
          </button>
        </form>
      ) : (
        <div className={s.pickerRow} role="group" aria-label="Goal in hours">
          {PRESETS.map((n) => (
            <button key={n} type="button" className={s.pickerChip} disabled={busy} onClick={() => onPick(n)}>
              {n} hrs
            </button>
          ))}
          <button type="button" className={s.pickerChip} disabled={busy} onClick={onCustom}>
            Custom
          </button>
        </div>
      )}
      {error && (
        <p className={s.pickerError} role="alert">
          {error}
        </p>
      )}
      {(onCancel || onRemove) && (
        <div className={s.pickerRow}>
          {onCancel && (
            <button type="button" className={s.goalEdit} disabled={busy} onClick={onCancel}>
              Keep {goal} hrs
            </button>
          )}
          {onRemove && (
            <button type="button" className={s.goalEdit} disabled={busy} onClick={onRemove}>
              Remove goal
            </button>
          )}
        </div>
      )}
    </div>
  );
}
