export const world = {
  width: 18,
  depth: 12,
  start: { x: 8, z: 9 },
  house: { minX: 2, maxX: 7, minZ: 2, maxZ: 7 },
  door: { x: 5, z: 7 },
  vehicle: { cells: [{ x: 12, z: 4 }, { x: 13, z: 4 }, { x: 12, z: 5 }, { x: 13, z: 5 }] },
  interactables: {
    house: { name: 'Shelter house', approach: { x: 5, z: 8 }, destination: { x: 5, z: 6 } },
    door: { name: 'Shelter door', approach: { x: 5, z: 8 }, destination: { x: 5, z: 6 } },
    vehicle: { name: 'Parked vehicle', approach: { x: 11, z: 5 } }
  }
};

export function isHouseCell(x, z) {
  const h = world.house;
  return x > h.minX && x < h.maxX && z > h.minZ && z < h.maxZ;
}

export function isWallCell(x, z) {
  const h = world.house;
  if (x < h.minX || x > h.maxX || z < h.minZ || z > h.maxZ) return false;
  if (x === world.door.x && z === world.door.z) return false;
  const perimeter = x === h.minX || x === h.maxX || z === h.minZ || z === h.maxZ;
  const partition = (x === 4 && z >= 3 && z <= 6 && z !== 4) || (z === 5 && x === 5);
  return perimeter || partition;
}

export function isWalkable(x, z) {
  return Number.isInteger(x) && Number.isInteger(z) &&
    x >= 0 && z >= 0 && x < world.width && z < world.depth &&
    !isWallCell(x, z) && !world.vehicle.cells.some(cell => cell.x === x && cell.z === z);
}
