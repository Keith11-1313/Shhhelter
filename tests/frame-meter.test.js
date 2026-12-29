import test from 'node:test';
import assert from 'node:assert/strict';
import { createFrameMeter } from '../src/rules/frame-meter.js';

test('measures frames over the sampling interval', () => {
  const tick = createFrameMeter(500);
  assert.equal(tick(0), null);
  assert.equal(tick(250), null);
  assert.equal(tick(500), 4);
  assert.equal(tick(1000), 2);
});

test('rejects invalid intervals', () => {
  assert.throws(() => createFrameMeter(0), RangeError);
});
