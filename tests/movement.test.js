import test from 'node:test';
import assert from 'node:assert/strict';
import { world, isWalkable } from '../src/data/world.js';
import { findPath, createMovement } from '../src/rules/movement.js';
import { createCameraState } from '../src/rules/camera.js';

function settle(movement) {
  for (let i = 0; i < 1000 && movement.moving; i++) movement.update(0.05);
  movement.update(0);
  assert.equal(movement.moving, false);
}

test('all walkable cells and interaction approaches are reachable', () => {
  for (let z = 0; z < world.depth; z++) {
    for (let x = 0; x < world.width; x++) {
      if (isWalkable(x, z)) assert.notEqual(findPath(world.start, { x, z }), null, x + ',' + z);
    }
  }
  for (const target of Object.values(world.interactables)) {
    assert.notEqual(findPath(world.start, target.approach), null);
  }
});

test('paths avoid walls and vehicle and reject outside cells', () => {
  const path = findPath(world.start, { x: 3, z: 3 });
  assert.ok(path.length);
  let previous = world.start;
  for (const cell of path) {
    assert.ok(isWalkable(cell.x, cell.z));
    assert.equal(Math.abs(cell.x - previous.x) + Math.abs(cell.z - previous.z), 1);
    previous = cell;
  }
  assert.equal(findPath(world.start, { x: 2, z: 2 }), null);
  assert.equal(findPath(world.start, { x: -1, z: 0 }), null);
  assert.equal(findPath(world.start, { x: 12, z: 4 }), null);
});

test('house entry and vehicle interaction complete after walking', () => {
  const movement = createMovement();
  assert.ok(movement.interact('door'));
  settle(movement);
  assert.equal(movement.interaction, 'door');
  assert.ok(movement.enterHouse());
  settle(movement);
  assert.equal(movement.indoors, true);
  assert.ok(movement.interact('vehicle'));
  settle(movement);
  assert.equal(movement.interaction, 'vehicle');
  assert.ok(movement.enterVehicle());
  assert.equal(movement.inVehicle, true);
  assert.equal(movement.plan(world.start), false);
  movement.exitVehicle();
  assert.equal(movement.inVehicle, false);
});

test('redirecting while moving stays on a valid segment', () => {
  const movement = createMovement();
  movement.plan({ x: 5, z: 6 });
  movement.update(0.1);
  assert.ok(movement.plan({ x: 10, z: 8 }));
  settle(movement);
  assert.deepEqual(movement.position, { x: 10, z: 8 });
});

test('camera follows until panned and recenter restores follow', () => {
  const view = createCameraState(world.start);
  view.pan(10, 10, 0.01);
  const panned = { x: view.x, z: view.z };
  view.follow({ x: 1, z: 1 });
  assert.deepEqual({ x: view.x, z: view.z }, panned);
  view.recenter({ x: 1, z: 1 });
  assert.equal(view.following, true);
  assert.equal(view.x, 1);
  view.zoomBy(100);
  assert.equal(view.zoom, 2.5);
  view.zoomBy(0.001);
  assert.equal(view.zoom, 0.65);
  assert.deepEqual([view.cycleWalls(), view.cycleWalls(), view.cycleWalls()], ['up', 'down', 'cutaway']);
});
