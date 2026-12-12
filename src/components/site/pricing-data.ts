// Planned pricing, shared by the /pricing table and the home page's two
// plans. A student demo: nothing is charged, there is no checkout.

export type Plan = {
  name: string;
  monthly: number;
  annual?: number;
  blurb: string;
  features: string[];
  featured?: boolean;
  cta: { href: string; label: string };
};

export const PLANS: Plan[] = [
  {
    name: 'Free',
    monthly: 0,
    annual: 0,
    blurb: 'For a small group running its first events.',
    features: ['1 coordinator seat', '3 events a month', '25 checked-in volunteers a month', 'Records verifiable forever'],
    cta: { href: '/org/start', label: 'Start free' },
  },
  {
    name: 'Core',
    monthly: 49,
    annual: 490,
    blurb: 'For an organization with a regular calendar.',
    features: ['Unlimited events', '2 coordinator seats', 'Roster reporting', 'CSV export'],
    featured: true,
    cta: { href: '/org/start', label: 'Set up your organization' },
  },
  {
    name: 'Program',
    monthly: 129,
    blurb: 'For programs that report to funders.',
    features: ['5 coordinator seats', 'Funder summary PDF', 'Group events by program', 'Everything in Core'],
    cta: { href: '/org/start', label: 'Set up your organization' },
  },
  {
    name: 'Multi-site',
    monthly: 299,
    blurb: 'For organizations with several locations.',
    features: ['Unlimited seats', 'Locations', 'API export', 'Everything in Program'],
    cta: { href: '/org/start', label: 'Set up your organization' },
  },
];

export const PRICING_NOTE = 'Planned pricing. A student demo: nothing is charged, no checkout.';
