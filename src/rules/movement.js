import { isWalkable, world, isHouseCell } from '../data/world.js';

const key = ({ x, z }) => x + ',' + z;
const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Four-way breadth-first search keeps paths clear of blocked corners.
export function findPath(start, goal) {
  if (!isWalkable(start.x, start.z) || !isWalkable(goal.x, goal.z)) return null;
  const queue = [start];
  const previous = new Map([[key(start), null]]);
  for (let i = 0; i < queue.length; i++) {
    const current = queue[i];
    if (key(current) === key(goal)) {
      const path = [];
      let cursor = current;
      while (previous.get(key(cursor)) !== null) {
        path.push(cursor);
        cursor = previous.get(key(cursor));
      }
      return path.reverse();
    }
    for (const [dx, dz] of directions) {
      const next = { x: current.x + dx, z: current.z + dz };
      if (isWalkable(next.x, next.z) && !previous.has(key(next))) {
        previous.set(key(next), current);
        queue.push(next);
      }
    }
  }
  return null;
}

export function createMovement() {
  const position = { ...world.start };
  let cell = { ...world.start };
  let path = [];
  let pending = null;
  let interaction = null;
  let inVehicle = false;
  let running = false;

  function plan(goal, action = null) {
    if (inVehicle) return false;
    // Finish the current segment before turning so a new route cannot cross a wall.
    const origin = path.length ? path[0] : cell;
    const route = findPath(origin, goal);
    if (!route) return false;
    const atOrigin = Math.hypot(position.x - origin.x, position.z - origin.z) < 0.0001;
    path = atOrigin ? route : [origin, ...route];
    pending = action;
    interaction = null;
    return true;
  }

  function interact(id) {
    const target = world.interactables[id];
    return target ? plan(target.approach, id) : false;
  }

  function enterVehicle() {
    if (interaction !== 'vehicle') return false;
    inVehicle = true;
    interaction = null;
    return true;
  }

  function exitVehicle() {
    if (!inVehicle) return;
    inVehicle = false;
  }

  function enterHouse() {
    if (interaction !== 'house' && interaction !== 'door') return false;
    const destination = world.interactables[interaction].destination;
    return plan(destination);
  }

  function update(seconds) {
    let distance = Math.min(Math.max(seconds, 0), 0.1) * (running ? 4 : 2);
    while (path.length && distance >= 0) {
      const next = path[0];
      const dx = next.x - position.x;
      const dz = next.z - position.z;
      const remaining = Math.hypot(dx, dz);
      if (remaining > distance && remaining > 0) {
        position.x += dx / remaining * distance;
        position.z += dz / remaining * distance;
        break;
      }
      position.x = next.x;
      position.z = next.z;
      cell = { ...next };
      path.shift();
      distance -= remaining;
    }
    if (!path.length && pending) {
      interaction = pending;
      pending = null;
    }
  }

  return {
    position, plan, interact, update, enterHouse, enterVehicle, exitVehicle,
    setRunning(value) { running = Boolean(value); },
    closeInteraction() { interaction = null; },
    get interaction() { return interaction; },
    get inVehicle() { return inVehicle; },
    get running() { return running; },
    get moving() { return path.length > 0; },
    get indoors() { return isHouseCell(Math.round(position.x), Math.round(position.z)); }
  };
}
