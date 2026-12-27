// Build a personal edition: this repository plus a local pack that never goes to Git.
//   node tools/local-edition.mjs pack  <personal folder> [pack folder]   save what differs from this repository
//   node tools/local-edition.mjs build <output folder>   [pack folder]   put both together again
// The pack keeps the commit it was made from. Later builds do a three-way merge, so a change in the
// repository reaches the personal edition. A conflict stops the build and nothing is written.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), [mode, target, packArg] = process.argv.slice(2);
const pack = path.resolve(packArg ?? path.join(root, 'local-pack')), filesDir = path.join(pack, 'files'), manifest = path.join(pack, 'pack.json');
const TEXT = /\.(js|mjs|json|html|css|svg|md|txt)$/;
const stop = (message) => { console.error(message); process.exit(1); };
const git = (...args) => execFileSync('git', ['-C', root, ...args], { maxBuffer: 1 << 28 });
/** Every file of a commit with its blob id, so equal files are found without reading them from Git. */
const list = (commit) => new Map(git('ls-tree', '-r', '-z', commit).toString('utf8').split('\0').filter(Boolean).map((line) => { const [info, file] = line.split('\t'); return [file, info.split(' ')[2]]; }));
const blobId = (data) => crypto.createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex');
const show = (commit, file) => git('cat-file', 'blob', `${commit}:${file}`);
const walk = (dir, at = '') => fs.readdirSync(path.join(dir, at), { withFileTypes: true }).flatMap((e) => {
  const file = at ? `${at}/${e.name}` : e.name;
  return e.isDirectory() ? (e.name === '.git' ? [] : walk(dir, file)) : e.name === 'desktop.ini' ? [] : [file];
});
const write = (file, data) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, data); };
const crlf = (data) => data.includes('\r\n');
const eol = (data, windows) => Buffer.from(data.toString('utf8').replace(/\r\n/g, '\n').replace(/\n/g, windows ? '\r\n' : '\n'));

/** Three-way merge of one text file. Returns null when both sides changed the same lines. */
function merge(mine, base, theirs) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'local-edition-')), windows = crlf(mine);
  try {
    const names = [['mine', mine], ['base', eol(base, windows)], ['theirs', eol(theirs, windows)]].map(([name, data]) => { const f = path.join(dir, name); fs.writeFileSync(f, data); return f; });
    const run = spawnSync('git', ['merge-file', '-p', ...names], { maxBuffer: 1 << 28 });
    return run.status === 0 ? run.stdout : null;
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

function makePack() {
  if (fs.existsSync(pack)) stop(`${pack} already exists. Move it first, so an older pack is never overwritten.`);
  const base = git('rev-parse', 'HEAD').toString().trim(), here = list(base), own = walk(target), mine = new Set(own);
  let kept = 0, bytes = 0;
  for (const file of own) {
    const data = fs.readFileSync(path.join(target, file));
    if (here.get(file) === blobId(data)) continue;
    write(path.join(filesDir, file), data); kept++; bytes += data.length;
  }
  const without = [...here.keys()].filter((file) => !mine.has(file));
  write(manifest, `${JSON.stringify({ base, without }, null, 1)}\n`);
  console.log(`Pack: ${kept} files, ${(bytes / 1e6).toFixed(1)} MB. ${own.length - kept} files come from the repository.`);
}

function build() {
  if (!fs.existsSync(manifest)) stop(`No local pack in ${pack}. The repository works without one.`);
  if (fs.existsSync(target) && fs.readdirSync(target).length) stop(`${target} is not empty. Choose a new folder.`);
  const { base, without } = JSON.parse(fs.readFileSync(manifest, 'utf8')), head = git('rev-parse', 'HEAD').toString().trim();
  const before = list(base), now = list(head), skip = new Set(without), own = new Set(walk(filesDir)), out = new Map(), conflicts = [];
  // A file that is new in the repository is included. Files the personal edition left out stay out.
  for (const file of now.keys()) if (!own.has(file) && !skip.has(file)) out.set(file, show(head, file));
  let merged = 0;
  for (const file of own) {
    const mine = fs.readFileSync(path.join(filesDir, file)), a = before.get(file), b = now.get(file);
    if (!b || a === b) { out.set(file, mine); continue; }
    const result = a && TEXT.test(file) ? merge(mine, show(base, file), show(head, file)) : null;
    if (result) { out.set(file, result); merged++; } else conflicts.push(file);
  }
  if (conflicts.length) stop(`Nothing was written. These files changed on both sides:\n  ${conflicts.join('\n  ')}`);
  for (const [file, data] of out) write(path.join(target, file), data);
  console.log(`Built ${out.size} files: ${own.size} from the local pack, ${merged} of them merged with newer repository changes.`);
}

if (!target || !['pack', 'build'].includes(mode)) stop('Usage: node tools/local-edition.mjs <pack|build> <folder> [pack folder]');
mode === 'pack' ? makePack() : build();
