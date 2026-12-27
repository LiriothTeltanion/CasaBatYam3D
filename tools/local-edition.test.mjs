// node --test tools/local-edition.test.mjs   · uses throwaway repositories, never a real pack
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const TOOL = fileURLToPath(new URL('./local-edition.mjs', import.meta.url)), temp = fs.mkdtempSync(path.join(os.tmpdir(), 'local-edition-test-'));
after(() => fs.rmSync(temp, { recursive: true, force: true }));
const lines = (...values) => `${values.join('\n')}\n`;
const put = (dir, files) => { for (const [name, text] of Object.entries(files)) { const f = path.join(dir, name); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); } };
const read = (dir, name) => fs.readFileSync(path.join(dir, name), 'utf8');

/** A public repository, a personal copy with one more room, and the pack made from both. */
function setup(name, { windows = false } = {}) {
  const repo = path.join(temp, name), home = path.join(temp, `${name}-home`), git = (...args) => execFileSync('git', ['-C', repo, '-c', 'user.name=Test', '-c', 'user.email=test@example.test', '-c', 'core.autocrlf=false', ...args]);
  const commit = (files) => { put(repo, files); git('add', '-A'); git('commit', '-qm', 'change'); };
  const run = (...args) => spawnSync('node', [path.join(repo, 'tools/local-edition.mjs'), ...args], { encoding: 'utf8' });
  fs.mkdirSync(repo); git('init', '-q');
  commit({ 'tools/local-edition.mjs': fs.readFileSync(TOOL, 'utf8'), 'README.md': 'public\n', 'shared.js': 'same\n', 'rooms.js': lines('garden', 'kitchen', 'closed door', 'hall', 'garage'), 'light.bin': 'public light' });
  const rooms = lines('garden', 'kitchen', 'my room', 'hall', 'garage');
  put(home, { 'shared.js': 'same\n', 'rooms.js': windows ? rooms.replaceAll('\n', '\r\n') : rooms, 'light.bin': 'home light', 'room/mine.js': 'private\n' });
  assert.equal(run('pack', home).status, 0);
  return { repo, home, commit, run, out: path.join(temp, `${name}-out`) };
}

test('the repository plus the pack gives back the same personal folder', () => {
  const { home, run, out } = setup('same', { windows: true });
  assert.equal(run('build', out).status, 0);
  for (const file of ['shared.js', 'rooms.js', 'light.bin', 'room/mine.js']) assert.equal(read(out, file), read(home, file));
  assert.ok(!fs.existsSync(path.join(out, 'README.md')));
});

test('a repository change arrives and the private room stays', () => {
  const { commit, run, out } = setup('update');
  commit({ 'rooms.js': lines('bigger garden', 'kitchen', 'closed door', 'hall', 'garage'), 'shared.js': 'better\n', 'pool.js': 'new\n' });
  assert.equal(run('build', out).status, 0);
  assert.equal(read(out, 'rooms.js'), lines('bigger garden', 'kitchen', 'my room', 'hall', 'garage'));
  assert.equal(read(out, 'shared.js'), 'better\n'); assert.equal(read(out, 'pool.js'), 'new\n'); assert.equal(read(out, 'room/mine.js'), 'private\n');
});

test('a conflict writes nothing and names the file', () => {
  const { commit, run, out } = setup('conflict');
  commit({ 'rooms.js': lines('garden', 'kitchen', 'glass door', 'hall', 'garage'), 'light.bin': 'new public light' });
  const result = run('build', out);
  assert.equal(result.status, 1); assert.match(result.stderr, /rooms\.js/); assert.match(result.stderr, /light\.bin/);
  assert.ok(!fs.existsSync(out));
});

test('an older pack and a full folder are never overwritten', () => {
  const { home, run, out } = setup('safe');
  assert.equal(run('pack', home).status, 1);
  put(out, { 'keep.txt': 'mine\n' });
  assert.equal(run('build', out).status, 1); assert.equal(read(out, 'keep.txt'), 'mine\n');
});
