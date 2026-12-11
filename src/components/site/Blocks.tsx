import Image from 'next/image';
import { illo, type IlloName } from './media';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Icon } from '../shell/icons';
import { BarkBand } from './bark/BarkBand';
import s from './site.module.css';

// Server building blocks shared by every marketing page, in the Bark brand.
// One rhythm everywhere: a title, a one-line lede beside it, then the content.

/** A title whose lines rise out of a mask on load (hero-entrance.md). Visible at rest. */
export function RiseTitle({ lines, className, as: As = 'h1', id }: { lines: ReactNode[]; className?: string; as?: 'h1' | 'h2'; id?: string }) {
  return (
    <As className={className ?? s.pageTitle} id={id}>
      {lines.map((l, i) => (
        <span key={i} className={s.ln}>
          <span style={{ ['--i' as string]: i }}>{l}</span>{' '}
        </span>
      ))}
    </As>
  );
}

export function PageHero({
  eyebrow,
  title,
  lede,
  children,
  art,
}: {
  eyebrow: string;
  title: ReactNode[];
  lede?: ReactNode;
  children?: ReactNode;
  art?: ReactNode;
  /** Kept for older call sites; the Bark hero has no botanical motif. */
  motif?: string;
  /** Kept for older call sites. */
  ambient?: boolean;
}) {
  return (
    <section className={s.pageHero} aria-labelledby="page-title">
      <div className={`${s.wrap} ${art ? s.pageHeroGrid : ''}`}>
        <div className={s.pageHeroText}>
          <p className={`${s.eyebrow} ${s.fade}`}>{eyebrow}</p>
          <RiseTitle lines={title} id="page-title" />
          {lede && (
            <p className={`${s.lede} ${s.fade}`} style={{ ['--d' as string]: '0.28s' }}>
              {lede}
            </p>
          )}
          {children && (
            <div className={`${s.heroExtra} ${s.fade}`} style={{ ['--d' as string]: '0.38s' }}>
              {children}
            </div>
          )}
        </div>
        {art && (
          <div className={`${s.pageHeroArt} ${s.fade}`} style={{ ['--d' as string]: '0.2s' }}>
            {art}
          </div>
        )}
      </div>
    </section>
  );
}

/** Title on the left, the one-line lede on the right (the Bark section head).
    `eyebrow` is kept for call sites but not shown: no label over every heading. */
export function SectionHead({
  title,
  lede,
  id,
  action,
}: {
  eyebrow?: string;
  title: ReactNode;
  lede?: ReactNode;
  id?: string;
  action?: ReactNode;
}) {
  return (
    <div className={`${s.head} ${action ? s.headRow : ''}`}>
      <div className={s.headText}>
        <h2 className={s.h2} id={id}>
          {title}
        </h2>
        {lede && <p className={s.lede}>{lede}</p>}
      </div>
      {action}
    </div>
  );
}

/** A page section with the standard head. `well` sets it on the deeper pith band. */
export function Section({
  id,
  eyebrow,
  title,
  lede,
  action,
  well,
  children,
  label,
}: {
  id: string;
  eyebrow?: string;
  title?: ReactNode;
  lede?: ReactNode;
  action?: ReactNode;
  well?: boolean;
  children: ReactNode;
  label?: string;
  /** Kept for older call sites; ignored. */
  sprigs?: unknown;
}) {
  const titled = Boolean(title);
  return (
    <section
      className={`${s.section} ${well ? s.well : ''}`}
      data-well={well || undefined}
      aria-labelledby={titled ? `${id}-title` : undefined}
      aria-label={titled ? undefined : label}
      id={id}
    >
      <div className={s.wrap}>
        {titled && <SectionHead eyebrow={eyebrow} title={title} lede={lede} id={`${id}-title`} action={action} />}
        {children}
      </div>
    </section>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={s.textLink}>
      {children}
    </Link>
  );
}

/** Short facts with a check icon. */
export function Facts({ items }: { items: ReactNode[] }) {
  return (
    <ul className={s.facts}>
      {items.map((it, i) => (
        <li key={i}>
          <Icon name="check" size={18} />
          <span>{it}</span>
        </li>
      ))}
    </ul>
  );
}

/** The closing call to action: centred title, one line, two buttons, in a
    pale window peeled out of dark bark (the home page's close, everywhere). */
export function CtaBand({
  title = 'Put your next event on the record.',
  text = 'Set-up takes about a minute, then a practice event teaches the rest. Volunteers never pay.',
  primary = { href: '/org/start', label: 'Start free' },
  secondary = { href: '/join', label: 'Join as a volunteer' },
  note = 'Free while SycaMore Live is a student demo. Nothing is charged.',
}: {
  title?: string;
  text?: string;
  primary?: { href: string; label: string };
  secondary?: { href: string; label: string };
  note?: string;
}) {
  return (
    <section className={s.cta} aria-labelledby="cta-title">
      <BarkBand seed={108} window />
      <div className={s.wrap}>
        <div className={s.ctaCard} data-bark-window="">
          <h2 className={s.ctaTitle} id="cta-title">
            {title}
          </h2>
          <p className={s.ctaText}>{text}</p>
          <div className={s.ctas}>
            <Link href={primary.href} className="btn btn-primary btn-big">
              {primary.label}
            </Link>
            <Link href={secondary.href} className="btn btn-big">
              {secondary.label}
            </Link>
          </div>
          {note && <p className={s.ctaNote}>{note}</p>}
        </div>
      </div>
    </section>
  );
}

export { s as siteStyles };

/** An AI-generated botanical illustration (see public/media/README.md). */
export function Illo({ name, size = 112, className }: { name: IlloName; size?: number; className?: string }) {
  return (
    <span className={`${s.illo} ${className ?? ''}`} style={{ width: size }} aria-hidden="true">
      <Image src={illo(name)} alt="" fill sizes={`${size}px`} />
    </span>
  );
}
