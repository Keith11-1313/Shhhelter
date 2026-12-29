import test from 'node:test';
import assert from 'node:assert/strict';
import { stressPixelRatio, stressProfiles } from '../src/data/stress.js';

test('phone profile preserves the plan resolution floor', () => {
  assert.equal(stressPixelRatio(stressProfiles.mobile, 3, 1), 3);
  assert.equal(stressPixelRatio(stressProfiles.mobile, 3, 0.75), 2.25);
  assert.equal(stressPixelRatio(stressProfiles.mobile, 0.8, 1), 0.8);
});

test('laptop profile caps native pixel ratio at 1.5', () => {
  assert.equal(stressPixelRatio(stressProfiles.laptop, 2, 1), 1.5);
  assert.equal(stressPixelRatio(stressProfiles.laptop, 1.25, 1), 1.25);
});
