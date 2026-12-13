import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CODE_LENGTH, isCompleteCode, normalizeCode } from '../../src/app/(vol)/checkin/code.ts';

test('a clean code is returned as it is', () => {
  assert.equal(normalizeCode('ABC123'), 'ABC123');
  assert.equal(CODE_LENGTH, 6);
});

test('case is ignored', () => {
  assert.equal(normalizeCode('abc123'), 'ABC123');
  assert.equal(normalizeCode('AbC123'), 'ABC123');
});

test('spaces, dashes and surrounding whitespace are dropped', () => {
  assert.equal(normalizeCode('  abc 123 '), 'ABC123');
  assert.equal(normalizeCode('ABC-123'), 'ABC123');
  assert.equal(normalizeCode('\tab-c 1 2\n3'), 'ABC123');
  assert.equal(normalizeCode('--ABC--123--'), 'ABC123');
});

test('anything beyond six characters is cut off', () => {
  assert.equal(normalizeCode('ABC1234'), 'ABC123');
  assert.equal(normalizeCode('ABC 123 456'), 'ABC123');
});

test('fullwidth letters and digits fold to plain ones', () => {
  assert.equal(normalizeCode('ＡＢＣ１２３'), 'ABC123');
});

test('a pasted check-in link gives its code', () => {
  assert.equal(normalizeCode('https://sycamore.example/checkin?code=abc-123'), 'ABC123');
  assert.equal(normalizeCode('/checkin?code=ABC123&x=1'), 'ABC123');
  assert.equal(normalizeCode('/checkin?code=ab%20c123'), 'ABC123');
});

test('empty and symbol-only input gives an empty code', () => {
  assert.equal(normalizeCode(''), '');
  assert.equal(normalizeCode('  --  '), '');
});

test('isCompleteCode needs exactly six characters after normalising', () => {
  assert.equal(isCompleteCode('ab-c12'), false);
  assert.equal(isCompleteCode('ab-c123'), true);
  assert.equal(isCompleteCode(''), false);
});
