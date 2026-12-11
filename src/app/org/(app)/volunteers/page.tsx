import Link from 'next/link';
import { requireOrg } from '@/lib/session';
import { markLesson } from '@/lib/org-data';
import { sql } from '@/lib/db';
import { AWAY_AFTER_DAYS, loadOrgInsights, type VolunteerSummary } from '@/lib/insights';
import { ROLE_LABEL } from '@/lib/types';
import { ago, fmtDate, fmtDay, initials } from '@/lib/format';
import { inviteBack, milestoneThanks, sayThanks } from '@/lib/mailto';
import { requestNow } from '@/lib/format';
import { PageHeader } from '@/components/PageHeader';
import { Segmented } from '@/components/Segmented';
import { EmptyState } from '@/components/ui/EmptyState';
import { Chip, type ChipTone } from '@/components/ui/Chip';
import { Icon } from '@/components/shell/icons';
import { Stagger } from '@/components/motion/Stagger';
import { Help } from '../messages/Help';
import { RowMenu } from './RowMenu';
import { SearchBox } from './SearchBox';
import s from './volunteers.module.css';

export const metadata = { title: 'Volunteers' };

const TABS = [
  { key: 'all', label: 'Everyone' },
  { key: 'new', label: 'Came once' },
  { key: 'active', label: 'Regulars' },
  { key: 'away', label: 'Away 30+ days' },
  { key: 'milestones', label: 'Milestones' },
] as const;
type Tab = (typeof TABS)[number]['key'];

// Sortable columns. Each has a natural first direction (A to Z, most hours
// first, most recent first); clicking the active column flips it.
const SORTS = {
  name: { label: 'Name', first: 'asc' },
  hours: { label: 'Hours', first: 'desc' },
  recent: { label: 'Last came', first: 'desc' },
} as const;
type SortKey = keyof typeof SORTS;
type Dir = 'asc' | 'desc';

const PER_PAGE = 25;
const DAY = 86_400_000;

const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
  typeof v === 'string' && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;

/** One status per row, most urgent first: a badge to sign, a fresh milestone, then the plain fact. */
// Pills only for something to act on (butter); plain facts stay plain text, and
// green stays reserved for "verified".
function statusOf(v: VolunteerSummary, now: number): { tone: ChipTone | null; label: string; title?: string } {
  if (v.badgesReady.length > 0) return { tone: 'amber', label: v.badgesReady.length === 1 ? 'Badge to sign' : `${v.badgesReady.length} badges to sign` };
  if (v.milestone) return { tone: 'gold', label: `Thank for ${v.milestone.hours} hrs`, title: `Passed ${v.milestone.hours} verified hours ${ago(v.milestone.at)}` };
  if (v.status === 'away') return { tone: null, label: `Away ${Math.floor((now - +new Date(v.last_seen)) / DAY)} days` };
  if (v.status === 'new') return { tone: null, label: 'Came once' };
  return { tone: null, label: 'Regular' };
}

