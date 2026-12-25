import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as L from '../js/logic.js';
import { OBJECTS, BUCKETS, OWN_REPLIES, WEAPONS, JOKES, POPUPS, POPUP_GAP, REMARKS, DEMO, LEVELS, GUESTS, BASICS } from '../js/content.js';

test('phones get the tall room and laptops the wide one', () => {
  assert.equal(L.layoutFor(390, 756), 'tall');
  assert.equal(L.layoutFor(1352, 900), 'wide');
  assert.equal(L.layoutFor(772, 390), 'wide');
});

test('the shelf, table and floor stay on screen at every size', () => {
  for (const [w, h] of [[390, 756], [360, 552], [320, 480], [768, 936], [1352, 900], [1278, 768], [772, 390], [2400, 1000]]) {
    const v = L.viewFor(w, h);
    const s = L.SCENES[v.layout];
    assert.ok(v.top <= s.safe[0] + 1, `${w}x${h} top ${v.top}`);
    assert.ok(v.bottom >= s.safe[1] - 1, `${w}x${h} bottom ${v.bottom}`);
    assert.ok(v.scale > 0);
  }
});

test('whatever turns up fits its place, stays on screen and never overlaps', () => {
  for (const [w, h] of [[390, 756], [360, 652], [320, 472], [768, 936], [1352, 900], [772, 390]]) {
    const v = L.viewFor(w, h), slots = L.SLOTS[v.layout];
    for (const id of Object.keys(OBJECTS)) {
      const spots = slots.map((s, i) => [s, i]).filter(([s]) => !OBJECTS[id].on || OBJECTS[id].on.includes(s[0])).map(([, i]) => L.slotSpot(v, i, id));
      assert.ok(spots.length, `${id} has nowhere to go`);
      for (const p of spots) {
        assert.ok(p.x - p.w / 2 >= v.left - 1 && p.x + p.w / 2 <= v.right + 1, `${id} at ${w}x${h}`);
        assert.ok(p.h > 70, `${id} is too small at ${w}x${h}: ${p.h}`);
        for (const q of spots) if (q !== p && q.surface === p.surface) assert.ok(Math.abs(p.x - q.x) >= (p.w + q.w) / 2 - 1, `${id} overlaps itself at ${w}x${h}`);
      }
    }
  }
});
test('the room is about your reason', () => {
  assert.ok(L.poolFor('The wifi. Again.').includes('router'));
  assert.ok(L.poolFor('my wifi died in the middle of a call').includes('router'));
  assert.ok(L.poolFor('my boss, always my boss').includes('printer'));
  assert.ok(L.poolFor('hsdfjh').length >= 8, 'anything else gets a bit of everything');
  const rand = L.rng(4), pool = L.poolFor('The printer knows what it did');
  let mine = 0; for (let i = 0; i < 400; i++) if (pool.includes(L.nextThing(pool, 'bench', ['mug'], rand))) mine++;
  assert.ok(mine > 300, `${mine} of 400`);
});
test('there is always something new to break', () => {
  const rand = L.rng(9);
  for (const b of BUCKETS) for (const [text, , pool] of b.reasons) {
    for (const id of pool) assert.ok(OBJECTS[id], `${text}: ${id}`);
    const here = []; for (let i = 0; i < 60; i++) { const surface = ['top', 'mid', 'bench'][i % 3], id = L.nextThing(pool, surface, here, rand); assert.ok(id && (!OBJECTS[id].on || OBJECTS[id].on.includes(surface)), `${text} on ${surface}: ${id}`); here.push(id); if (here.length > 5) here.shift(); }
  }
});
test('it never tells the same joke twice in a row', () => {
  const said = JOKES.map((f) => f(9, 'phones')); assert.equal(new Set(said).size, JOKES.length);
});
test('the machine gun is quick but not unfair, and leaves the teacher alone', () => {
  const g = WEAPONS.gun; assert.ok(OBJECTS.glass.hp <= g.power); assert.ok(OBJECTS.printer.hp / g.power * g.gap < 1.2 && OBJECTS.printer.hp / g.power > 6);
  assert.ok(OBJECTS.portrait.bulletproof);
});

