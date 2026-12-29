export function createPerformanceOverlay(document) {
  const fields = Object.fromEntries(
    ['fps', 'calls', 'triangles', 'load'].map(id => [id, document.getElementById(id)])
  );
  return {
    update(fps, stats) {
      fields.fps.textContent = fps.toFixed(1);
      fields.calls.textContent = stats.calls.toLocaleString();
      fields.triangles.textContent = stats.triangles.toLocaleString();
    },
    loaded(ms) {
      fields.load.textContent = Math.round(ms) + ' ms';
    }
  };
}
