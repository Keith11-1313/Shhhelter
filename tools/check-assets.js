import { readdir, readFile, stat } from 'node:fs/promises';
import { join, basename } from 'node:path';

const root = 'assets';
const limits = { prop: 100, furniture: 300, vehicle: 800, building: 1500, character: 1200 };

async function listFiles(directory) {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await listFiles(path));
    else files.push(path);
  }
  return files;
}

function parseGlb(buffer, file) {
  if (buffer.toString('ascii', 0, 4) !== 'glTF' || buffer.readUInt32LE(4) !== 2) {
    throw new Error(file + ': expected a glTF 2.0 binary file');
  }
  if (buffer.readUInt32LE(8) !== buffer.length) throw new Error(file + ': GLB length header does not match file size');
  const chunkLength = buffer.readUInt32LE(12);
  if (buffer.readUInt32LE(16) !== 0x4e4f534a || 20 + chunkLength > buffer.length) {
    throw new Error(file + ': invalid JSON chunk');
  }
  return JSON.parse(buffer.toString('utf8', 20, 20 + chunkLength));
}

function trianglesFor(document, file) {
  const accessors = document.accessors ?? [];
  let total = 0;
  for (const [meshIndex, mesh] of (document.meshes ?? []).entries()) {
    for (const [primitiveIndex, primitive] of (mesh.primitives ?? []).entries()) {
      const mode = primitive.mode ?? 4;
      if (mode === 4 || mode === 5 || mode === 6) {
        const accessorIndex = primitive.indices ?? primitive.attributes?.POSITION;
        const accessor = accessors[accessorIndex];
        if (!accessor) throw new Error(file + ': missing position or index accessor for mesh ' + meshIndex);
        const count = accessor.count;
        const triangles = mode === 4 ? Math.floor(count / 3) : Math.max(0, count - 2);
        total += triangles;
      } else if (![0, 1, 2, 3].includes(mode)) {
        throw new Error(file + ': unsupported primitive mode ' + mode + ' in mesh ' + meshIndex + '/' + primitiveIndex);
      }
    }
  }
  return total;
}

const files = await listFiles(root);
const unsupported = files.filter(file => /\.(gltf|obj|fbx)$/i.test(file));
if (unsupported.length) throw new Error('Only compressed GLB model files are allowed in assets: ' + unsupported.join(', '));

const models = files.filter(file => file.toLowerCase().endsWith('.glb'));
let violations = 0;
for (const file of models) {
  const name = basename(file).replace(/\.glb$/i, '').toLowerCase();
  const category = Object.keys(limits).find(key => new RegExp('(^|[-_ ])' + key + '($|[-_ ])').test(name));
  if (!category) {
    console.error(file + ': name must include one model category (' + Object.keys(limits).join(', ') + ')');
    violations++;
    continue;
  }
  try {
    const document = parseGlb(await readFile(file), file);
    const triangles = trianglesFor(document, file);
    if (triangles > limits[category]) {
      console.error(file + ': ' + triangles + ' triangles exceeds ' + category + ' limit of ' + limits[category]);
      violations++;
    } else {
      console.log(file + ': ' + triangles + '/' + limits[category] + ' triangles (' + category + ')');
    }
  } catch (error) {
    console.error(error.message);
    violations++;
  }
}
if (violations) process.exitCode = 1;
else if (!models.length) console.log('No GLB models are present yet. Future model files will be checked against category triangle limits.');
else console.log(models.length + ' GLB model(s) passed triangle limits.');

const html = await readFile('dist/index.html', 'utf8');
const requested = new Set();
for (const match of html.matchAll(/<(?:script|link)\b[^>]*>/gi)) {
  const tag = match[0];
  const relevant = /<script\b/i.test(tag) || /rel=["'](?:stylesheet|modulepreload)["']/i.test(tag);
  if (!relevant) continue;
  const source = tag.match(/\b(?:src|href)=["']([^"']+)["']/i)?.[1];
  if (source && !/^(?:https?:|data:|\/\/)/i.test(source)) {
    const relativePath = source.replace(/^\//, '').replace(/^Shhhelter\//, '');
    requested.add(join('dist', relativePath));
  }
}
if (!requested.size) throw new Error('No initial JavaScript or CSS assets found in dist/index.html');
let bytes = (await stat('dist/index.html')).size;
for (const file of requested) bytes += (await stat(file)).size;
const maximumBytes = 10 * 1024 * 1024;
if (bytes >= maximumBytes) throw new Error('Initial download is ' + bytes + ' bytes, at or above the 10 MB limit');
console.log('Initial HTML + entry JavaScript/CSS: ' + bytes + '/' + maximumBytes + ' bytes across ' + (requested.size + 1) + ' file(s).');
