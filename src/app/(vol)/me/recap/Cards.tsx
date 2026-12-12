import Link from 'next/link';
import type { Recap, RecapShift } from '@/lib/recap';
import { fmtHours } from '@/lib/hours';
import { fmtDate, plural } from '@/lib/format';
import { CountUp } from '@/components/motion/CountUp';
import { Sam } from '@/components/sam/Sam';
import { Illustration } from '@/components/art/Illustration';
import { ShareButton } from './ShareButton';
import s from './recap.module.css';

// The story cards. Each card is a flat colour field with a Fraunces headline
// and one piece of art placed off-centre so it breaks the card edge. Tones
// come from tokens only (sprout, sun, sky, berry; soft and full).

type Tone = 'sprout' | 'paper' | 'sprout-mist' | 'sun-mist' | 'sky-mist' | 'berry-mist';

// The scene that goes with each activity, from public/art.
const SCENE: Record<string, string> = {
  planting: 'scene-planting',
  logistics: 'scene-foodbank',
  education: 'scene-tutoring',
  outreach: 'scene-beach',
  general: 'crew-huddle',
};

const decimals = (n: number) => (Number.isInteger(n) ? 0 : Number.isInteger(n * 10) ? 1 : 2);
const when = (s: RecapShift) => fmtDate(s.startsAt);

const TONE: Record<Tone, string> = {
  sprout: s.toneSprout,
  paper: s.tonePaper,
  'sprout-mist': s.toneSproutMist,
  'sun-mist': s.toneSunMist,
  'sky-mist': s.toneSkyMist,
  'berry-mist': s.toneBerryMist,
};

/** How many cards the story has: the rank card only appears when it qualifies. */
export const recapCardCount = (recap: Recap) => (recap.rarity ? 8 : 7);

const PLACE: Record<string, string> = {
  bottomRight: s.artBottomRight,
  bottomLeft: s.artBottomLeft,
  right: s.artRight,
  topRight: s.artTopRight,
  scene: s.artScene,
};

/** Art that sits at an edge of the card and breaks past it. Decorative: aria-hidden. */
function Art({ place, children }: { place: keyof typeof PLACE; children: React.ReactNode }) {
  return (
    <div className={`${s.art} ${PLACE[place]}`} aria-hidden>
      {children}
    </div>
  );
}

function Card({ tone, index, total, label, children }: { tone: Tone; index: number; total: number; label: string; children: React.ReactNode }) {
  return (
    <article className={`${s.card} ${TONE[tone]}`} aria-roledescription="slide" aria-label={`${label}, ${index} of ${total}`}>
      {children}
    </article>
  );
}

