import { Funnel_Display, Funnel_Sans } from 'next/font/google';

// The Bark brand's type, loaded only by the public marketing site (SiteShell):
// Funnel Display for display, Funnel Sans for text. One superfamily, so the
// pair differs by cut, not by mood. The logged-in app keeps its own fonts.
export const funnelDisplay = Funnel_Display({ variable: '--font-funnel-display', subsets: ['latin'], display: 'swap' });
export const funnelSans = Funnel_Sans({ variable: '--font-funnel-sans', subsets: ['latin'], display: 'swap' });
