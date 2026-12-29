import test from 'node:test';
import assert from 'node:assert/strict';
import { createTownBoxes, createDummyPositions } from '../src/rules/stress-town.js';
import { stressProfiles, stressSettings } from '../src/data/stress.js';
import { createBenchmark } from '../src/rules/benchmark.js';

for (const [name, profile] of Object.entries(stressProfiles)) {
  test(name + ' workload stays below budgets', () => {
    const chunks = createTownBoxes(name);
    const batches = chunks.flat();
    assert.equal(chunks.length, 16);
    assert.equal(batches.length, 16 * profile.batchesPerChunk);
    assert.ok(batches.every(batch => batch.length > 0));
    const boxes = batches.reduce((sum, batch) => sum + batch.length, 0);
    assert.equal(boxes, profile.staticBoxes);
    assert.ok(batches.length + 1 < profile.maxCalls);
    assert.ok((boxes + stressSettings.dummyCount) * 12 < profile.maxTriangles);
    assert.ok(batches.flat().every(box => Object.values(box).every(Number.isFinite)));
  });
}

test('six dummies move along the road', () => {
  const first = createDummyPositions(0);
  const later = createDummyPositions(1);
  assert.equal(first.length, 6);
  assert.notDeepEqual(first, later);
  assert.ok(later.every(p => p.x >= 4 && p.x <= 43));
});

test('benchmark ignores warmup and reports measured budgets', () => {
  const bench = createBenchmark();
  bench.start('mobile', 0);
  const stats = { calls: 81, triangles: 55368 };
  assert.equal(bench.tick(500, stats), null);
  for (let now = 1000; now <= 31000; now += 20) bench.tick(now, stats);
  assert.equal(bench.active, false);
  assert.equal(bench.result.average, 50);
  assert.equal(bench.result.withinBudget, true);
  assert.equal(bench.result.targetMet, true);
  assert.equal(bench.result.invalid, false);
});

test('hidden tabs and long stalls invalidate samples', () => {
  const bench = createBenchmark();
  bench.start('laptop', 0);
  const stats = { calls: 225, triangles: 138312 };
  bench.tick(1000, stats, true);
  bench.tick(31000, stats);
  assert.equal(bench.result.invalid, true);
});
