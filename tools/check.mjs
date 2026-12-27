// Data checks without a browser: node tools/check.mjs
// 1. no geometry of a furnished zone inside the closed room  2. walking maps closed there
// 3. no absolute request to another host in the code  4. every imported module exists  5. no file over 20 MB
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), data = path.join(root, 'casa/datos'), problems = [];
const ZONES = new Set(['agua', 'edif', 'pared', 'piso', 'techo', 'cubierta', 'salon', 'cocina', 'dorm', 'norte', 'bano', 'garaje', 'gpared', 'gpiso', 'gtecho', 'parcela', 'terraza']);
const inRoom = (x, y, z) => x > -7.2 && x < -3.36 && y > .03 && y < 2.70 && z > -5.08 && z < -1.48;

function positions(raw, at, m) {
  const n = m.n, [size, parts] = m.b[0], out = [[], [], []];
  for (let c = 0; c < 3; c++) for (let i = 0, a = 0; i < n; i++) {
    let v = 0; for (let s = 0; s < size; s++) v |= raw[at + s * n * parts + c * n + i] << (8 * s);
    a = (a + ((v >>> 1) ^ -(v & 1))) & 0xffff; out[c].push(m.lo[c] + a * (Array.isArray(m.k) ? m.k[c] : m.k) / 65535);
  }
  return out;
}

for (const name of ['alta', 'baja', 'lejos', 'ultra']) {
  const raw = zlib.gunzipSync(fs.readFileSync(path.join(data, `${name}.geo.gz`))), head = raw.readUInt32LE(0), meshes = JSON.parse(raw.subarray(4, 4 + head));
  let at = 4 + head, inside = 0;
  for (const m of meshes) {
    if (!ZONES.has(m.zona)) problems.push(`${name}: unexpected zone ${m.zona}`);
    const [x, y, z] = positions(raw, at, m); let k = 0;
    for (let i = 0; i < m.n; i++) if (inRoom(x[i], y[i], z[i])) k++;
    if (k && !['pared', 'piso', 'techo'].includes(m.zona)) problems.push(`${name}: ${k} vertices of ${m.zona} inside the closed room`);
    inside += k; at += m.b.reduce((s, [size, parts], j) => s + (j === m.b.length - 1 ? m.i : m.n) * parts * size, 0);
  }
  if (at !== raw.length) problems.push(`${name}: unexpected data length`);
  console.log(`${name}: ${meshes.length} meshes, ${inside} shell vertices inside the closed room`);
}

for (const name of ['paso', 'paseo']) {
  const map = JSON.parse(fs.readFileSync(path.join(data, `${name}.json`), 'utf8')), bits = Buffer.from(map.bits, 'base64'); let open = 0;
  for (let k = 0; k < map.nx * map.nz; k++) if ((bits[k >> 3] >> (7 - (k & 7))) & 1) {
    const x = map.x0 + (k % map.nx + .5) * map.g, z = map.z0 + (Math.floor(k / map.nx) + .5) * map.g;
    if (x > -7.4 && x < -3.2 && z > -5.35 && z < -1.2) open++;
  }
  if (open) problems.push(`${name}: ${open} walkable cells inside the closed room`);
  console.log(`${name}: ${open} walkable cells inside the closed room`);
}

let files = 0, bytes = 0;
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name); if (e.name === '.git' || e.name === 'local-pack') continue; if (e.isDirectory()) { walk(f); continue; }
    const size = fs.statSync(f).size; files++; bytes += size; if (size > 20e6) problems.push(`${e.name}: over 20 MB`);
    if (!/\.(js|html)$/.test(e.name) || dir.includes('vendor')) continue;
    const text = fs.readFileSync(f, 'utf8');
    if (/(?:fetch|import|src|Worker)\s*(?:\(|=)\s*["'`]https?:/.test(text)) problems.push(`${e.name}: absolute request`);
    for (const [, ref] of text.matchAll(/(?:from\s*|import\s*\(?\s*)["'](\.[^"'`?]+)/g)) if (!fs.existsSync(path.join(dir, ref))) problems.push(`${e.name}: missing ${ref}`);
  }
})(root);
// 6. the local pack of a personal edition is never part of the repository
const tracked = spawnSync('git', ['-C', root, 'ls-files', 'local-pack'], { encoding: 'utf8' });
if (tracked.stdout?.trim()) problems.push('local-pack is tracked by Git');
console.log(`${files} files, ${(bytes / 1e6).toFixed(1)} MB`);
console.log(problems.length ? `FAILED\n${problems.join('\n')}` : 'All checks passed'); process.exitCode = problems.length ? 1 : 0;
