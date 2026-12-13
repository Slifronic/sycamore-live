import { CountUp } from '@/components/motion/CountUp';
import { Illustration } from '@/components/art/Illustration';
import { Sam } from '@/components/sam/Sam';
import { fmtHours } from '@/lib/hours';
import { plural } from '@/lib/format';
import { decimalsFor, treeArt, type SamPose, type TreeStage } from './growth';
import s from './home.module.css';

// "Your sycamore": the verified-hour number in Fraunces, the tree for this stage,
// and Sam beside it with the pose the state calls for. Sam's line is short and
// warm; it never mentions what is missing. The sub-line spans the full width so
// the records and organizations never break across two lines in a narrow column.
const SAM_SAY: Partial<Record<SamPose, string>> = {
  wave: undefined,
  proud: 'you got there!',
  sleepy: 'rest week, that’s fine',
};

export function Hero({
  hours,
  monthHours,
  records,
  orgs,
  stage,
  pose,
  firstName,
}: {
  hours: number;
  monthHours: number;
  records: number;
  orgs: number;
  stage: TreeStage;
  pose: SamPose;
  firstName: string;
}) {
  const say = pose === 'wave' ? `hi, ${firstName}` : SAM_SAY[pose];
  return (
    <section className={s.hero} aria-labelledby="hero-label">
      <div className={s.heroText}>
        <p id="hero-label" className={s.heroLabel}>
          Your sycamore
        </p>
        <p className={s.heroNum}>
          <CountUp value={hours} decimals={decimalsFor(hours)} duration={1.1} />
          <span className={s.heroUnit}>{hours === 1 ? 'hr' : 'hrs'} verified</span>
        </p>
      </div>
      <div className={s.stage}>
        <Illustration name={treeArt(stage)} alt="" width={150} className={s.tree} />
        <div className={s.sam}>
          <Sam pose={pose} size={132} say={say} alt="" />
        </div>
      </div>
      <p className={s.heroSub}>
        {monthHours > 0 && <span className={s.delta}>+{fmtHours(monthHours)} this month</span>}
        <span className={s.heroRecords}>{records ? `${plural(records, 'record')} from ${plural(orgs, 'organization')}` : 'Confirmed by the organizations you serve'}</span>
      </p>
    </section>
  );
}
