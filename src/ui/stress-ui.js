import { stressProfiles } from '../data/stress.js';
import { createBenchmark } from '../rules/benchmark.js';

export function createStressUI(document, scene) {
  const byId = id => document.getElementById(id);
  const toggle = byId('stress-toggle');
  const panel = byId('stress-panel');
  const profile = byId('stress-profile');
  const scale = byId('stress-scale');
  const run = byId('stress-run');
  const save = byId('stress-save');
  const status = byId('stress-status');
  const resolution = byId('stress-resolution');
  const controls = byId('controls');
  const hint = byId('hint');
  const benchmark = createBenchmark();
  let enabled = false;
  let record = null;
  let lastUpdate = 0;

  function configure() {
    benchmark.cancel();
    record = null;
    save.disabled = true;
    run.textContent = 'Start 30s sample';
    scene.setStress(enabled ? profile.value : null, Number(scale.value));
    status.textContent = enabled ? 'Ready. Keep this tab visible during the sample.' : '';
    const canvas = scene.canvas;
    resolution.textContent = enabled
      ? canvas.width + ' × ' + canvas.height + ' · ' + scene.pixelRatio.toFixed(2) + '× pixel ratio'
      : '';
  }
  toggle.addEventListener('click', () => {
    enabled = !enabled;
    if (enabled) {
      byId('interaction').hidden = true;
      byId('tip').hidden = true;
    }
    panel.hidden = !enabled;
    controls.hidden = enabled;
    hint.hidden = enabled;
    scene.canvas.style.pointerEvents = enabled ? 'none' : '';
    toggle.textContent = enabled ? 'Return to scene' : 'Stress test';
    toggle.setAttribute('aria-pressed', String(enabled));
    configure();
  });
  profile.addEventListener('change', configure);
  scale.addEventListener('change', configure);
  run.addEventListener('click', () => {
    if (benchmark.active) {
      benchmark.cancel();
      run.textContent = 'Start 30s sample';
      status.textContent = 'Sample cancelled.';
      return;
    }
    record = null;
    save.disabled = true;
    benchmark.start(profile.value, performance.now());
    run.textContent = 'Cancel sample';
    status.textContent = 'Warming up…';
  });
  window.addEventListener('resize', () => {
    if (!enabled) return;
    if (benchmark.active) {
      benchmark.cancel();
      run.textContent = 'Start 30s sample';
      status.textContent = 'Sample cancelled because the viewport changed.';
    }
    resolution.textContent = scene.canvas.width + ' × ' + scene.canvas.height +
      ' · ' + scene.pixelRatio.toFixed(2) + '× pixel ratio';
  });
  save.addEventListener('click', () => {
    if (!record) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(record, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'shhhelter-' + record.profile + '-sample.json';
    link.click();
    URL.revokeObjectURL(url);
  });

  return {
    get enabled() { return enabled; },
    update(now, stats) {
      const wasActive = benchmark.active;
      const result = benchmark.tick(now, stats, document.hidden);
      if (wasActive && !benchmark.active && result) {
        const target = stressProfiles[result.profile].targetFps;
        record = {
          ...result, targetFps: target, scale: Number(scale.value),
          pixelRatio: scene.pixelRatio, width: scene.canvas.width, height: scene.canvas.height,
          measuredAt: new Date().toISOString()
        };
        status.textContent = (result.invalid ? 'Invalid sample' : result.targetMet && result.withinBudget ? 'Target met' : 'Below target or over budget') +
          ' · ' + result.average.toFixed(1) + ' fps · p95 ' + result.p95.toFixed(1) + ' ms · ' +
          result.peakCalls + ' calls · ' + result.peakTriangles.toLocaleString() + ' triangles';
        run.textContent = 'Start 30s sample';
        save.disabled = false;
      } else if (benchmark.active && now - lastUpdate > 500) {
        const progress = benchmark.progress(now);
        status.textContent = progress === 0 ? 'Warming up…' : 'Sampling · ' + Math.round(progress * 100) + '%';
        lastUpdate = now;
      }
    }
  };
}
