// Pure rules for the Home screen: which tree stage, which Sam pose, and the
// goal arithmetic. No database, no React, so the page and `npm test` read the
// same thresholds.
//
// Only attested (org-verified) hours count here. Pending hours are passed in
// separately and are shown as a hatched, labelled segment, never added to the
// tree, the goal count or Sam's mood.
//
// The term: the personal goal (hours_goal) has always counted every attested
// hour a volunteer has, with no term or school-year window in the code. The
// tree uses that same figure, so the two never disagree.

export type TreeStage = 1 | 2 | 3 | 4;
export type SamPose = 'wave' | 'proud' | 'sleepy';
export type ActivityScene = 'scene-planting' | 'scene-foodbank' | 'scene-beach' | 'scene-tutoring';

/** Lower bounds of each tree stage, in verified hours. Stage 1 starts at 0. */
export const TREE_MIN_HOURS: Record<TreeStage, number> = { 1: 0, 2: 5, 3: 15, 4: 40 };

/** Three full weeks with nothing verified or checked in is a rest week, and Sam sleeps. */
export const REST_AFTER_MS = 21 * 24 * 60 * 60 * 1000;

export function treeStage(verifiedHours: number): TreeStage {
  const h = Number.isFinite(verifiedHours) && verifiedHours > 0 ? verifiedHours : 0;
  if (h >= TREE_MIN_HOURS[4]) return 4;
  if (h >= TREE_MIN_HOURS[3]) return 3;
  if (h >= TREE_MIN_HOURS[2]) return 2;
  return 1;
}

export function treeArt(stage: TreeStage): `tree-${TreeStage}` {
  return `tree-${stage}`;
}

/**
 * Sam's pose. A reached goal is proud. Three weeks with nothing (no verified
 * record and no check-in) is sleepy, and that is never guilt: it says rest is fine.
 * Otherwise Sam waves. `lastActiveMs` is the latest of: a record's event time,
 * a live check-in, a pending check-in. null means nothing yet, so Sam waves.
 */
export function samPose(input: { goalReached: boolean; lastActiveMs: number | null; nowMs: number }): SamPose {
  if (input.goalReached) return 'proud';
  if (input.lastActiveMs !== null && input.nowMs - input.lastActiveMs >= REST_AFTER_MS) return 'sleepy';
  return 'wave';
}

/** The illustration each activity uses on a shift thumbnail. */
export function activityScene(activity: string): ActivityScene {
  switch (activity) {
    case 'planting':
      return 'scene-planting';
    case 'logistics':
      return 'scene-foodbank';
    case 'outreach':
      return 'scene-beach';
    case 'education':
      return 'scene-tutoring';
    default:
      return 'scene-foodbank';
  }
}

export type GoalProgress = {
  /** Attested share of the goal, 0 to 100. Earned progress only, so it is never zero once hours exist. */
  attestedPct: number;
  /** Where the hatched "waiting on" segment ends, 0 to 100. Starts where the attested fill ends. */
  pendingEndPct: number;
  /** Hours still to go from attested hours alone. 0 once reached. */
  toGo: number;
  reached: boolean;
};

/** Goal arithmetic. `goal` must be a positive number; the caller only asks when a goal is set. */
export function goalProgress(attested: number, pending: number, goal: number): GoalProgress {
  const a = Math.max(0, attested);
  const p = Math.max(0, pending);
  const attestedPct = clampPct((100 * a) / goal);
  const pendingEndPct = clampPct((100 * (a + p)) / goal);
  return {
    attestedPct,
    pendingEndPct: Math.max(attestedPct, pendingEndPct),
    toGo: Math.max(0, roundHalf(goal - a)),
    reached: a >= goal,
  };
}

function clampPct(n: number): number {
  return Math.min(100, Math.max(0, Math.round(n * 10) / 10));
}

function roundHalf(n: number): number {
  return Math.round(n * 100) / 100;
}

/** How many decimals a verified-hours figure shows: 3 stays whole, 3.5 shows one, 3.25 shows two. */
export function decimalsFor(n: number): number {
  return Number.isInteger(n) ? 0 : Number.isInteger(n * 10) ? 1 : 2;
}
