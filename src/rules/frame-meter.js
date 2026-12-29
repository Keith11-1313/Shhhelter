export function createFrameMeter(intervalMs = 500) {
  if (!(intervalMs > 0)) throw new RangeError('Interval must be positive');
  let start = null;
  let frames = 0;
  return function tick(now) {
    if (start === null) {
      start = now;
      return null;
    }
    frames++;
    const elapsed = now - start;
    if (elapsed < intervalMs) return null;
    const fps = frames * 1000 / elapsed;
    start = now;
    frames = 0;
    return fps;
  };
}
