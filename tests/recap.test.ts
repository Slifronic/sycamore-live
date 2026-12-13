// Year in Service: the pure maths behind /me/recap (src/lib/recap.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  RARITY_MIN_POOL, activityLabel, aggregateRecap, busiestMonth, longestShift, pacificYear, percentileBelow, rarityFor, shiftYears, shiftsInYear, topActivity,
  type RecapShift,
} from '../src/lib/recap.ts';

let n = 0;
const shift = (over: Partial<RecapShift> = {}): RecapShift => ({
  attendanceId: `a${++n}`, title: `Shift ${n}`, orgId: 'org-riverside', orgName: 'Riverside Restoration Crew', activity: 'general', role: 'general',
  hours: 3, startsAt: '2026-03-14T17:00:00Z', ...over,
});

// Ana's seeded 2026 (see db/seed.mjs): six attested shifts at three organizations.
const ANA: RecapShift[] = [
  shift({ title: 'Berryessa Creek Planting', orgId: 'riverside', orgName: 'Riverside Restoration Crew', activity: 'planting', role: 'team_lead', hours: 3, startsAt: '2026-10-23T16:00:00Z' }),
  shift({ title: 'Saturday Reading Buddies', orgId: 'eastside', orgName: 'Eastside Learning Circle', activity: 'education', hours: 2, startsAt: '2026-10-29T17:00:00Z' }),
  shift({ title: 'Santa Teresa Planting, Phase 1', orgId: 'riverside', orgName: 'Riverside Restoration Crew', activity: 'planting', role: 'team_lead', hours: 3, startsAt: '2026-11-06T17:00:00Z' }),
  shift({ title: 'Fall Food Drive Sort', orgId: 'northside', orgName: 'Northside Neighbors Pantry', activity: 'logistics', role: 'team_lead', hours: 3.5, startsAt: '2026-11-12T17:00:00Z' }),
  shift({ title: 'Pantry Sort Night', orgId: 'riverside', orgName: 'Riverside Restoration Crew', activity: 'logistics', role: 'event_coordinator', hours: 3, startsAt: '2026-11-21T21:00:00Z' }),
  shift({ title: 'Homework Help Night', orgId: 'eastside', orgName: 'Eastside Learning Circle', activity: 'education', hours: 2, startsAt: '2026-11-24T00:00:00Z' }),
];

test('pacificYear reads the Pacific calendar year, not UTC', () => {
  // 07:30 UTC on 1 Jan 2026 is still 31 Dec 2025 in Los Angeles.
  assert.equal(pacificYear('2026-01-01T07:30:00Z'), 2025);
  assert.equal(pacificYear('2026-01-01T09:00:00Z'), 2026);
});

test('activity labels are the friendly copy from the brief', () => {
  assert.equal(activityLabel('planting'), 'Planting and restoration');
  assert.equal(activityLabel('logistics'), 'Food and logistics');
  assert.equal(activityLabel('outreach'), 'Outreach and cleanups');
  assert.equal(activityLabel('education'), 'Tutoring and teaching');
  assert.equal(activityLabel('general'), 'General help');
});

test("Ana's 2026 totals: hours, shifts, orgs, first and latest", () => {
  const r = aggregateRecap({ year: 2026, shifts: ANA, badges: [], kudos: 0, pool: [] });
  assert.equal(r.hours, 16.5);
  assert.equal(r.shifts, 6);
  assert.equal(r.orgs, 3);
  assert.deepEqual(r.orgNames, ['Eastside Learning Circle', 'Northside Neighbors Pantry', 'Riverside Restoration Crew']);
  assert.equal(r.first?.title, 'Berryessa Creek Planting');
  assert.equal(r.latest?.title, 'Homework Help Night');
  assert.equal(r.empty, false);
});

test('top activity is the one with the most hours, labelled for people', () => {
  // Logistics 6.5 hours beats planting 6 and education 4.
  const top = topActivity(shiftsInYear(ANA, 2026));
  assert.deepEqual(top && { activity: top.activity, label: top.label, hours: top.hours, shifts: top.shifts }, {
    activity: 'logistics', label: 'Food and logistics', hours: 6.5, shifts: 2,
  });
});

test('a tie on hours goes to more shifts, then to the fixed activity order', () => {
  const tied = [
    shift({ activity: 'education', hours: 4, startsAt: '2026-02-01T17:00:00Z' }),
    shift({ activity: 'outreach', hours: 2, startsAt: '2026-02-02T17:00:00Z' }),
    shift({ activity: 'outreach', hours: 2, startsAt: '2026-02-03T17:00:00Z' }),
  ];
  assert.equal(topActivity(tied)?.activity, 'outreach'); // 4 hours each, but outreach has two shifts
  const even = [shift({ activity: 'education', hours: 2 }), shift({ activity: 'planting', hours: 2 })];
  assert.equal(topActivity(even)?.activity, 'planting'); // same hours and shifts: planting comes first in the order
});

test('longest shift is the largest, and a tie goes to the earlier one', () => {
  assert.equal(longestShift(ANA)?.title, 'Fall Food Drive Sort');
  const tie = [shift({ hours: 4, startsAt: '2026-05-10T17:00:00Z', title: 'Later' }), shift({ hours: 4, startsAt: '2026-05-02T17:00:00Z', title: 'Earlier' })];
  assert.equal(longestShift(tie)?.title, 'Earlier');
  assert.equal(longestShift([]), null);
});

