'use client';

import { useActionState, useState, useTransition } from 'react';
import { inviteCoordinator, removeMember, revokeInvite, rotatePin, setPinSignIn, signOutEverywhere } from './actions';
import s from './settings.module.css';

export function InviteForm() {
  const [state, action, pending] = useActionState(inviteCoordinator, null);
  return (
    <form action={action} className={s.invite}>
      <label htmlFor="invite-email" className="small" style={{ fontWeight: 600 }}>
        Add a coordinator by email
      </label>
      <div className={s.inviteRow}>
        <input id="invite-email" name="email" type="email" className="input" placeholder="name@yourorg.org" autoComplete="off" required maxLength={200} />
        <button className="btn btn-primary" disabled={pending}>
          {pending ? 'Adding…' : 'Add'}
        </button>
      </div>
      <span className="hint">They sign in with Google using this email. No PIN to share.</span>
      {state?.error && <p className="notice notice-red">{state.error}</p>}
      {state?.ok && (
        <p className="notice" role="status">
          {state.ok}
        </p>
      )}
    </form>
  );
}

export function MemberButton({ accountId, email, label }: { accountId?: string; email?: string; label: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="btn btn-quiet btn-sm"
      aria-label={label}
      disabled={pending}
      onClick={() => start(() => (accountId ? removeMember(accountId) : revokeInvite(email!)))}
    >
      {pending ? '…' : 'Remove'}
    </button>
  );
}

export function PinSwitch({ on }: { on: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" className={`btn ${on ? '' : 'btn-quiet'}`} disabled={pending} onClick={() => start(() => setPinSignIn(!on))}>
      {pending ? 'Saving…' : on ? 'Turn off PIN sign-in' : 'Turn PIN sign-in back on'}
    </button>
  );
}

export function RotatePin() {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState(rotatePin, null);
  return (
    <div className="stack">
      <p className="small muted">
        Makes a new PIN and signs out every PIN session. Use it if the PIN was shared, or after someone you removed from the team may have known it.
        Removing a coordinator ends their Google sign-in, but not a PIN sign-in, so make a new PIN then too.
      </p>
      {confirming ? (
        <form action={action} className="stack">
          <p className="notice" role="alert">
            The current PIN stops working right away. Anyone signed in with it is signed out.
          </p>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn" data-tone="danger" disabled={pending}>
              {pending ? 'Making…' : 'Yes, make a new PIN'}
            </button>
            <button type="button" className="btn btn-quiet" onClick={() => setConfirming(false)} disabled={pending}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button type="button" className="btn btn-quiet" onClick={() => setConfirming(true)}>
          Make a new PIN
        </button>
      )}
      {state?.error && <p className="notice notice-red">{state.error}</p>}
      {state?.ok && (
        <p className="notice" role="status">
          {state.ok}
        </p>
      )}
    </div>
  );
}

export function SignOutEverywhere() {
  const [state, action, pending] = useActionState(signOutEverywhere, null);
  return (
    <form action={action} className="stack">
      <button className="btn" data-tone="danger" disabled={pending}>
        {pending ? 'Signing out…' : 'Sign out everywhere else'}
      </button>
      {state?.error && <p className="notice notice-red">{state.error}</p>}
      {state?.ok && (
        <p className="notice" role="status">
          {state.ok}
        </p>
      )}
    </form>
  );
}
