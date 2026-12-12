import type { ReactNode } from 'react';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { funnelDisplay, funnelSans } from './fonts';
import s from './site.module.css';

/** Skip link, sticky header, the page, the footer: every marketing page.
    The Bark brand's tokens and fonts are scoped to this element, so the app,
    /v/ records, /w/ walk-in and /signin keep their own look. */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className={`${s.shell} ${funnelDisplay.variable} ${funnelSans.variable}`}>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" tabIndex={-1} className={s.main}>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
