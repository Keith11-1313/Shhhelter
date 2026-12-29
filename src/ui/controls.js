import { cameraSettings } from '../data/camera.js';

export function bindControls({ canvas, scene, view, movement, setHighlight, showTip, buttons, isEnabled = () => true }) {
  const pointers = new Map();
  let touchSelected = null;
  let gesture = null;
  const abort = new AbortController();
  const options = { signal: abort.signal };
  const on = (target, event, fn, extra = {}) => target.addEventListener(event, fn, { ...options, ...extra });

  function highlight(id, x = 0, y = 0) {
    setHighlight(id);
    showTip(id, x, y);
  }
  function activate(hit) {
    if (hit?.id) movement.interact(hit.id);
    else if (hit?.cell) movement.plan(hit.cell);
    touchSelected = null;
    highlight(null);
  }
  function metrics() {
    const [a, b] = [...pointers.values()];
    return {
      x: (a.x + b.x) / 2, y: (a.y + b.y) / 2,
      distance: Math.hypot(b.x - a.x, b.y - a.y),
      angle: Math.atan2(b.y - a.y, b.x - a.x)
    };
  }
  on(canvas, 'pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button !== 0 && event.button !== 1 && event.button !== 2) return;
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, {
      x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY,
      type: event.pointerType, dragged: event.button !== 0
    });
    if (pointers.size === 2) {
      for (const p of pointers.values()) p.dragged = true;
      gesture = metrics();
      highlight(null);
    }
  });
  on(canvas, 'pointermove', event => {
    const p = pointers.get(event.pointerId);
    if (!p) {
      if (event.pointerType === 'mouse') {
        const hit = scene.pick(event.clientX, event.clientY);
        highlight(hit?.id ?? null, event.clientX, event.clientY);
      }
      return;
    }
    const oldX = p.x, oldY = p.y;
    p.x = event.clientX; p.y = event.clientY;
    if (Math.hypot(p.x - p.startX, p.y - p.startY) > 6) p.dragged = true;
    if (pointers.size >= 2) {
      const next = metrics();
      if (gesture && gesture.distance > 0 && next.distance > 0) {
        view.zoomBy(next.distance / gesture.distance);
        let delta = next.angle - gesture.angle;
        if (delta > Math.PI) delta -= 2 * Math.PI;
        if (delta < -Math.PI) delta += 2 * Math.PI;
        view.rotate(delta);
        view.pan(next.x - gesture.x, next.y - gesture.y, scene.worldPerPixel(view));
      }
      gesture = next;
    } else if (p.dragged) {
      view.pan(p.x - oldX, p.y - oldY, scene.worldPerPixel(view));
      highlight(null);
    }
  });
  function release(event, cancelled) {
    const p = pointers.get(event.pointerId);
    if (!p) return;
    pointers.delete(event.pointerId);
    if (pointers.size < 2) gesture = null;
    if (cancelled || p.dragged) return;
    const hit = scene.pick(event.clientX, event.clientY);
    if (p.type === 'touch' && hit?.id && touchSelected !== hit.id) {
      touchSelected = hit.id;
      highlight(hit.id, event.clientX, event.clientY);
    } else activate(hit);
  }
  on(canvas, 'pointerup', event => release(event, false));
  on(canvas, 'pointercancel', event => release(event, true));
  on(canvas, 'pointerleave', () => { if (!pointers.size && !touchSelected) highlight(null); });
  on(canvas, 'contextmenu', event => event.preventDefault());
  on(canvas, 'wheel', event => {
    event.preventDefault();
    view.zoomBy(Math.exp(-event.deltaY * 0.0015));
  }, { passive: false });
  const rotate = direction => view.rotate(direction * cameraSettings.rotationStep);
  const toggleRun = () => {
    movement.setRunning(!movement.running);
    buttons.run.setAttribute('aria-pressed', String(movement.running));
    buttons.run.textContent = movement.running ? 'Run on' : 'Run off';
  };
  on(buttons.left, 'click', () => rotate(-1));
  on(buttons.right, 'click', () => rotate(1));
  on(buttons.center, 'click', () => view.recenter(movement.position));
  on(buttons.walls, 'click', () => { buttons.walls.textContent = 'Walls: ' + view.cycleWalls(); });
  on(buttons.run, 'click', toggleRun);
  on(window, 'keydown', event => {
    if (event.repeat || !isEnabled()) return;
    if (event.code === 'KeyQ') rotate(-1);
    if (event.code === 'KeyE') rotate(1);
    if (event.key === 'Shift') toggleRun();
    if (event.key === 'Escape') { movement.closeInteraction(); highlight(null); }
  });
  return () => abort.abort();
}