test('holding winds up a bigger hit, up to a limit', () => {
  assert.equal(L.chargeFrom(0), 0);
  assert.equal(L.chargeFrom(140), 0);
  assert.ok(L.chargeFrom(500) > 0.1 && L.chargeFrom(900) < 0.8, 'long enough to choose');
  assert.equal(L.chargeFrom(5000), 1);
  assert.ok(L.hitPower('hand', 1) > 2 * L.hitPower('hand', 0));
  assert.ok(L.hitPower('hammer', 0) > L.hitPower('chappal', 0));
});

test('heavy things follow your finger slowly and light things keep up', () => {
  const paper = OBJECTS.paper.mass, mug = OBJECTS.mug.mass, printer = OBJECTS.printer.mass;
  assert.ok(L.followTime(paper) < L.followTime(mug) && L.followTime(mug) < L.followTime(printer));
  assert.ok(L.topSpeed(paper) > L.topSpeed(mug) && L.topSpeed(mug) > L.topSpeed(printer));
  assert.ok(L.sag(printer) > 6 * L.sag(mug));
});

test('anything breakable that you throw at the wall breaks, even with a weak throw', () => {
  for (const [id, o] of Object.entries(OBJECTS)) {
    if (o.hp === Infinity || o.soft || id === 'printer') continue;
    for (const c of [0, 0.3, 1]) assert.ok(L.throwHit(o, L.throwSpeed(c, o.mass)) >= o.hp, `${id} survived a throw at ${c * 100}%`);
  }
});
test('letting go always throws it far, and everything breaks when it lands', () => {
  for (const [id, o] of Object.entries(OBJECTS)) if (o.hp !== Infinity && !o.soft) for (const c of [0, 0.4, 1]) { const f = L.throwIt(c, o.mass); assert.ok(f.seconds >= 0.2 && f.seconds <= 0.6, `${id}: ${f.seconds}s`); assert.ok(f.power >= 0.45, 'even a gentle let go is a real throw'); }
  assert.ok(L.throwIt(1, 1).seconds < L.throwIt(0, 1).seconds, 'more rage, faster'); assert.ok(L.throwIt(0.5, OBJECTS.printer.mass).seconds > L.throwIt(0.5, OBJECTS.mug.mass).seconds * 1.15, 'a printer flies slower than a mug');
  for (const s of Object.values(L.SCENES)) assert.ok(s.hold > Math.max(...s.parts.map((q) => q[5])) + 0.4, 'you hold it well in front of the furniture');
});
test('holding longer means throwing harder, and the dial says how angry you are', () => {
  assert.ok(L.throwSpeed(1, 1) > 2.5 * L.throwSpeed(0, 1));
  assert.deepEqual([0.1, 0.4, 0.7, 0.95].map(L.rageLevel), ['Annoyed', 'Cross', 'Furious', 'Unhinged']);
});
test('every bucket has reasons, and every reason gets a reply', () => {
  assert.deepEqual(BUCKETS.map((b) => b.name), ['Work', 'Family', 'Tech', 'College', 'Life']);
  for (const b of BUCKETS) { assert.equal(b.reasons.length, 5, b.name); for (const [t, reply, pool] of b.reasons) assert.ok(t.length < 48 && reply.length > 5 && pool.length >= 4, t); }
  assert.ok(OWN_REPLIES.length >= 4);
});
test('your own reason is tidied up but stays yours', () => {
  assert.equal(L.tidyReason('  my   landlord\n again '), 'my landlord again');
  assert.equal(L.tidyReason('   '), '');
  assert.equal(L.tidyReason('x'.repeat(200)).length, L.REASON_MAX);
});

test('glass breaks on the first hit and the printer puts up a fight', () => {
  for (const id of ['plate', 'vase', 'glass']) assert.ok(L.hitPower('hand', 0) >= OBJECTS[id].hp, id);
  assert.ok(OBJECTS.printer.hp / L.hitPower('hammer', 1) > 1);
  assert.ok(OBJECTS.printer.hp / L.hitPower('hand', 0) <= 8);
});

test('a dropped plate breaks, a dropped shirt does not', () => {
  const v = Math.sqrt(2 * L.GRAVITY * 240);
  assert.ok(L.landDamage(OBJECTS.plate, v) >= OBJECTS.plate.hp);
  assert.equal(L.landDamage(OBJECTS.tshirt, v), 0);
  assert.equal(L.landDamage(OBJECTS.plate, 120), 0);
  assert.ok(L.landDamage(OBJECTS.printer, v) > L.landDamage(OBJECTS.router, v));
});

