import test from 'node:test';
import assert from 'node:assert/strict';
import { make, NAMES, RATE } from '../js/synth.js';
import { OBJECTS, POPUPS } from '../js/content.js';

const all = { ...OBJECTS, ...POPUPS };
test('every thing breaks with its own sound', () => {
  const who = {}; for (const [id, o] of Object.entries(all)) { assert.ok(NAMES.includes(o.sound), `${id}: ${o.sound}`); if (o.tap) assert.ok(NAMES.includes(o.tap), `${id}: ${o.tap}`); if (id !== 'paper') { assert.ok(!who[o.sound], `${id} sounds like ${who[o.sound]}`); who[o.sound] = id; } }
});
test('no sound is silent, broken or too long', () => {
  for (const n of NAMES) { const a = make(n); let top = 0; for (const x of a) { assert.ok(Number.isFinite(x), n); top = Math.max(top, Math.abs(x)); } assert.ok(top > 0.05, `${n} is silent`); assert.ok(a.length / RATE < 3.5, `${n} is ${a.length / RATE}s`); }
});
