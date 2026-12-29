import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, relative, sep } from 'node:path';

const root = 'dist';
const basePath = process.env.GITHUB_PAGES === 'true' ? '/Shhhelter/' : '/';
async function listFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await listFiles(path));
    else if (entry.name !== 'sw.js') files.push(path);
  }
  return files;
}
const files = (await listFiles(root)).sort();
const hash = createHash('sha256');
for (const file of files) hash.update(await readFile(file));
const cache = 'shhhelter-' + hash.digest('hex').slice(0, 12);
const urls = files.map(file => basePath + relative(root, file).split(sep).join('/'));
await writeFile(join(root, 'sw.js'), `
const CACHE = ${JSON.stringify(cache)};
const FILES = ${JSON.stringify([basePath, ...urls])};
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith('shhhelter-') && key !== CACHE).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request).then(hit => hit || fetch(event.request)));
});
`);
console.log('Offline cache prepared for ' + urls.length + ' files.');