test('quick smashes build a combo, and three in a row count double', () => {
  let c = L.newCombo();
  c = L.addCombo(c, 1000); assert.equal(c.count, 1);
  c = L.addCombo(c, 3400); assert.equal(c.count, 2); assert.equal(L.comboTimes(c.count), 1);
  c = L.addCombo(c, 5800); assert.equal(c.count, 3); assert.equal(L.comboTimes(c.count), 2);
  c = L.addCombo(c, 8600); assert.equal(c.count, 1);
  assert.equal(c.best, 3);
});

test('the anger drains as you hold, and the end says how loud you were', () => {
  assert.deepEqual([0, L.HOLD_FULL / 2, L.HOLD_FULL, 60000].map(L.angerLeft), [100, 50, 0, 0]);
  assert.ok(L.HOLD_FULL >= 5000 && L.HOLD_FULL <= 8000);
  const said = [60, 120, 150, 194, 260].map(L.heard); assert.equal(new Set(said).size, 5); for (const s of said) assert.ok(!s.endsWith('.'));
});

test('holding the button gets louder and faster, and never lets go for you', () => {
  assert.equal(L.holdLevel(0), 0); assert.equal(L.holdLevel(9999), 1);
  assert.ok(L.holdLevel(2000) > 0.3 && L.holdLevel(2000) < 0.6);
  assert.ok(L.boomGap(1) < L.boomGap(0.5) && L.boomGap(0.5) < L.boomGap(0) && L.boomGap(1) > 0.08);
  assert.equal(L.decibels(0), 42); assert.equal(L.decibels(L.HOLD_FULL), 120);
  for (let s = 0; s < 60; s++) assert.ok(L.decibels(s * 1000 + 1000) > L.decibels(s * 1000), 'still rising after ' + s + ' seconds');
  const said = [50, 80, 100, 125, 145, 170, 200, 260].map(L.loudLine); assert.equal(new Set(said).size, 8, 'it keeps finding something new to say');
});
test('the mess you made is still there at the end, whatever shape the window is', () => {
  for (const [w, h] of [[760, 800], [700, 760], [620, 700], [900, 860], [820, 900], [500, 530], [390, 844], [1280, 760], [1000, 1040]]) {
    const side = w / h >= 0.95, start = L.layoutFor(w, h), play = side ? L.layoutFor(w - 96, h, start) : L.layoutFor(w, h - 96, start);
    assert.equal(L.layoutFor(w, h, play), play, `${w} by ${h}: the room must not be rebuilt when the tools go away`);
    assert.equal(L.viewFor(w, h - 170, play).layout, play);
  }
  assert.equal(L.layoutFor(844, 390, 'tall'), 'wide', 'turning the phone still changes the room');
});
test('the mess is counted in plain words', () => { assert.equal(L.pieces(1), '1 piece'); assert.equal(L.pieces(68), '68 pieces'); });

const area = (p) => Math.abs(L.polyArea(p));
test('broken pieces fill the whole object with no gaps', () => {
  const rng = L.rng(7);
  for (const n of [5, 12, 26]) {
    const cells = L.fracture(200, 150, 60, 40, n, rng);
    assert.ok(cells.length >= n * 0.7 && cells.length <= n);
    const sum = cells.reduce((t, c) => t + area(c), 0);
    assert.ok(Math.abs(sum - 200 * 150) < 1, `area ${sum}`);
  }
});

test('pieces are smaller near the place you hit', () => {
  const cells = L.fracture(300, 300, 40, 40, 30, L.rng(3));
  const near = [], far = [];
  for (const c of cells) {
    const [x, y] = L.centroid(c);
    (Math.hypot(x - 40, y - 40) < 90 ? near : far).push(area(c));
  }
  const avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  assert.ok(near.length && far.length && avg(near) < avg(far));
});

test('a rip splits the picture into two sides that share one ragged edge', () => {
  const { left, right, edge } = L.ripShapes(200, 240, 90, 50, 0.2, 1, L.rng(5));
  assert.ok(edge.length > 8);
  assert.ok(Math.abs(area(left) + area(right) - 200 * 240) < 200 * 240 * 0.02);
  assert.ok(area(left) > 2000 && area(right) > 2000);
});

