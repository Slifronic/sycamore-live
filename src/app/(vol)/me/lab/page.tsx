import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isDemo } from '@/lib/demo';
import { LabClient } from './LabClient';

// Dev-only showcase of the lively foundation: Sam, Celebrate, CountUp, Illustration and the tokens.
// Off in production unless the demo is on (isDemo, see lib/demo.ts).
export const metadata: Metadata = { title: 'Lively lab', robots: { index: false, follow: false } };

export default function LabPage() {
  if (process.env.NODE_ENV === 'production' && !isDemo()) notFound();
  return <LabClient />;
}
