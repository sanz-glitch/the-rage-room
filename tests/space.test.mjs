import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';

for (const [name, s] of Object.entries(L.SCENES)) {
  test(`${name}: a spot in the photo and a spot in the 3D room are the same place`, () => {
    for (const [x, y, z] of [[100, 300, 0], [700, 900, 0.4], [s.w, s.h, 0.6]]) {
      const [px, py] = L.toPhoto(s, ...L.toWorld(s, x, y, z), z);
      assert.ok(Math.abs(px - x) < 1e-6 && Math.abs(py - y) < 1e-6);
    }
  });
  test(`${name}: the 3D floor meets the wall where the photo says it does`, () => {
    const [, py] = L.toPhoto(s, 0, 0, 0);
    assert.ok(Math.abs(py - s.skirting) < 14, `floor line at ${py}`);
  });
  test(`${name}: furniture has a sensible size and nothing sinks into the floor`, () => {
    for (const p of L.furniture(s)) {
      assert.ok(p.x1 > p.x0 && p.y1 > p.y0 && p.z1 > p.z0, p.id);
      assert.ok(p.y0 > -0.06, `${p.id} bottom ${p.y0}`);
    }
    const bench = L.furniture(s).find((p) => p.id === 'bench'), shelf = L.furniture(s).find((p) => p.id === 'top');
    assert.ok(bench.y1 > 0.6 && bench.y1 < 0.95, `bench height ${bench.y1}`);
    assert.ok(shelf.y1 > bench.y1 + 0.4);
  });
}
const cell = [[10, 10], [60, 14], [70, 55], [20, 60]];
test('cutting a piece on a grid keeps its area and marks only the broken edges', () => {
  const bits = L.gridCut(cell, 100, 80, 10, 8);
  const area = bits.reduce((t, b) => t + Math.abs(L.polyArea(b.map((p) => [p[0], p[1]]))), 0);
  assert.ok(Math.abs(area - Math.abs(L.polyArea(cell))) < 1e-6);
  let edge = 0;
  for (const b of bits) b.forEach((p, i) => { const q = b[(i + 1) % b.length]; if (p[2]) edge += Math.hypot(q[0] - p[0], q[1] - p[1]); });
  const around = cell.reduce((t, p, i) => { const q = cell[(i + 1) % 4]; return t + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0);
  assert.ok(Math.abs(edge - around) < 1e-6, `${edge} vs ${around}`);
});
test('things standing on a shelf are held up by it, and fall past its ends', () => {
  const s = L.SCENES.wide, shelf = L.furniture(s).find((p) => p.id === 'top');
  assert.equal(L.groundAt(s, 0, 0.1, shelf.y1 + 0.5), shelf.y1);
  assert.ok(L.groundAt(s, 0, 0.1, shelf.y1 - 0.1) < shelf.y1);
  assert.equal(L.groundAt(s, 0, 0.9, 1), 0);
  assert.equal(L.groundAt(s, 2.1, 0.1, 2), 0);
});
test('the crosshair sits above a finger but exactly on a mouse', () => {
  assert.deepEqual(L.aimAt(100, 300, 'mouse', 1), [100, 300]);
  assert.deepEqual(L.aimAt(100, 300, 'touch', 0), [100, 300]);
  assert.deepEqual(L.aimAt(100, 300, 'touch', 1), [100, 300 - L.FINGER]);
  assert.ok(L.aimAt(100, 20, 'touch', 1)[1] >= 8, 'never off the top of the screen');
});
