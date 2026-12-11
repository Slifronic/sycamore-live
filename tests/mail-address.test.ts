// The mailbox normaliser behind "not your own email" and the per-recipient mail cap.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normaliseMailbox } from '../src/lib/mail-address.ts';

test('mailbox: lowercases and trims', () => {
  assert.equal(normaliseMailbox('  Ana.Reyes@Example.TEST '), 'ana.reyes@example.test');
});

test('mailbox: a plus tag is the same mailbox', () => {
  assert.equal(normaliseMailbox('ana+club@gmail.com'), 'ana@gmail.com');
  assert.equal(normaliseMailbox('Ana+a+b@Gmail.com'), 'ana@gmail.com');
  assert.equal(normaliseMailbox('ana+@gmail.com'), 'ana@gmail.com');
});

test('mailbox: the domain keeps its plus, and dots are left alone', () => {
  assert.equal(normaliseMailbox('ana.reyes@sub+x.example.org'), 'ana.reyes@sub+x.example.org');
  assert.equal(normaliseMailbox('ana.reyes@gmail.com'), 'ana.reyes@gmail.com');
});

test('mailbox: no @ or a bare plus address is returned lowercased, not split', () => {
  assert.equal(normaliseMailbox('NotAnEmail+x'), 'notanemail+x');
  assert.equal(normaliseMailbox('+x@example.test'), '+x@example.test');
});