test("busiest month is the one with the most shifts (November for Ana)", () => {
  const b = busiestMonth(shiftsInYear(ANA, 2026));
  assert.deepEqual(b && { month: b.month, monthName: b.monthName, shifts: b.shifts, hours: b.hours }, { month: 11, monthName: 'November', shifts: 4, hours: 11.5 });
});

test('busiest month breaks a shift tie on hours, then the earlier month', () => {
  const rows = [shift({ hours: 2, startsAt: '2026-04-05T17:00:00Z' }), shift({ hours: 5, startsAt: '2026-06-05T17:00:00Z' })];
  assert.equal(busiestMonth(rows)?.monthName, 'June');
  const even = [shift({ hours: 2, startsAt: '2026-04-05T17:00:00Z' }), shift({ hours: 2, startsAt: '2026-06-05T17:00:00Z' })];
  assert.equal(busiestMonth(even)?.monthName, 'April');
});

test('the year filter keeps only that Pacific year and ignores zero-hour rows', () => {
  const mixed = [
    shift({ hours: 2, startsAt: '2025-12-30T17:00:00Z' }),
    shift({ hours: 3, startsAt: '2026-01-01T07:30:00Z' }), // 31 Dec 2025 in Pacific
    shift({ hours: 0, startsAt: '2026-05-01T17:00:00Z' }),
    shift({ hours: 1, startsAt: '2026-05-02T17:00:00Z' }),
  ];
  assert.deepEqual(shiftsInYear(mixed, 2025).map((s) => s.hours), [2, 3]);
  assert.deepEqual(shiftsInYear(mixed, 2026).map((s) => s.hours), [1]);
  assert.deepEqual(shiftYears(mixed), [2026, 2025]);
});

test('a year with no verified hours is the empty state, not an error', () => {
  const r = aggregateRecap({ year: 2019, shifts: ANA, badges: [], kudos: 0, pool: [] });
  assert.equal(r.empty, true);
  assert.equal(r.hours, 0);
  assert.equal(r.shifts, 0);
  assert.equal(r.top, null);
  assert.equal(r.longest, null);
  assert.equal(r.busiest, null);
  assert.equal(r.first, null);
  assert.equal(r.rarity, null);
});

test('one organization gives the org name to the rarity line; several give null', () => {
  const one = ANA.filter((s) => s.orgId === 'riverside'); // 9 hours at one organization
  const pool = [...Array.from({ length: 24 }, () => 1), 9]; // everyone else has 1 hour; 9 is me
  const r1 = aggregateRecap({ year: 2026, shifts: one, badges: [], kudos: 0, pool });
  assert.equal(r1.rarity?.orgName, 'Riverside Restoration Crew');
  assert.equal(r1.rarity?.percent, 96);
  const r2 = aggregateRecap({ year: 2026, shifts: ANA, badges: [], kudos: 0, pool });
  assert.equal(r2.rarity?.orgName ?? null, null); // several organizations: no single name
});

test('percentile counts only volunteers with fewer hours', () => {
  assert.equal(percentileBelow(10, [1, 2, 3, 4]), 100);
  assert.equal(percentileBelow(3, [1, 2, 3, 4]), 50); // 3 is not below itself
  assert.equal(percentileBelow(5, []), 0);
  assert.equal(percentileBelow(10, [10, 10, 10, 1]), 25); // ties are not "more than"
});

test('the rarity line needs at least 20 volunteers in the pool', () => {
  const pool19 = Array.from({ length: 19 }, () => 1); // everyone else has 1 hour, I have 50
  assert.equal(RARITY_MIN_POOL, 20);
  assert.equal(rarityFor(50, pool19, 'Riverside Restoration Crew'), null);
  const pool20 = Array.from({ length: 20 }, () => 1);
  assert.deepEqual(rarityFor(50, pool20, 'Riverside Restoration Crew'), { percent: 100, poolSize: 20, orgName: 'Riverside Restoration Crew' });
});

test('the rarity line needs the top 25%: 75 shows, 74 does not', () => {
  // 100 volunteers. With 75 below me the percentile is exactly 75, which qualifies.
  const pool = Array.from({ length: 100 }, (_, i) => (i < 75 ? 1 : 9));
  assert.equal(rarityFor(5, pool, null)?.percent, 75);
  // 74 below me gives 74, which doesn't.
  const pool74 = Array.from({ length: 100 }, (_, i) => (i < 74 ? 1 : 9));
  assert.equal(rarityFor(5, pool74, null), null);
  // No hours, no comparison.
  assert.equal(rarityFor(0, pool, null), null);
});

test('badges and kudos are counted for the year they were signed or received', () => {
  const r = aggregateRecap({
    year: 2026,
    shifts: ANA,
    badges: [
      { key: 'event_coordination', name: 'Event Coordination', orgName: 'Riverside Restoration Crew', signedAt: '2026-11-22T18:00:00Z' },
      { key: 'team_leadership', name: 'Team Leadership', orgName: 'Riverside Restoration Crew', signedAt: '2025-06-01T18:00:00Z' },
    ],
    kudos: 4.9,
    pool: [],
  });
  assert.deepEqual(r.badges.map((b) => b.key), ['event_coordination']);
  assert.equal(r.kudos, 4);
  assert.equal(aggregateRecap({ year: 2026, shifts: ANA, badges: [], kudos: -2, pool: [] }).kudos, 0);
});
