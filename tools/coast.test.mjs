import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {test} from 'node:test';
import * as T from '../vendor/three.module.js';
import {coastalDetails} from '../casa/costa.js';

function profile(tier) {
  const scene = new T.Scene();
  const trim = coastalDetails(T, scene, {uLamp:{value:1}}, tier, new Set(['roof-solid','roof-fabric','room-solid']));
  const result = new Map();
  scene.traverse(mesh => {
    if (!mesh.isMesh) return;
    const g = mesh.geometry, n = g.attributes.position.count;
    for (const a of Object.values(g.attributes)) {
      assert.equal(a.count, n);
      assert.ok(a.array.every(Number.isFinite));
    }
    assert.ok(g.index.array.every(i => i < n));
    result.set(mesh.name, g.index.count / 3);
  });
  trim.cut(3);
  assert.equal(scene.children[0].visible, false);
  trim.cut(99);
  assert.equal(scene.children[0].visible, true);
  return result;
}

test('folded flowers and copperwork reuse the coastal batches at every tier', () => {
  const medium = profile('media'), high = profile('alta'), ultra = profile('ultra');
  assert.deepEqual([...medium.keys()], [...high.keys()]);
  assert.deepEqual([...medium.keys()], [...ultra.keys()]);
  assert.ok(ultra.get('garden-fabric') > high.get('garden-fabric'));
  assert.ok(high.get('garden-fabric') > medium.get('garden-fabric'));
  assert.ok(high.get('garden-solid') > medium.get('garden-solid'));
});

test('all five local colour and normal maps ship with the house', () => {
  const files = ['teak_veneer_diff_4k','teak_veneer_nor_gl_2k','white_plaster_rough_01_nor_gl_2k',
    'white_sandstone_blocks_02_diff_2k','white_sandstone_blocks_02_nor_gl_2k'];
  for (const name of files) {
    assert.ok(existsSync(new URL('../casa/datos/mineral/' + name + '.jpg', import.meta.url)), name);
  }
});
