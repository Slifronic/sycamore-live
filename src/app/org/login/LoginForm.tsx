'use client';

import { useActionState } from 'react';
import { signIn } from '../actions';
import s from '../auth.module.css';

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signIn, null);
  return (
    <form action={action} className="stack">
      {next !== '/org' && <input type="hidden" name="next" value={next} />}
      <label htmlFor="org-email" className="small" style={{ fontWeight: 600 }}>Organization email</label>
      <input
        id="org-email"
        name="email"
        type="email"
        className={`input ${s.email}`}
        autoComplete="email"
        autoFocus
        inputMode="email"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={200}
        required
      />
      <span className="hint">The organization’s contact email, or a coordinator’s.</span>
      <label htmlFor="pin" className="small" style={{ fontWeight: 600 }}>PIN</label>
      <input
        id="pin"
        name="pin"
        className={`input ${s.pin}`}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        pattern="[0-9]{6}"
        required
      />
      {state?.error && <p className="notice notice-red">{state.error}</p>}
      <button className="btn btn-primary btn-big" disabled={pending}>
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}
