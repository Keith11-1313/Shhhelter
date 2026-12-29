import { world } from '../data/world.js';

export function createGameUI(document, movement) {
  const ids = ['left', 'right', 'center', 'walls', 'run'];
  const buttons = Object.fromEntries(ids.map(id => [id, document.getElementById(id)]));
  const tip = document.getElementById('tip');
  const menu = document.getElementById('interaction');
  const title = document.getElementById('interaction-title');
  const primary = document.getElementById('interaction-primary');
  const close = document.getElementById('interaction-close');
  let last = '';
  primary.addEventListener('click', () => {
    if (movement.inVehicle) movement.exitVehicle();
    else movement.enterVehicle();
  });
  close.addEventListener('click', () => movement.closeInteraction());
  return {
    buttons,
    showTip(id, x, y) {
      tip.hidden = !id;
      if (!id) return;
      tip.textContent = world.interactables[id].name;
      tip.style.left = Math.max(8, Math.min(x + 12, window.innerWidth - 155)) + 'px';
      tip.style.top = Math.max(8, y - 38) + 'px';
    },
    sync() {
      const state = movement.inVehicle ? 'inside-vehicle' : movement.interaction;
      if (state === 'house' || state === 'door') {
        movement.enterHouse();
        return;
      }
      const visible = state === 'vehicle' || state === 'inside-vehicle';
      menu.hidden = !visible;
      if (state !== last && visible) {
        title.textContent = state === 'vehicle' ? 'Parked vehicle' : 'Inside vehicle';
        primary.textContent = state === 'vehicle' ? 'Enter vehicle' : 'Exit vehicle';
        close.hidden = state === 'inside-vehicle';
      }
      last = state;
    }
  };
}
