import { createFrameMeter } from './rules/frame-meter.js';
import { createScene } from './render/scene.js';
import { createPerformanceOverlay } from './ui/performance-overlay.js';
import { performanceSettings } from './data/performance.js';
import './ui/style.css';

const overlay = createPerformanceOverlay(document);
const scene = createScene(document.getElementById('game'));
const meter = createFrameMeter(performanceSettings.sampleIntervalMs);
let firstFrame = true;

function frame(now) {
  const stats = scene.render();
  if (firstFrame) {
    overlay.loaded(performance.now());
    firstFrame = false;
  }
  const fps = meter(now);
  if (fps !== null) overlay.update(fps, stats);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(error => console.warn('Offline setup failed', error));
  });
}
