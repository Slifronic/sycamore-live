// Which hand-drawn scene stands for an event. The activity decides it, and the
// listing's kind label is the activity's name (set in src/lib/discover/listings.ts),
// so the label maps back to its scene here. Pure, so client and server agree.
export type SceneName = 'scene-planting' | 'scene-foodbank' | 'scene-beach' | 'scene-tutoring';

const SCENE_BY_KIND: Record<string, SceneName> = {
  'Tree planting & restoration': 'scene-planting', // planting
  'Sorting & logistics': 'scene-foodbank', // logistics
  Outreach: 'scene-beach', // outreach
  'Tutoring & education': 'scene-tutoring', // education
  'General service': 'scene-foodbank', // general
};

export function sceneForKind(kind: string | null | undefined): SceneName {
  return (kind && SCENE_BY_KIND[kind]) || 'scene-foodbank';
}

/** The same mapping, from an event's activity column (the public event page has it). */
export function sceneForActivity(activity: string | null | undefined): SceneName {
  if (activity === 'planting') return 'scene-planting';
  if (activity === 'outreach') return 'scene-beach';
  if (activity === 'education') return 'scene-tutoring';
  return 'scene-foodbank'; // logistics and general
}

/**
 * How one card places its scene, from the event id alone (so the same card
 * looks the same on every visit and on server and client): which side the
 * scene sits on, its width, how far it peeks above the card's top edge, and
 * whether it is mirrored. Never rotated: the art keeps its drawn proportions.
 * Every size and peek keeps the scene inside the card's horizontal bounds.
 */
const SIZES = [88, 96, 104] as const;
const PEEKS = [24, 32, 40] as const;
export function cardVariant(id: string): { side: 'left' | 'right'; size: (typeof SIZES)[number]; peek: (typeof PEEKS)[number]; flip: 1 | -1 } {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h >>>= 0;
  return {
    side: h & 1 ? 'left' : 'right',
    size: SIZES[(h >>> 1) % SIZES.length],
    peek: PEEKS[(h >>> 3) % PEEKS.length],
    flip: (h >>> 5) & 1 ? -1 : 1,
  };
}