test('more rage makes more pieces, more points and a louder remark', () => {
  assert.equal(L.piecesFor(10, 0), 4); assert.equal(L.piecesFor(10, 1), 10); assert.ok(L.piecesFor(28, 0.5) > L.piecesFor(28, 0.2));
  assert.ok(L.piecesFor(2, 1) >= 4);
  assert.deepEqual([0.1, 0.5, 0.8, 1].map((p) => L.remark('plate', p, () => 0).level), [0, 1, 2, 3]);
  assert.equal(L.verdict(0).percent, 0); assert.equal(L.verdict(5000).percent, 100); assert.ok(L.verdict(LEVELS[5].from - 1).percent < 100);
});
test('the result can be pasted into a message', () => {
  const t = L.resultText({ rage: 'The wifi. Again.', smashed: 13, points: 121, best: 6, loud: 164, url: 'https://example.com' });
  for (const w of ['I let go of 22% of this: The wifi. Again.', 'Visibly calmer', 'Level 2 of 6', '13 things smashed for 121 points', 'Best combo 6', '164 decibels', 'example.com']) assert.ok(t.includes(w), w);
  assert.doesNotMatch(L.resultText({ rage: 'x', smashed: 1, points: 4, best: 1, loud: null }), /decibels/);
});
test('the ending always matches the score', () => {
  const at = LEVELS.map((l) => L.verdict(l.from + 5)); assert.equal(new Set(at.map((v) => v.title)).size, 6);
  for (let i = 1; i < at.length; i++) assert.ok(at[i].percent > at[i - 1].percent);
  const v = L.verdict(60); assert.ok(v.next.points > 0); assert.equal(L.verdict(60 + v.next.points).title, v.next.title, 'the target is real'); assert.equal(L.verdict(4000).next, undefined); assert.equal(v.level, 1);
});
test('an idea turns into a ready-written email', () => {
  const m = L.ideaMail('a@b.c', 'My manager’s chair & desk', 'Work');
  assert.ok(m.startsWith('mailto:a@b.c?subject=Rage%20Room%20idea')); assert.ok(!/[ &]desk/.test(m.split('body=')[1])); assert.ok(decodeURIComponent(m).includes('chair & desk'));
});

