'use client';

import { useEffect, useRef } from 'react';
import { Icon } from '@/components/shell/icons';
import s from './volunteers.module.css';

/**
 * The list's own search (name or email), separate from ⌘K. Pressing `f`
 * focuses it from anywhere on the page, the way `/` opens ⌘K. A plain GET
 * form, so it works before hydration and without JavaScript.
 */
export function SearchBox({ q, tab, sort, dir }: { q: string; tab: string; sort: string; dir: string | null }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'f' || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      ref.current?.focus();
      ref.current?.select();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <form className={s.search} role="search" action="/org/volunteers">
      {tab !== 'all' && <input type="hidden" name="tab" value={tab} />}
      {sort !== 'recent' && <input type="hidden" name="sort" value={sort} />}
      {dir && <input type="hidden" name="dir" value={dir} />}
      <Icon name="search" size={16} />
      <input
        ref={ref}
        className="input"
        type="search"
        name="q"
        defaultValue={q}
        placeholder="Name or email"
        aria-label="Search volunteers by name or email"
        aria-keyshortcuts="f"
        maxLength={80}
      />
      <kbd className={s.kbd} aria-hidden>
        F
      </kbd>
    </form>
  );
}
