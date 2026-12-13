import type { Metadata, Viewport } from 'next';
import { Caveat, Lexend, Plus_Jakarta_Sans, Young_Serif } from 'next/font/google';
import './globals.css';
import './palettes.css';
import { MotionRoot } from '@/components/motion/MotionRoot';
import { Toaster } from '@/components/shell/Toast';
import { ThemeScript } from '@/components/shell/ThemeScript';
import { UsageBeacon } from '@/components/shell/UsageBeacon';
import { appUrlOr } from '@/lib/app-url';

// Display: Young Serif, a soft, heavy old-style serif in the manner of seed-packet and botanical-label
// type. Picked over Fraunces (the reflex AI serif) because the app's world is a garden and a printed
// record. It ships one weight; globals.css turns off faux bold so 600 renders as the real cut.
const display = Young_Serif({ variable: '--font-display', subsets: ['latin'], weight: '400' });
const sans = Plus_Jakarta_Sans({ variable: '--font-sans', subsets: ['latin'] });
// The marketing site's voice: Lexend, light at display sizes (--font-site).
const site = Lexend({ variable: '--font-site', subsets: ['latin'], weight: ['200', '300', '400', '500'] });
// Hand-written annotations only (Sam's speech bubble, .hand in globals.css). Never body text.
const hand = Caveat({ variable: '--font-hand', subsets: ['latin'], weight: ['400', '600'] });

export const metadata: Metadata = {
  // Share previews (og:image, canonical links) need the real domain. The old fallback here put
  // localhost into every preview card when NEXT_PUBLIC_APP_URL was unset in production.
  metadataBase: new URL(appUrlOr('http://localhost:3311')),
  title: { default: 'SycaMore Live', template: '%s · SycaMore Live' },
  description: 'Volunteer hours recorded as the event happens, verified by the organization. Every volunteer gets a record a school or scholarship committee can check.',
  applicationName: 'SycaMore Live',
  openGraph: { siteName: 'SycaMore Live', type: 'website', locale: 'en_US' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  themeColor: '#eef0e6',
  colorScheme: 'light',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // data-theme is set by the script before React hydrates, so it differs from the server HTML on purpose.
    <html lang="en" className={`${display.variable} ${sans.variable} ${site.variable} ${hand.variable}`} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>
        <MotionRoot>{children}</MotionRoot>
        <Toaster />
        <UsageBeacon />
      </body>
    </html>
  );
}