test('the check-in says plainly what it is counting', () => {
  const a = L.checkIn(0, 12, { phone: 7, plate: 3, glass: 2 }); assert.equal(a.head, 'You’ve broken 12 things. Still angry?'); assert.ok(a.joke.includes('phones'));
  const b = L.checkIn(1, 27, { mug: 11, clock: 16 }); assert.ok(b.head.includes('27')); assert.ok(b.joke.includes('16') && b.joke.includes('alarm clocks'));
  for (let r = 0; r < 9; r++) { const c = L.checkIn(r, 12 + r * 15, { report: 5 }); assert.ok(c.head.endsWith('Still angry?') && c.joke.includes('report cards'), 'the answer buttons are yes and no'); }
  assert.ok(!/undefined|0 of/.test(L.checkIn(0, 12, { phone: 1, plate: 1 }).joke), 'no favourite, no joke about one');
});
test('every comment is about the thing that broke', () => {
  for (const id of Object.keys(OBJECTS)) if (id !== 'paper') { assert.equal(REMARKS[id].length, 3, id); for (const t of REMARKS[id]) assert.ok(t.length >= 2, id); }
  const all = Object.values(REMARKS).flat(2); assert.equal(new Set(all).size, all.length, 'no line is used for two things');
  const r = L.rng(4); let last = ''; for (let i = 0; i < 40; i++) { const t = L.remark('mug', 0.7, r, last).text; assert.ok(REMARKS.mug.flat().includes(t) && t !== last); last = t; }
});
test('the broom cannot jump over anything, however slow the phone is', () => {
  for (const fps of [5, 24, 60]) { const seen = new Set(); let was = null; for (let t = 0; t <= L.SWEEP_PASS + 1 / fps; t += 1 / fps) { const s = L.sweepAt(Math.min(t, L.SWEEP_PASS - 1e-6)), x = -2 + 4 * s.k; for (let i = 0; i <= 40; i++) { const at = -2 + i * 0.1; if (L.caught(at, was ?? x - 0.1, x)) seen.add(i); } was = x; } assert.equal(seen.size, 41, fps + ' frames a second'); }
  assert.deepEqual([0, 1.5, 2.5].map((n) => L.sweepAt(L.SWEEP_PASS * n).pass), [0, 1, 2]); assert.deepEqual([0.2, 1.2].map((n) => L.sweepAt(L.SWEEP_PASS * n).dir), [1, -1], 'there and back');
});
test('the room asks if you want to go on far less often', () => {
  assert.equal(L.checkDue(39, 0, 300), false); assert.equal(L.checkDue(40, 0, 300), true);
  assert.equal(L.checkDue(60, 0, 30), false, 'never in the first minute, even with the gun'); assert.equal(L.checkDue(60, 0, 61), true);
  assert.equal(L.checkDue(95, 60, 300), false); assert.equal(L.checkDue(100, 60, 300), true, 'counted from the last time it asked');
  let asked = 0, at = 0, times = 0; for (let n = 1; n <= 100; n++) if (L.checkDue(n, asked, n * 3 - at)) { asked = n; at = n * 3; times++; } assert.equal(times, 2, 'twice in a hundred things, not six times');
});
test('the T-shirt belongs to level 3, so it never comes out of nowhere', () => {
  assert.equal(L.shirtDue(2, false), false); assert.equal(L.shirtDue(3, false), true); assert.equal(L.shirtDue(4, false), true, 'a bomb can skip a level'); assert.equal(L.shirtDue(5, true), false, 'once a round');
});
test('no T-shirt turns up unless your reason is about clothes', () => {
  const r = L.rng(11), see = (text) => { const pool = L.poolFor(text); let n = 0; for (let i = 0; i < 400; i++) if (L.nextThing(pool, ['top', 'mid', 'bench'][i % 3], [], r) === 'tshirt') n++; return n; };
  for (const b of BUCKETS) for (const [text] of b.reasons) assert.equal(see(text), 0, text); assert.equal(see('something nobody planned for'), 0); assert.ok(see('the laundry came back pink') > 20);
});
test('some reasons bring a guest instead of the T-shirt', () => {
  assert.equal(L.guestFor('“So when are you getting married?”').id, 'auntie'); assert.equal(L.guestFor('my aunty and her rishta talk').id, 'auntie'); assert.equal(L.guestFor('SHAADI SEASON').id, 'auntie');
  for (const r of ['final_final_v7', 'The wifi. Again.', 'Someone ate my leftovers', 'I want to go home']) assert.equal(L.guestFor(r), null, r);
  for (const g of GUESTS) { assert.ok(g.ask.length >= 6 && g.hurt.length >= 4 && g.bye && g.say.length === 3 && g.news); assert.equal(new Set([...g.ask, ...g.hurt]).size, g.ask.length + g.hurt.length); }
});
test('she rocks when you hit her and always comes back up', () => {
  const t = L.newToy(26); L.punch(t, 6, 0.4); let far = 0, low = 0; for (let i = 0; i < 60; i++) { L.rock(t, 1 / 60); far = Math.max(far, Math.abs(t.az)); low = Math.min(low, t.ax); }
  assert.ok(far > 0.12, 'she leans away from the hit'); assert.ok(low < -0.08, 'and backwards'); for (let i = 0; i < 360; i++) L.rock(t, 1 / 60); assert.ok(Math.abs(t.az) < 0.02 && Math.abs(t.ax) < 0.02, 'then stands up again');
  for (let k = 0; k < 40; k++) { L.punch(t, 6, k % 2 ? 1 : -1); for (let i = 0; i < 4; i++) { L.rock(t, 1 / 20); assert.ok(Math.abs(t.az) <= 0.72 && t.ax >= -0.32 && t.ax <= 0.3, 'never falls over or into the bench'); } }
});
test('it takes a few good hits, and she looks worse halfway', () => {
  const t = L.newToy(26); let n = 0, half = 0; while (t.air > 0 && n < 99) { L.punch(t, L.hitPower('chappal', 0.5), 0); n++; if (t.air <= 13 && !half) half = n; } assert.ok(n >= 6 && n <= 20, n + ' medium hits'); assert.ok(half > 1 && half < n);
  const u = L.newToy(26); let taps = 0; while (u.air > 0 && taps < 99) { L.punch(u, L.hitPower('hand', 0), 0); taps++; } assert.ok(taps <= 34, taps + ' light taps still get there');
});
test('levels: the rage meter fills, empties and starts again', () => {
  assert.equal(LEVELS.length, 6); assert.deepEqual(LEVELS.map((l) => l.from), [...LEVELS].map((l) => l.from).sort((a, b) => a - b));
  const a = L.levelAt(0); assert.equal(a.n, 1); assert.equal(a.fill, 0); assert.equal(a.left, LEVELS[1].from);
  for (let i = 1; i < LEVELS.length; i++) { const f = LEVELS[i].from, before = L.levelAt(f - 1), on = L.levelAt(f); assert.equal(before.n, i); assert.ok(before.fill > 0.95 && before.left === 1); assert.equal(on.n, i + 1); assert.equal(on.name, LEVELS[i].name); assert.ok(LEVELS[i].news, 'every new level changes something'); }
  const top = L.levelAt(99999); assert.equal(top.n, 6); assert.equal(top.fill, 1); assert.equal(top.left, 0);
  assert.equal(L.surprises(1), 0); assert.equal(L.surprises(2), 1); assert.equal(L.surprises(5), 2);
  assert.ok(L.backIn(1, 4) < L.backIn(1, 3)); assert.equal(L.levelTimes(5), 1); assert.equal(L.levelTimes(6), 2);
});
test('you sweep, and only what is in front of the broom goes with it', () => {
  assert.ok(L.caught(0.5, 0.2, 0.6)); assert.ok(L.caught(0.7, 0.2, 0.6), 'just ahead of it'); assert.ok(!L.caught(0.1, 0.2, 0.6), 'behind it stays'); assert.ok(!L.caught(1.2, 0.2, 0.6));
  assert.ok(L.caught(0.3, 0.6, 0.2)); assert.ok(!L.caught(0.75, 0.6, 0.2), 'and the same going back');
});
test('an empty gun reloads itself in one to two seconds and carries on firing', () => {
  assert.ok(L.RELOAD >= 1 && L.RELOAD <= 2); let g = { left: L.ROUNDS, wait: 0 }, fired = 0, dry = 0, longest = 0, starts = 0;
  for (let i = 0; i < 60 * 20; i++) { g = L.shoot(g, 1 / 60, WEAPONS.gun.gap); fired += g.shots; if (g.started) starts++; if (g.reload > 0) dry += 1 / 60; else { longest = Math.max(longest, dry); dry = 0; } }
  assert.ok(fired > 100, `${fired} bullets in 20 seconds of holding`); assert.ok(starts >= 2 && starts <= 4); assert.ok(longest >= 1 && longest <= 2, `${longest}s`);
});
test('the demo shows every way to break things', () => {
  assert.deepEqual(DEMO.map((d) => d.how), ['tap', 'throw', 'tear', 'hold', 'gun']); for (const d of DEMO) { assert.ok(OBJECTS[d.id], d.id); assert.ok(d.say.length < 60); }
});
test('even a bomb only nudges the loose pieces', () => {
  assert.ok(L.nudge(99, 0) <= 3); assert.ok(L.nudge(1, 0.5) < L.nudge(1, 0.1)); assert.equal(L.nudge(2, 1.4), 0);
});
test('surprises keep coming, and never the same one twice in a row', () => {
  const r = L.rng(2), ids = Object.keys(POPUPS); assert.deepEqual(ids, ['bomb', 'gullak', 'balloon']); let last = null;
  for (let i = 0; i < 60; i++) { const n = L.nextPopup(ids, last, r); assert.ok(ids.includes(n) && n !== last); last = n; const w = L.popupWait(POPUP_GAP, r); assert.ok(w >= POPUP_GAP[0] && w <= POPUP_GAP[1]); }
  for (const p of Object.values(POPUPS)) assert.ok(p.hp <= WEAPONS.gun.power && p.say.length === 3, 'one hit is enough');
});
test('the machine gun fires 50 bullets, then stops to reload', () => {
  let g = { left: L.ROUNDS, wait: 0 }, fired = 0, t = 0;
  while (!g.reload && t < 20) { g = L.shoot(g, 1 / 60, WEAPONS.gun.gap); fired += g.shots; t += 1 / 60; }
  assert.equal(fired, 50); assert.ok(t > 3.5 && t < 5.5, `${t} seconds of fire`); assert.equal(L.shoot(g, 0.5, WEAPONS.gun.gap).shots, 0);
  const idle = L.reloading({ ...g }, 9); assert.equal(idle.left, L.ROUNDS, 'it also fills up when you let go'); assert.equal(idle.reload, 0);
  const pause = L.shoot({ left: 10, wait: 0 }, 0.001, 0.085); assert.equal(pause.shots, 1, 'one tap is one bullet');
});

