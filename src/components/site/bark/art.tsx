// Small drawn pieces of the Bark brand, as plain server-rendered SVG: the
// canopy tile logo (four bark plates, one peeled back to the pith), the seal,
// the QR sample, and the icons the home page uses.

export function BarkLogo({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} className={className} aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="9" fill="#163a28" />
      <path d="M6.2 7.6c3.4-1.7 7.4-2 10.2-.7.8 2.6-.3 5.4-2.9 7.1-2.8.5-5.8-.1-8.2-1.8-.7-1.6-.4-3.3.9-4.6z" fill="#c9ae84" />
      <path d="M19.4 6.3c2.4-.3 4.8.4 6.5 1.8.7 3 .3 6.2-1.2 8.6-2.3.3-4.6-.3-6.3-1.7-.6-3-.3-6 1-8.7z" fill="#a6b098" />
      <path d="M6.4 16.2c2.8 1.1 5.6 1.3 8.2.9 1.4 2.4 1.6 5.6.4 8.4-2.7.4-5.6-.4-7.8-2.4-1-2.2-1.3-4.6-.8-6.9z" fill="#c8c59d" />
      <path d="M17.6 18.6c2.4-.5 5-.3 7.4.6.5 2.3.1 4.6-1.1 6.4-2.4.7-5 .5-7.3-.7-.4-2.2-.1-4.4 1-6.3z" fill="#f1ecdf" />
    </svg>
  );
}

/** The verified seal. `id` must be unique on the page (it names the text path). */
export function BarkSeal({ id, className, stamp }: { id: string; className?: string; stamp?: boolean }) {
  return (
    <svg className={className} viewBox="0 0 120 120" aria-hidden="true" focusable="false" data-seal={stamp || undefined}>
      <defs>
        <path id={id} d="M60,60 m-45,0 a45,45 0 1,1 90,0 a45,45 0 1,1 -90,0" />
      </defs>
      <circle data-disc="" cx="60" cy="60" r="57" />
      <circle cx="60" cy="60" r="53" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="60" cy="60" r="35" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <text>
        <textPath href={`#${id}`} textLength="276" lengthAdjust="spacingAndGlyphs">
          VERIFIED · ON THE RECORD · SYCAMORE ·{' '}
        </textPath>
      </text>
      <path d="M45 61l10 10 20-22" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const QR_PATH =
  'M0 0h7v1h-7zM8 0h2v1h-2zM11 0h1v1h-1zM13 0h2v1h-2zM16 0h1v1h-1zM18 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM8 1h4v1h-4zM13 1h2v1h-2zM18 1h1v1h-1zM24 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM9 2h1v1h-1zM11 2h1v1h-1zM13 2h4v1h-4zM18 2h1v1h-1zM20 2h3v1h-3zM24 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM9 3h1v1h-1zM12 3h1v1h-1zM14 3h3v1h-3zM18 3h1v1h-1zM20 3h3v1h-3zM24 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM9 4h2v1h-2zM12 4h2v1h-2zM16 4h1v1h-1zM18 4h1v1h-1zM20 4h3v1h-3zM24 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM12 5h1v1h-1zM14 5h2v1h-2zM18 5h1v1h-1zM24 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM15 6h1v1h-1zM18 6h7v1h-7zM10 7h1v1h-1zM15 7h1v1h-1zM3 8h2v1h-2zM6 8h5v1h-5zM12 8h3v1h-3zM16 8h2v1h-2zM22 8h3v1h-3zM2 9h4v1h-4zM8 9h4v1h-4zM18 9h1v1h-1zM23 9h2v1h-2zM0 10h1v1h-1zM2 10h11v1h-11zM15 10h5v1h-5zM22 10h1v1h-1zM24 10h1v1h-1zM0 11h3v1h-3zM4 11h2v1h-2zM8 11h1v1h-1zM10 11h1v1h-1zM15 11h3v1h-3zM21 11h2v1h-2zM4 12h1v1h-1zM6 12h5v1h-5zM13 12h1v1h-1zM17 12h5v1h-5zM3 13h1v1h-1zM9 13h1v1h-1zM11 13h1v1h-1zM14 13h2v1h-2zM18 13h3v1h-3zM23 13h1v1h-1zM2 14h1v1h-1zM4 14h2v1h-2zM10 14h1v1h-1zM13 14h4v1h-4zM18 14h3v1h-3zM22 14h2v1h-2zM1 15h1v1h-1zM6 15h4v1h-4zM11 15h1v1h-1zM15 15h1v1h-1zM19 15h1v1h-1zM21 15h2v1h-2zM3 16h1v1h-1zM8 16h1v1h-1zM15 16h1v1h-1zM19 16h6v1h-6zM11 17h1v1h-1zM14 17h1v1h-1zM17 17h1v1h-1zM19 17h1v1h-1zM23 17h2v1h-2zM0 18h7v1h-7zM9 18h3v1h-3zM13 18h1v1h-1zM15 18h3v1h-3zM20 18h1v1h-1zM24 18h1v1h-1zM0 19h1v1h-1zM6 19h1v1h-1zM8 19h2v1h-2zM11 19h3v1h-3zM16 19h2v1h-2zM21 19h2v1h-2zM24 19h1v1h-1zM0 20h1v1h-1zM2 20h3v1h-3zM6 20h1v1h-1zM8 20h1v1h-1zM12 20h1v1h-1zM14 20h1v1h-1zM16 20h2v1h-2zM20 20h2v1h-2zM23 20h2v1h-2zM0 21h1v1h-1zM2 21h3v1h-3zM6 21h1v1h-1zM8 21h5v1h-5zM14 21h1v1h-1zM16 21h5v1h-5zM23 21h1v1h-1zM0 22h1v1h-1zM2 22h3v1h-3zM6 22h1v1h-1zM9 22h1v1h-1zM11 22h1v1h-1zM14 22h1v1h-1zM18 22h1v1h-1zM22 22h3v1h-3zM0 23h1v1h-1zM6 23h1v1h-1zM8 23h2v1h-2zM11 23h3v1h-3zM17 23h7v1h-7zM0 24h7v1h-7zM10 24h1v1h-1zM12 24h4v1h-4zM18 24h1v1h-1zM20 24h5v1h-5z';

/** A sample QR code (decorative; the real one is made per event in the app). */
export function SampleQr({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="-2 -2 29 29" aria-hidden="true" focusable="false">
      <rect x="-2" y="-2" width="29" height="29" fill="#fff" />
      <path d={QR_PATH} fill="currentColor" />
    </svg>
  );
}

export function LockIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M4.5 7V5.2a3.5 3.5 0 0 1 7 0V7" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <rect x="3" y="7" width="10" height="7" rx="2" fill="currentColor" />
    </svg>
  );
}

export function LinkIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path
        d="M6.5 9.5l3-3M5 7.5l-1.2 1.2a2.5 2.5 0 0 0 3.5 3.5L8.5 11M11 8.5l1.2-1.2a2.5 2.5 0 0 0-3.5-3.5L7.5 5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Tick() {
  return (
    <svg viewBox="0 0 18 18" aria-hidden="true" focusable="false">
      <path d="M4 9.5l3.2 3.2L14 5.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PointerIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M3.5 2.5l8.5 5.2-3.7.9 2.2 4-1.6.9-2.2-4-2.6 2.7z" fill="currentColor" />
    </svg>
  );
}