export default async function VolunteersPage({ searchParams }: PageProps<'/org/volunteers'>) {
  const org = await requireOrg('/org/volunteers');
  const sp = await searchParams;
  const tab = pick<Tab>(sp.tab, TABS.map((t) => t.key), 'all');
  const sort = pick<SortKey>(sp.sort, Object.keys(SORTS) as SortKey[], 'recent');
  const dir = pick<Dir>(sp.dir, ['asc', 'desc'], SORTS[sort].first);
  const q = typeof sp.q === 'string' ? sp.q.trim().toLowerCase().slice(0, 80) : '';
  const invite = typeof sp.invite === 'string' ? sp.invite : null;
  await markLesson(org.id, 'index_viewed');
  const ins = await loadOrgInsights(org.id);
  const ids = ins.volunteers.map((v) => v.volunteer_id).filter(Boolean) as string[];
  const emails = new Map(((await sql`select id, email from volunteer where id = any(${ids})`) as unknown as { id: string; email: string }[]).map((r) => [r.id, r.email]));
  const now = requestNow();
  const next = ins.events.find((e) => !e.is_practice && new Date(e.starts_at).getTime() > now && !e.attested_at);

  const base = tab === 'milestones' ? ins.milestones : ins.volunteers.filter((v) => tab === 'all' || v.status === tab);
  const matches = base.filter((v) => {
    if (!q) return true;
    const email = v.volunteer_id ? (emails.get(v.volunteer_id) ?? '') : '';
    return v.name.toLowerCase().includes(q) || email.toLowerCase().includes(q);
  });
  const sign = dir === 'asc' ? 1 : -1;
  const sorted = [...matches].sort((a, b) => {
    const by = sort === 'name' ? a.name.localeCompare(b.name) : sort === 'hours' ? a.hours - b.hours || a.events - b.events : +new Date(a.last_seen) - +new Date(b.last_seen);
    return by * sign || a.name.localeCompare(b.name);
  });
  const pages = Math.max(1, Math.ceil(sorted.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Number.parseInt(typeof sp.page === 'string' ? sp.page : '1', 10) || 1));
  const list = sorted.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  // The attendance strip: the org's last six verified events, oldest to newest.
  const recent = [...ins.verified].sort((a, b) => +new Date(a.starts_at) - +new Date(b.starts_at)).slice(-6);
  const counts = Object.fromEntries(
    TABS.map((t) => [t.key, t.key === 'all' ? ins.volunteers.length : t.key === 'milestones' ? ins.milestones.length : ins.volunteers.filter((v) => v.status === t.key).length]),
  );

  // Every control is a plain link, so the list works without JavaScript and a view can be bookmarked.
  const href = (over: { tab?: Tab; sort?: SortKey; dir?: Dir; page?: number }) => {
    const p = new URLSearchParams();
    const t = over.tab ?? tab;
    if (t !== 'all') p.set('tab', t);
    const so = over.sort ?? sort;
    if (so !== 'recent') p.set('sort', so);
    const d = over.dir ?? (over.sort ? SORTS[over.sort].first : dir);
    if (d !== SORTS[so].first) p.set('dir', d);
    if (q) p.set('q', q);
    const pg = over.page ?? 1;
    if (pg > 1) p.set('page', String(pg));
    const str = p.toString();
    return `/org/volunteers${str ? `?${str}` : ''}`;
  };
  const sortHead = (key: SortKey, className: string) => {
    const on = sort === key;
    const nextDir: Dir = on ? (dir === 'asc' ? 'desc' : 'asc') : SORTS[key].first;
    return (
      <th scope="col" className={className} aria-sort={on ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
        <Link className={s.sortLink} data-on={on || undefined} href={href({ sort: key, dir: nextDir })} scroll={false}>
          {SORTS[key].label}
          <span className={s.sortMark} aria-hidden>
            {on ? (dir === 'asc' ? '↑' : '↓') : ''}
          </span>
        </Link>
      </th>
    );
  };
  const from = sorted.length === 0 ? 0 : (page - 1) * PER_PAGE + 1;
  const to = Math.min(sorted.length, page * PER_PAGE);

  return (
    <Stagger className="page" style={{ gap: 20 }}>
      <PageHeader
        className={s.head}
        title="Volunteers"
        lede="Everyone who has served with you. Open a name for their full record."
        help={
          <Help label="About these lists" placement="bottom-end">
            <p>
              <strong>Came once</strong>: one verified event with you so far, ever. (Reports counts people new <em>in the period</em> you pick.)
            </p>
            <p>
              <strong>Away</strong>: came at least twice, but not in the last {AWAY_AFTER_DAYS} days. “Invite back” opens a ready-to-send email with your next event in it.
            </p>
            <p>
              <strong>Milestones</strong>: passed 10, 25, 50, 100 or 250 verified hours this month. Two lines of thanks from you is enough.
            </p>
            <p>Nobody is typed in: people appear here after a verified event, so every number traces back to a check-in and your sign-off.</p>
          </Help>
        }
        action={
          <a className={`btn ${s.export}`} href="/api/org/reports/csv">
            <Icon name="download" size={16} /> Export CSV
          </a>
        }
      />

      <div className={s.bar}>
        <Segmented
          id="volunteers"
          label="Filter volunteers"
          className={`seg-tiles ${s.tiles}`}
          items={TABS.map((t) => ({
            href: href({ tab: t.key }),
            on: tab === t.key,
            label: (
              <>
                <span className={`figure ${s.tileNum}`}>{counts[t.key]}</span>
                <span className={s.tileLabel}>{t.label}</span>
              </>
            ),
          }))}
        />
      </div>

      <div className={s.tools}>
        <SearchBox q={q} tab={tab} sort={sort} dir={dir !== SORTS[sort].first ? dir : null} />
        {recent.length > 0 && (
          <p className={s.legend}>
            <span className={s.strip} aria-hidden>
              <i data-on />
              <i />
            </span>
            Squares are your last {recent.length} verified events, oldest first. Filled means they came.
          </p>
        )}
      </div>

      <div className={`card ${s.tableCard}`}>
        <table className={`t tight ${s.table}`}>
          <caption className="sr-only">
            {TABS.find((t) => t.key === tab)!.label}, sorted by {SORTS[sort].label.toLowerCase()}. Showing {from} to {to} of {sorted.length}.
          </caption>
          <thead>
            <tr>
              {sortHead('name', s.colWho)}
              <th scope="col" className={s.colStatus}>
                Status
              </th>
              {sortHead('hours', `r ${s.colHours}`)}
              {sortHead('recent', s.colLast)}
              <th scope="col" className={s.stripCol} title="Each square is one of your verified events, oldest on the left. Filled means they came.">
                Last {recent.length} events
              </th>
              <th scope="col" className={s.colGo}>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {list.map((v) => {
              const email = v.volunteer_id ? emails.get(v.volunteer_id) : undefined;
              const nudge =
                email && tab === 'milestones' && v.milestone
                  ? { label: 'Thank them', href: milestoneThanks(org, v.name, email, v.milestone.hours, next), icon: 'award' as const }
                  : email && v.status === 'away'
                    ? { label: 'Invite back', href: inviteBack(org, v.name, email, next), icon: 'arrow-up-right' as const }
                    : email && v.status === 'new'
                      ? { label: 'Say thanks', href: sayThanks(org, v.name, email, next), icon: 'message' as const }
                      : null;
              const profile = v.volunteer_id ? `/org/volunteers/${v.volunteer_id}` : null;
              const open = profile ? { label: 'Open record', href: profile, icon: 'user' as const } : null;
              const letter = v.volunteer_id ? { label: 'Hour letter', href: `/org/volunteers/${v.volunteer_id}/letter`, icon: 'report' as const } : null;
              const came = new Set(v.eventIds);
              const st = statusOf(v, now);
              return (
                <tr key={v.key} className={[profile && s.linked, invite === v.key && s.invited].filter(Boolean).join(' ') || undefined}>
                  <td className={s.who}>
                    <span className="avatar" aria-hidden>
                      {initials(v.name)}
                    </span>
                    <span className={s.whoText}>
                      {profile ? (
                        <Link href={profile} className={s.name}>
                          {v.name}
                        </Link>
                      ) : (
                        <strong className={s.name} title="Added by name at an event, without an account">
                          {v.name}
                        </strong>
                      )}
                      <span className={s.sub}>
                        {ROLE_LABEL[v.topRole]}
                        {email && <span className={s.deskOnly}> · {email}</span>}
                        {!st.tone && <span className={s.phoneOnly}> · {st.label}</span>}
                      </span>
                    </span>
                  </td>
                  <td className={s.colStatus} data-plain={st.tone ? undefined : ''}>
                    {st.tone ? (
                      <Chip tone={st.tone} className={s.small} title={st.title}>
                        {st.label}
                      </Chip>
                    ) : (
                      <span className={s.plain}>{st.label}</span>
                    )}
                  </td>
                  <td className={`num r ${s.hours}`}>
                    <strong>{v.hours.toLocaleString()}</strong>
                    <span className={s.hrs}> hrs</span>
                    <span className={s.events}>
                      {v.events} {v.events === 1 ? 'event' : 'events'}
                    </span>
                    <span className={s.phoneLast}>{fmtDate(v.last_seen)}</span>
                  </td>
                  <td className={s.last}>
                    <span className={s.lastDate}>{fmtDate(v.last_seen)}</span>
                    <span className={s.lastAgo}>{ago(v.last_seen)}</span>
                  </td>
                  <td className={s.stripCol}>
                    <span className={s.strip} role="img" aria-label={`Came to ${recent.filter((e) => came.has(e.id)).length} of the last ${recent.length} events`}>
                      {recent.map((e) => (
                        <i key={e.id} data-on={came.has(e.id) || undefined} title={`${e.title}, ${fmtDay(e.starts_at)}`} />
                      ))}
                    </span>
                  </td>
                  <td className={s.actionsCell}>
                    <div className={s.actions}>
                      {nudge && (
                        <a className="btn btn-sm" href={nudge.href}>
                          {nudge.label}
                        </a>
                      )}
                      {profile && <Icon name="chevron-right" size={18} className={s.chev} aria-hidden />}
                    </div>
                    <span className={s.phoneMenu}>
                      <RowMenu name={v.name} items={[open, nudge, letter].filter((x): x is NonNullable<typeof x> => !!x)} />
                    </span>
                    {profile && <Icon name="chevron-right" size={20} className={`${s.chev} ${s.phoneChev}`} aria-hidden />}
                  </td>
                </tr>
              );
            })}
            {list.length === 0 && (
              <tr>
                <td colSpan={6} style={{ padding: 0 }}>
                  {ins.volunteers.length === 0 ? (
                    <EmptyState
                      icon="users"
                      title="No volunteers yet"
                      hint="People appear here after your first verified event, each with an hour letter."
                      action={
                        <Link className="btn btn-primary btn-sm" href="/org/events">
                          Go to events
                        </Link>
                      }
                    />
                  ) : (
                    <EmptyState
                      compact
                      icon={q ? 'search' : tab === 'milestones' ? 'award' : 'users'}
                      title={q ? `Nobody matches “${q}”` : tab === 'milestones' ? 'No milestones this month' : 'Nobody in this list'}
                      hint={
                        q
                          ? 'Check the spelling, or search by first name or email.'
                          : tab === 'milestones'
                            ? 'When someone passes 10, 25, 50, 100 or 250 verified hours, they show up here.'
                            : 'Try another tab.'
                      }
                      action={
                        <Link className="btn btn-sm" href="/org/volunteers">
                          Show everyone
                        </Link>
                      }
                    />
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {sorted.length > 0 && (
          <nav className={s.pager} aria-label="Pages">
            <span className={s.count}>
              {from}–{to} of {sorted.length.toLocaleString()}
            </span>
            {pages > 1 && (
              <span className={s.pageLinks}>
                {page > 1 ? (
                  <Link className="btn btn-sm btn-quiet" href={href({ page: page - 1 })} scroll={false}>
                    <Icon name="chevron-left" size={16} /> Previous
                  </Link>
                ) : (
                  <span className={`btn btn-sm btn-quiet ${s.off}`} aria-disabled="true">
                    <Icon name="chevron-left" size={16} /> Previous
                  </span>
                )}
                <span className={s.pageOf}>
                  Page {page} of {pages}
                </span>
                {page < pages ? (
                  <Link className="btn btn-sm btn-quiet" href={href({ page: page + 1 })} scroll={false}>
                    Next <Icon name="chevron-right" size={16} />
                  </Link>
                ) : (
                  <span className={`btn btn-sm btn-quiet ${s.off}`} aria-disabled="true">
                    Next <Icon name="chevron-right" size={16} />
                  </span>
                )}
              </span>
            )}
          </nav>
        )}
      </div>
    </Stagger>
  );
}

export const instant = false;
