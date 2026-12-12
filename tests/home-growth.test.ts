// Home screen rules: tree stage thresholds, Sam's pose, goal arithmetic.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REST_AFTER_MS, activityScene, goalProgress, samPose, treeArt, treeStage } from '../src/components/vol/home/growth.ts';

const DAY = 24 * 60 * 60 * 1000;

test('tree stage: 0 to 4.9 is tree-1, 5 to 14.9 tree-2, 15 to 39.9 tree-3, 40 and over tree-4', () => {
  assert.equal(treeStage(0), 1);
  assert.equal(treeStage(4.75), 1);
  assert.equal(treeStage(4.99), 1);
  assert.equal(treeStage(5), 2);
  assert.equal(treeStage(14.75), 2);
  assert.equal(treeStage(15), 3);
  assert.equal(treeStage(39.75), 3);
  assert.equal(treeStage(40), 4);
  assert.equal(treeStage(400), 4);
  assert.equal(treeArt(treeStage(40)), 'tree-4');
});

test('tree stage treats bad numbers as zero', () => {
  assert.equal(treeStage(-3), 1);
  assert.equal(treeStage(Number.NaN), 1);
});

test('Sam is proud when the goal is reached, whatever the last activity', () => {
  const now = 1_000 * DAY;
  assert.equal(samPose({ goalReached: true, lastActiveMs: now - 60 * DAY, nowMs: now }), 'proud');
  assert.equal(samPose({ goalReached: true, lastActiveMs: null, nowMs: now }), 'proud');
});

test('Sam sleeps after three weeks with nothing, and waves before that', () => {
  const now = 1_000 * DAY;
  assert.equal(REST_AFTER_MS, 21 * DAY);
  assert.equal(samPose({ goalReached: false, lastActiveMs: now - (21 * DAY - 1), nowMs: now }), 'wave');
  assert.equal(samPose({ goalReached: false, lastActiveMs: now - 21 * DAY, nowMs: now }), 'sleepy');
  assert.equal(samPose({ goalReached: false, lastActiveMs: now - 60 * DAY, nowMs: now }), 'sleepy');
  assert.equal(samPose({ goalReached: false, lastActiveMs: null, nowMs: now }), 'wave');
});

test('activity maps to its scene, and unknown activities fall back to foodbank', () => {
  assert.equal(activityScene('planting'), 'scene-planting');
  assert.equal(activityScene('logistics'), 'scene-foodbank');
  assert.equal(activityScene('outreach'), 'scene-beach');
  assert.equal(activityScene('education'), 'scene-tutoring');
  assert.equal(activityScene('general'), 'scene-foodbank');
  assert.equal(activityScene('something-new'), 'scene-foodbank');
});

test('goal: 12 of 40 hours leaves 28 to go, and pending hours never count as earned', () => {
  const g = goalProgress(12, 3.5, 40);
  assert.equal(g.attestedPct, 30);
  assert.equal(g.pendingEndPct, 38.8);
  assert.equal(g.toGo, 28);
  assert.equal(g.reached, false);
});

test('goal: pending hatched segment is clamped to 100 and never ends before the attested fill', () => {
  const over = goalProgress(38, 9, 40);
  assert.equal(over.pendingEndPct, 100);
  assert.equal(over.attestedPct, 95);
  const none = goalProgress(0, 0, 20);
  assert.equal(none.attestedPct, 0);
  assert.equal(none.pendingEndPct, 0);
  assert.equal(none.toGo, 20);
});

test('goal: reached at the goal, and to-go never goes negative', () => {
  const at = goalProgress(40, 0, 40);
  assert.equal(at.reached, true);
  assert.equal(at.toGo, 0);
  assert.equal(at.attestedPct, 100);
  const past = goalProgress(55, 0, 40);
  assert.equal(past.toGo, 0);
  assert.equal(past.attestedPct, 100);
});

test('goal: negative inputs are treated as zero', () => {
  const g = goalProgress(-2, -1, 10);
  assert.equal(g.attestedPct, 0);
  assert.equal(g.pendingEndPct, 0);
  assert.equal(g.toGo, 10);
});