test('every object has what the room needs', () => {
  for (const [id, o] of Object.entries(OBJECTS)) assert.ok(o.mass > 0 && o.h > 40 && o.ratio > 0 && o.material && o.sound && (o.shape || o.soft), id);
  assert.deepEqual(Object.keys(WEAPONS), ['hand', 'bat', 'hammer', 'chappal', 'gun'], 'the broom is not a weapon');
});

test('nothing on screen uses a long dash', async () => {
  const { readFile } = await import('node:fs/promises');
  for (const f of ['../index.html', '../js/content.js', '../js/main.js']) {
    const s = await readFile(new URL(f, import.meta.url), 'utf8');
    assert.doesNotMatch(s, /[\u2014\u2013]/, f);
  }
});

test('the three numbers on the result picture never run into each other', () => {
  for (const size of [[140, 150, 260], [90, 420, 270], [230, 560, 290], [320, 800, 300]]) {
    const { x, k } = L.columns(size.map((n) => [n, 200]), 912, 72), w = size.map((n) => Math.max(n * k, 200));
    assert.equal(x[0], 0); for (let i = 1; i < 3; i++) assert.ok(x[i] - (x[i - 1] + w[i - 1]) >= 71.9, `${size}: a gap before ${i}`); assert.ok(x[2] + w[2] <= 912.1, `${size} fits`); assert.ok(k <= 1 && k > 0.3);
  }
});

