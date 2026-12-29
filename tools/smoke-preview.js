import { preview } from 'vite';
import assert from 'node:assert/strict';

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
try {
  const address = server.httpServer.address();
  const base = 'http://127.0.0.1:' + address.port;
  const appPath = process.env.GITHUB_PAGES === 'true' ? '/Shhhelter/' : '/';
  const page = await fetch(base + appPath);
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /Shhhelter/);
  const asset = html.match(/src="([^"]+\.js)"/)?.[1];
  assert.ok(asset, 'production JavaScript is referenced');
  assert.equal((await fetch(base + asset)).status, 200);
  const worker = await fetch(base + appPath + 'sw.js');
  assert.equal(worker.status, 200);
  assert.match(await worker.text(), /shhhelter-/);
  console.log('Production preview, JavaScript and offline worker served successfully.');
} finally {
  await new Promise((resolve, reject) => server.httpServer.close(error => error ? reject(error) : resolve()));
}
