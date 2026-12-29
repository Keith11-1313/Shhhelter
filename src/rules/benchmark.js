import { stressProfiles, stressSettings } from '../data/stress.js';

export function createBenchmark() {
  let active = false, started = null, last = null, intervals = [], invalid = false, result = null;
  let peakCalls = 0, peakTriangles = 0, profileName = null;
  function start(profile, now) {
    if (!stressProfiles[profile]) throw new RangeError('Unknown stress profile');
    active = true; started = now; last = null; intervals = []; invalid = false; result = null;
    peakCalls = 0; peakTriangles = 0; profileName = profile;
  }
  function cancel() { active = false; last = null; }
  function tick(now, stats, hidden = false) {
    if (!active) return result;
    if (hidden) invalid = true;
    const elapsed = now - started;
    if (elapsed < stressSettings.warmupMs) return null;
    if (last !== null) {
      const delta = now - last;
      if (delta > 0) intervals.push(delta);
      if (delta > 250) invalid = true;
    }
    last = now;
    peakCalls = Math.max(peakCalls, stats.calls);
    peakTriangles = Math.max(peakTriangles, stats.triangles);
    if (elapsed < stressSettings.warmupMs + stressSettings.sampleMs || !intervals.length) return null;
    const sorted = [...intervals].sort((a, b) => a - b);
    const average = 1000 * intervals.length / intervals.reduce((a, b) => a + b, 0);
    const p95 = sorted[Math.ceil(sorted.length * 0.95) - 1];
    const profile = stressProfiles[profileName];
    result = {
      profile: profileName, average, p95, frames: intervals.length, peakCalls, peakTriangles, invalid,
      withinBudget: peakCalls < profile.maxCalls && peakTriangles < profile.maxTriangles,
      targetMet: average >= profile.targetFps - 0.5
    };
    active = false;
    return result;
  }
  function progress(now) {
    if (!active) return 0;
    return Math.max(0, Math.min(1, (now - started - stressSettings.warmupMs) / stressSettings.sampleMs));
  }
  return { start, cancel, tick, progress, get active() { return active; }, get result() { return result; } };
}