test('every reason has its own thing to break, and no two rounds look the same', () => {
  const seen = new Map(); for (const b of BUCKETS) for (const [text, , pool] of b.reasons) {
    assert.ok(new Set(pool).size >= 4, `${text}: at least four different things`); const key = [...new Set(pool)].sort().join(); assert.ok(!seen.has(key), `${text} is the same as ${seen.get(key)}`); seen.set(key, text);
    assert.equal(L.stars(text).length, 2); for (const id of L.stars(text)) assert.ok(pool.includes(id), `${text}: ${id}`);
  }
  const used = new Set(BUCKETS.flatMap((b) => b.reasons.flatMap((r) => r[2]))); for (const id of Object.keys(OBJECTS)) if (!['tshirt', 'todo'].includes(id)) assert.ok(used.has(id), `${id} is never used`);
});
test('its own thing turns up first, and strangers never do', () => {
  const rand = L.rng(7); for (const b of BUCKETS) for (const [text, , pool] of b.reasons) {
    const mine = new Set([...pool, ...b.reasons.flatMap((r) => r[2])]); let got = false; for (let round = 0; round < 6; round++) { const here = []; for (const s of ['top', 'top', 'mid', 'mid', 'bench', 'bench']) { const id = L.nextThing(pool, s, here, rand, L.extras(text)); assert.ok(mine.has(id), `${text}: ${id} doesn't belong`); here.push(id); } if (here.includes(pool[0])) got = true; }
    assert.ok(got, `${text}: ${pool[0]} never came`);
  }
});
test('every picture is there, and things still turn up if one never loads', () => {
  for (const [id, o] of Object.entries(OBJECTS)) if (o.shape === 'photo' || o.shape === 'frame') { assert.ok(existsSync(new URL(`../art/${id}.webp`, import.meta.url)), id); assert.ok(o.many, id); }
  const need = L.pictures('“Quick call?”'); assert.ok(need.includes('deskphone') && !need.includes('mug') && !need.includes('teddy')); assert.ok(L.pictures('something nobody planned for').length > 3);
  const none = (id) => BASICS.includes(id); for (const b of BUCKETS) for (const [text, , pool] of b.reasons) for (const s of ['top', 'mid', 'bench']) assert.ok(BASICS.includes(L.nextThing(pool, s, [], L.rng(1), L.extras(text), none)));
});

test('everything the demo breaks is loaded before the start screen', () => {
  const main = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8'), files = main.match(/FILES = \[([^\]]*)\]/)[1]; for (const d of DEMO) if (L.needsPicture(d.id)) assert.ok(files.includes(`'${d.id}'`), d.id);
});
