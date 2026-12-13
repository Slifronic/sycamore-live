// Crew names: a first name and a last initial, never more (src/lib/crew-name.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crewInitials, crewName, firstName } from '../src/lib/crew-name.ts';

test('a crew member shows as first name and last initial', () => {
  assert.equal(crewName('Maya Lopez'), 'Maya L.');
  assert.equal(crewName('  Maya   Lopez-Garcia  '), 'Maya L.');
  assert.equal(crewName('Jean Luc Picard'), 'Jean P.');
  assert.equal(crewName('ana reyes'), 'ana R.');
});

test('a single name stays whole, and an empty name is empty', () => {
  assert.equal(crewName('Cher'), 'Cher');
  assert.equal(crewName('   '), '');
});

test('first name and avatar initials follow the same rule', () => {
  assert.equal(firstName('Maya Lopez'), 'Maya');
  assert.equal(firstName(''), '');
  assert.equal(crewInitials('Maya Lopez'), 'ML');
  assert.equal(crewInitials('Cher'), 'C');
});