export function RecapCards({ recap, firstName, sharePath }: { recap: Recap; firstName: string; sharePath: string }) {
  const { year, top, longest, busiest, badges, kudos, rarity } = recap;
  const cards: React.ReactNode[] = [];
  const total = recapCardCount(recap);
  let n = 0;
  const next = (tone: Tone, label: string, body: React.ReactNode) => {
    n += 1;
    cards.push(
      <Card key={label} tone={tone} index={n} total={total} label={label}>
        {body}
      </Card>,
    );
  };

  // 1. The opener carries the story: the year's verified hours, big, with Sam waving in from the edge.
  next(
    'sprout',
    'Start',
    <>
      <div className={s.copy}>
        <h2 className={s.display}>
          {firstName}’s {year} in service
        </h2>
        <p className={s.kicker}>Verified hours</p>
        <p className={s.hugeNum}>
          <CountUp value={recap.hours} decimals={decimals(recap.hours)} duration={1.2} />
        </p>
        <p className={s.lede}>Every hour here came from an organization. Go next to see how the year adds up.</p>
        <p className={`hand ${s.note}`}>
          <span className={s.hintTouch}>tap next</span>
          <span className={s.hintKeys}>press → or Next</span>
        </p>
      </div>
      <Art place="bottomRight"><Sam pose="wave" size={200} /></Art>
    </>,
  );

  // 2. Shifts. Counts up when it comes into view; Sam is proud.
  next(
    'paper',
    'Shifts',
    <>
      <div className={s.copy}>
        <p className={s.kicker}>Shifts</p>
        <p className={s.hugeNum}>
          <CountUp value={recap.shifts} duration={0.9} />
        </p>
        <p className={s.lede}>Each one confirmed by the organization that ran it. None were typed in by you.</p>
      </div>
      <Art place="bottomLeft"><Sam pose="proud" size={230} say="you did this!" /></Art>
    </>,
  );

  // 3. Organizations, with the scene that matches the top activity.
  next(
    'sky-mist',
    'Organizations',
    <>
      <div className={s.copy}>
        <p className={s.kicker}>Organizations</p>
        <p className={s.hugeNum}>
          <CountUp value={recap.orgs} duration={0.9} />
        </p>
        <p className={s.lede}>{recap.orgs === 1 ? 'The one that confirmed your hours' : 'The ones that confirmed your hours'}</p>
        <ul className={s.chips} aria-label="Organizations">
          {recap.orgNames.slice(0, 5).map((o) => (
            <li key={o} className={s.chip}>
              {o}
            </li>
          ))}
        </ul>
      </div>
      <Art place="scene"><Illustration name={SCENE[top?.activity ?? 'general'] ?? 'crew-huddle'} alt="" width={300} /></Art>
    </>,
  );

  // 4. Top cause: the activity with the most hours.
  next(
    'paper',
    'Top cause',
    <>
      <div className={s.copy}>
        <p className={s.kicker}>Where most of it went</p>
        <h2 className={s.display}>{top?.label ?? 'General help'}</h2>
        <p className={s.lede}>
          {top ? `${fmtHours(top.hours)} hours over ${plural(top.shifts, 'shift')}.` : 'Your hours, spread across the year.'}
        </p>
      </div>
      <Art place="right"><Sam pose="highfive" size={240} /></Art>
    </>,
  );

  // 5. Longest shift and busiest month.
  next(
    'sun-mist',
    'Longest shift and busiest month',
    <>
      <div className={s.copy}>
        <p className={s.kicker}>Longest shift</p>
        <h2 className={s.subDisplay}>{longest ? `${fmtHours(longest.hours)} hours` : 'None yet'}</h2>
        {longest && (
          <p className={s.lede}>
            {longest.title}, {longest.orgName}, {when(longest)}.
          </p>
        )}
        <p className={s.kicker}>Busiest month</p>
        <h2 className={s.subDisplay}>{busiest?.monthName ?? 'None yet'}</h2>
        {busiest && (
          <p className={s.lede}>
            {plural(busiest.shifts, 'shift')}, {fmtHours(busiest.hours)} hours.
          </p>
        )}
      </div>
      <Art place="bottomLeft"><Sam pose="float" size={210} /></Art>
    </>,
  );

  // 6. Badges and kudos.
  next(
    'sprout-mist',
    'Badges',
    <>
      <div className={s.copy}>
        <p className={s.kicker}>Badges this year</p>
        {badges.length ? (
          <>
            <h2 className={s.display}>{plural(badges.length, 'badge')}</h2>
            <ul className={s.badgeList}>
              {badges.slice(0, 5).map((b) => (
                <li key={`${b.key}-${b.orgName}`}>
                  <span className={s.badgeName}>{b.name}</span>
                  <span className={s.badgeOrg}>signed by {b.orgName}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <h2 className={s.display}>None yet</h2>
            <p className={s.lede}>An organization signs a badge once the work meets its rule. Nothing for you to do here.</p>
          </>
        )}
        {kudos > 0 && <p className={s.lede}>{plural(kudos, 'kudos')} from your crew.</p>}
      </div>
      <Art place="bottomRight"><Sam pose="cheer" size={200} /></Art>
    </>,
  );

  // 7. The rarity line. Self only, and only when the pool and the rank qualify.
  if (rarity) {
    next(
      'berry-mist',
      'Your rank',
      <>
        <div className={s.copy}>
          <p className={s.kicker}>Hours, compared</p>
          <h2 className={s.display}>
            More hours than {rarity.percent}% of {rarity.orgName ? `${rarity.orgName} volunteers` : 'volunteers at your organizations'} this year.
          </h2>
          <p className={s.lede}>Only you can see this. It compares hours, not people.</p>
        </div>
        <Art place="bottomRight"><Illustration name="tree-4" alt="" width={230} /></Art>
      </>,
    );
  }

  // Last. Share the year. The link opens the story image.
  next(
    'paper',
    'Share your year',
    <>
      <div className={s.copy}>
        <h2 className={s.display}>Share your year</h2>
        <p className={s.lede}>A story image with your verified hours, shifts and organizations. The rank line stays off it.</p>
        <ShareButton path={sharePath} title={`${firstName}’s ${year} in service`} className={`btn btn-primary ${s.shareBtn}`} />
        <p className={s.fine}>
          <Link href="/me">Back to Home</Link>
        </p>
      </div>
      <Art place="bottomRight"><Illustration name="seal" alt="" width={170} /></Art>
    </>,
  );

  return <>{cards}</>;
}

