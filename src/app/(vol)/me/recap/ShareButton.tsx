'use client';

import { useState } from 'react';
import { Icon } from '@/components/shell/icons';
import s from './recap.module.css';

// Shares the story image itself. The image route needs the owner's session,
// so a link would 401 for whoever receives it: send the PNG as a file where the
// browser can, otherwise download it. Nothing is sent anywhere by the page.

export function ShareButton({ path, title, className }: { path: string; title: string; className?: string }) {
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  function download(blob: Blob) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'sycamore-year-in-service.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  async function onClick() {
    if (busy) return;
    setBusy(true);
    setMsg('Making your image…');
    try {
      const res = await fetch(path, { credentials: 'same-origin' });
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      const file = new File([blob], 'sycamore-year-in-service.png', { type: 'image/png' });
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title });
          setMsg('Shared.');
        } catch (e) {
          setMsg((e as Error).name === 'AbortError' ? '' : 'Couldn’t open sharing. Saving the image instead.');
          if ((e as Error).name !== 'AbortError') download(blob);
        }
      } else {
        download(blob);
        setMsg('Image saved. Post it anywhere.');
      }
    } catch {
      setMsg('Couldn’t make the image. Try again in a moment.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className={className} onClick={onClick} aria-busy={busy} disabled={busy}>
        <Icon name="share" size={18} />
        <span>Share your year</span>
      </button>
      <p className={s.shareMsg} role="status" aria-live="polite">
        {msg}
      </p>
    </>
  );
}
