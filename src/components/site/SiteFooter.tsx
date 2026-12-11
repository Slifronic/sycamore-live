import Link from 'next/link';
import { FOOTER_GROUPS } from './nav';
import { BarkLogo } from './bark/art';
import s from './footer.module.css';

const LEGAL = [
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' },
  { href: '/data', label: 'Your data' },
  { href: '/licenses', label: 'Licenses' },
] as const;

// The Bark footer, on pith: the canopy tile and the one-line promise beside
// the link groups from nav.ts (legal as a fourth), then the small print about
// the demo over a rule.

export function SiteFooter() {
  return (
    <footer className={s.footer}>
      <div className={s.inner}>
        <div className={s.row}>
          <div className={s.about}>
            <Link href="/" className={s.brand} aria-label="SycaMore Live home">
              <BarkLogo size={32} />
              SycaMore
            </Link>
            <p className={s.blurb}>Volunteer hours captured at the event, confirmed by the organization, and checkable by anyone with the link.</p>
          </div>

          <nav aria-label="Footer" className={s.groups}>
            {FOOTER_GROUPS.map((g) => (
              <div key={g.title}>
                <p className={s.groupTitle}>{g.title}</p>
                <ul>
                  {g.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href}>{l.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div>
              <p className={s.groupTitle}>Legal</p>
              <ul>
                {LEGAL.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href}>{l.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          </nav>
        </div>

        <div className={s.bottom}>
          <p>
            SycaMore Live is a student project, built at Cal Hacks 13.0 (Oct 23–25, 2026) and running as a demo. Photos on this site are AI-generated, not
            pictures of real events or people. Product screens and drawings use demo data, and every name in them is made up.
          </p>
          <p>Essential cookies only, to keep you signed in. No tracking or ads.</p>
        </div>
      </div>
    </footer>
  );
}
