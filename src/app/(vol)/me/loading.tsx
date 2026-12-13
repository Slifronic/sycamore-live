import s from '@/components/vol/home/home.module.css';
import f from '@/components/vol/folders.module.css';

// Home skeleton, in the same places as the real screen: the hero number and tree,
// the goal bar, one open-loop card, the recent shifts, then two folders.
export default function Loading() {
  return (
    <div className={s.page} aria-busy="true">
      <p className="sr-only" role="status">
        Loading
      </p>
      <div className={s.heroCol}>
        <div className={s.hero}>
          <div className={s.heroText} style={{ gap: 10 }}>
            <span className="skel" style={{ width: 110, height: 14 }} />
            <span className="skel" style={{ width: 170, height: 76, borderRadius: 14 }} />
            <span className="skel" style={{ width: 220, height: 14 }} />
          </div>
          <span className="skel" style={{ width: 150, height: 180, borderRadius: 20 }} />
        </div>
        <div className={s.goal}>
          <span className="skel" style={{ height: 12, borderRadius: 999 }} />
          <span className="skel" style={{ width: 220, height: 14 }} />
        </div>
      </div>
      <div className={s.side}>
        <span className="skel" style={{ height: 112, borderRadius: 18 }} />
      </div>
      <div className={s.wide} style={{ display: 'grid', gap: 10 }}>
        <span className="skel" style={{ width: 240, height: 22 }} />
        <span className="skel" style={{ height: 72, borderRadius: 14 }} />
        <span className="skel" style={{ height: 72, borderRadius: 14 }} />
      </div>
      <div className={`${s.orgs} ${s.wide}`}>
        <span className="skel" style={{ width: 200, height: 22, margin: '10px 0' }} />
        <div className={f.grid}>
          {[0, 1].map((i) => (
            <span key={i} className="skel" style={{ height: 196, borderRadius: 20, marginTop: 22 }} />
          ))}
        </div>
      </div>
    </div>
  );
}
