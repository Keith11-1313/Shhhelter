import { stressProfiles, stressSettings } from '../data/stress.js';

// Fixed layout and deterministic detail placement make runs comparable.
export function createTownBoxes(profileName) {
  const profile = stressProfiles[profileName];
  if (!profile) throw new RangeError('Unknown stress profile');
  const { chunksPerSide, chunkSize } = stressSettings;
  const perChunk = profile.staticBoxes / (chunksPerSide ** 2);
  const chunks = [];
  for (let cz = 0; cz < chunksPerSide; cz++) {
    for (let cx = 0; cx < chunksPerSide; cx++) {
      const boxes = [];
      const ox = cx * chunkSize, oz = cz * chunkSize;
      const add = (x, y, z, sx, sy, sz, color) =>
        boxes.push({ x: ox + x, y, z: oz + z, sx, sy, sz, color });
      const lots = [];
      add(6, -0.12, 6, 12, 0.2, 12, 0x76856e);
      add(6, 0, 10.9, 12, 0.06, 2.2, 0x657078);
      add(10.9, 0, 5, 2.2, 0.06, 10, 0x657078);
      for (let lot = 0; lot < 4; lot++) {
        const x = 2.4 + (lot % 2) * 4.6;
        const z = 2.4 + Math.floor(lot / 2) * 4.6;
        lots.push({ x, z });
        add(x, 1, z, 3.3, 2, 3.3, [0xb1a99b, 0xaaa99d, 0xb7ad9f, 0xa2a69c][lot]);
        add(x, 2.1, z, 3.7, 0.2, 3.7, 0x778089);
        add(x, 0.85, z + 1.67, 0.7, 1.7, 0.08, 0x796e5e);
        for (const side of [-1, 1]) {
          add(x + side * 1.05, 1.3, z + 1.68, 0.65, 0.7, 0.09, 0x718894);
          add(x + side * 1.68, 1.3, z, 0.09, 0.7, 1, 0x718894);
        }
        for (let post = 0; post < 4; post++) {
          add(x - 1.7 + post * 1.1, 0.3, z - 1.95, 0.09, 0.6, 0.09, 0x8e806c);
        }
        add(x, 0.42, z - 1.95, 3.5, 0.08, 0.08, 0x8e806c);
      }
      for (let mark = 0; mark < 6; mark++) {
        add(0.8 + mark * 2, 0.04, 10.9, 0.8, 0.02, 0.07, 0xb0aa91);
      }
      // Roof tiles provide additional visible triangles in the stress workload.
      const tileCount = 13 * 14;
      for (let i = 0; boxes.length < perChunk; i++) {
        const lot = lots[i % 4];
        const tile = (Math.floor(i / 4) * 73) % tileCount;
        const tx = tile % 13, tz = Math.floor(tile / 13);
        add(lot.x - 1.62 + tx * 0.27, 2.215, lot.z - 1.625 + tz * 0.25,
          0.25, 0.03, 0.23, (tx + tz) % 2 ? 0x858c90 : 0x7e878d);
      }
      // Split static instances into fixed batches to exercise draw-call budgets.
      const batches = Array.from({ length: profile.batchesPerChunk }, () => []);
      boxes.forEach((box, index) => batches[index % batches.length].push(box));
      chunks.push(batches);
    }
  }
  return chunks;
}

export function createDummyPositions(seconds) {
  return Array.from({ length: stressSettings.dummyCount }, (_, index) => {
    const travel = (index * 7 + seconds * (1.1 + index * 0.07)) % 78;
    return { x: 4 + (travel <= 39 ? travel : 78 - travel), z: 10.9 + Math.floor(index / 3) * 12, y: 0.65 };
  });
}
