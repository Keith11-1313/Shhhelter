export const stressProfiles = Object.freeze({
  mobile: { label: 'Phone', staticBoxes: 4608, batchesPerChunk: 5, targetFps: 30, maxCalls: 100, maxTriangles: 60000, pixelCap: null },
  laptop: { label: 'Laptop', staticBoxes: 11520, batchesPerChunk: 14, targetFps: 60, maxCalls: 250, maxTriangles: 150000, pixelCap: 1.5 }
});
export const stressSettings = Object.freeze({ chunksPerSide: 4, chunkSize: 12, dummyCount: 6, warmupMs: 1000, sampleMs: 30000 });

export function stressPixelRatio(profile, deviceRatio, scale) {
  return Math.min(deviceRatio || 1, profile.pixelCap ?? Infinity) * scale;
}
