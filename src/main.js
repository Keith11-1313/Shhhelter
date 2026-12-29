import { createFrameMeter } from './rules/frame-meter.js';
import { createMovement } from './rules/movement.js';
import { createCameraState } from './rules/camera.js';
import { createScene } from './render/scene.js';
import { createPerformanceOverlay } from './ui/performance-overlay.js';
import { createGameUI } from './ui/game-ui.js';
import { bindControls } from './ui/controls.js';
import { performanceSettings } from './data/performance.js';
import './ui/style.css';

const overlay = createPerformanceOverlay(document);
const movement = createMovement();
const view = createCameraState(movement.position);
const scene = createScene(document.getElementById('game'));
const ui = createGameUI(document, movement);
let highlight = null;
bindControls({
  canvas: scene.canvas, scene, view, movement, buttons: ui.buttons,
  setHighlight(id) { highlight = id; },
  showTip: ui.showTip
});
const meter = createFrameMeter(performanceSettings.sampleIntervalMs);
let previous = null;

function frame(now) {
  if (previous !== null) movement.update((now - previous) / 1000);
  else overlay.loaded(performance.now());
  previous = now;
  ui.sync();
  view.follow(movement.position);
  const stats = scene.render(movement, view, highlight);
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
