import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { currentVolunteer } from '@/lib/vol-data';
import { loadRecap, pacificYear } from '@/lib/recap';
import { requestNow } from '@/lib/format';
import { fmtHours } from '@/lib/hours';
import { LeafMark, SANS, SERIF, ogFonts } from '@/components/og/og';

// The 1080x1920 story image for "Share your year". Personal, so it needs the
// volunteer's session cookie: no cookie is a 401, never a generic card with
// someone else's numbers. The rank line is left off on purpose: it is self-only.
//
// Satori can't read CSS variables, so the colours are the light-theme token
// values written out here (sprout, ink, paper).

const SPROUT = '#8fdc5a';
const INK = '#14271a';
const PAPER = '#fffdf8';
const SUN = '#ffc93d';

// Satori can't draw WebP, so Sam is a PNG copy of public/art/sam/sam-wave.webp,
// read the way the Next docs read a local OG asset.
// Read once per server instance, not on every request.
let samPng: Promise<Buffer> | null = null;
const samArt = () => (samPng ??= readFile(join(process.cwd(), 'src/app/(vol)/me/recap/share-image/art/sam-wave.png')));

export async function GET(request: Request) {
  const vol = await currentVolunteer();
  if (!vol) {
    return new Response('Sign in to see this year.', { status: 401, headers: { 'Cache-Control': 'private, no-store' } });
  }

  const current = pacificYear(requestNow());
  const raw = Number(new URL(request.url).searchParams.get('year'));
  const year = Number.isInteger(raw) && raw >= 2000 && raw <= current ? raw : current;
  const recap = await loadRecap(vol.id, year);
  const firstName = vol.name.split(' ')[0] ?? vol.name;
  const [sam, fonts] = await Promise.all([samArt(), ogFonts()]);
  const samSrc = `data:image/png;base64,${sam.toString('base64')}`;

  const stat = (n: number, label: string) => (
    <div style={{ display: 'flex', flexDirection: 'column' }} key={label}>
      <span style={{ fontFamily: SERIF, fontSize: 96, fontWeight: 600, color: INK, lineHeight: 1 }}>{n}</span>
      <span style={{ fontFamily: SANS, fontSize: 34, fontWeight: 700, color: INK, marginTop: 8 }}>{label}</span>
    </div>
  );

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: SPROUT, padding: 96, fontFamily: SANS, color: INK, position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <LeafMark size={64} color={INK} veins={SPROUT} />
          <span style={{ fontFamily: SERIF, fontSize: 44, fontWeight: 600, color: INK }}>SycaMore Live</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 120, gap: 10 }}>
          <span style={{ fontFamily: SERIF, fontSize: 108, fontWeight: 600, lineHeight: 1, letterSpacing: -2 }}>
            {firstName}’s {year}
          </span>
          <span style={{ fontFamily: SERIF, fontSize: 108, fontWeight: 600, lineHeight: 1, letterSpacing: -2 }}>in service</span>
        </div>

        {recap.empty ? (
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 110 }}>
            <span style={{ fontFamily: SERIF, fontSize: 96, fontWeight: 600, lineHeight: 1.05 }}>No verified hours yet</span>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 96 }}>
            <span style={{ fontFamily: SERIF, fontSize: 300, fontWeight: 600, lineHeight: 0.92, letterSpacing: -10 }}>{fmtHours(recap.hours)}</span>
            <span style={{ fontFamily: SANS, fontSize: 46, fontWeight: 700, marginTop: 10 }}>verified hours</span>
          </div>
        )}

        {!recap.empty && (
          <div style={{ display: 'flex', gap: 72, marginTop: 88 }}>
            {stat(recap.shifts, recap.shifts === 1 ? 'shift' : 'shifts')}
            {stat(recap.orgs, recap.orgs === 1 ? 'organization' : 'organizations')}
          </div>
        )}

        {recap.top && !recap.empty && (
          <div style={{ display: 'flex', marginTop: 72 }}>
            <span style={{ display: 'flex', padding: '18px 30px', borderRadius: 999, background: PAPER, color: INK, fontSize: 38, fontWeight: 700 }}>
              Mostly {recap.top.label.toLowerCase()}
            </span>
          </div>
        )}

        <div style={{ display: 'flex', position: 'absolute', right: -40, bottom: 210, width: 560, height: 700 }}>
          {/* Satori draws this, not the browser: next/image doesn't apply to ImageResponse. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={samSrc} width={560} height={674} alt="" style={{ width: 560, height: 674 }} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 96, right: 96, bottom: 96, gap: 14 }}>
          <span style={{ fontFamily: SANS, fontSize: 34, fontWeight: 700, color: INK, maxWidth: 560 }}>Every number was confirmed by the organization that ran the shift.</span>
          <span style={{ display: 'flex', width: 220, height: 10, borderRadius: 999, background: SUN }} />
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1920,
      fonts,
      headers: { 'Cache-Control': 'private, no-store' },
    },
  );
}
