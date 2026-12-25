// The rules of the room. Nothing here touches the screen, so all of it can be tested.
import { OBJECTS, WEAPONS, BUCKETS, WORDS, MIX, BASICS, REMARKS, LOUD, HEARD, JOKES, FAIR, SHIRT, LEVELS, GUESTS } from './content.js';

export const GRAVITY = 2600;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export { clamp };

// Where everything is in each photo, in photo pixels, and the camera that took it.
// cam: middle of the lens (cx, cy), focal length in pixels, distance from the wall and eye height in metres.
// parts: [name, left, right, top, bottom, front depth, back depth]. Depths are metres out from the wall.
export const SCENES = {
  wide: {
    w: 1536, h: 1024, safe: [100, 1000], file: 'room-wide', cam: { cx: 768, cy: 440, f: 1464, D: 4.5, eye: 1.5 }, skirting: 928,
    top: { y: 459, x0: 214, x1: 1306 }, bench: { y: 703, x0: 130, x1: 1404 }, side: [38, 1494], ceiling: 28,
    lamp: { x: 768, rim: 143, top: 62, half: 117, z: 0.5 }, depth: { top: 0.15, bench: 0.4 }, hold: 1.5, front: 0.74,
    parts: [['top', 212, 1307, 452, 470, 0.26, 0], ['bench', 117, 1416, 715, 735, 0.78, 0], ['apron', 182, 1351, 735, 763, 0.72, 0.1],
      ['leg', 204, 259, 763, 1003, 0.6, 0.46], ['leg', 1274, 1328, 763, 1003, 0.6, 0.46], ['leg', 262, 305, 763, 945, 0.15, 0.04], ['leg', 1222, 1265, 763, 945, 0.15, 0.04], ['bar', 305, 1222, 870, 893, 0.15, 0.09]],
  },
  tall: {
    w: 1024, h: 1536, safe: [130, 1500], file: 'room-tall', cam: { cx: 512, cy: 660, f: 2002, D: 4.5, eye: 1.6 }, skirting: 1372,
    top: { y: 681, x0: 62, x1: 960 }, mid: { y: 860, x0: 62, x1: 960 }, bench: { y: 1100, x0: 14, x1: 1008 }, side: [-40, 1064], ceiling: 150,
    lamp: { x: 512, rim: 236, top: 140, half: 137, z: 0.5 }, depth: { top: 0.15, mid: 0.15, bench: 0.36 }, hold: 1.32, front: 0.8,
    parts: [['top', 60, 960, 668, 690, 0.26, 0], ['mid', 60, 960, 848, 869, 0.26, 0], ['bench', 8, 1012, 1118, 1140, 0.658, 0], ['apron', 52, 968, 1140, 1167, 0.6, 0.1],
      ['leg', 77, 130, 1167, 1441, 0.4, 0.28], ['leg', 892, 944, 1167, 1441, 0.4, 0.28], ['leg', 134, 165, 1167, 1390, 0.11, 0.03], ['leg', 855, 888, 1167, 1390, 0.11, 0.03], ['bar', 165, 855, 1303, 1333, 0.11, 0.05]],
  },
};
// Photo to room and back. Depth z has to be known, because a photo is flat.
export const toWorld = ({ cam: c }, px, py, z) => [((px - c.cx) * (c.D - z)) / c.f, c.eye - ((py - c.cy) * (c.D - z)) / c.f];
export const toPhoto = ({ cam: c }, x, y, z) => [c.cx + (x * c.f) / (c.D - z), c.cy + ((c.eye - y) * c.f) / (c.D - z)];
export const metres = ({ cam: c }, z) => (c.D - z) / c.f; // size of one photo pixel at depth z
export const furniture = (s) => s.parts.map(([id, l, r, t, b, z1, z0]) => { const [x0, y1] = toWorld(s, l, t, z1), [x1, y0] = toWorld(s, r, b, z1); return { id, x0, x1, y0: Math.max(y0, id === 'leg' ? 0 : -1), y1, z0, z1 }; });
// The highest thing underneath a point
export function groundAt(s, x, z, y) {
  let g = 0; for (const p of (s.solid ||= furniture(s))) if (p.id !== 'leg' && x > p.x0 && x < p.x1 && z > p.z0 - 0.02 && z < p.z1 && p.y1 <= y + 0.02 && p.y1 > g) g = p.y1; return g;
}
// The crosshair: on the mouse, or a little above a finger so you can see it. ease goes from 0 to 1.
export const FINGER = 78;
export const aimAt = (x, y, kind, ease) => [x, kind === 'mouse' ? y : Math.max(8, y - FINGER * ease)];

// Which photo fits. Once a room is up it only changes for a real turn of the screen, because changing it clears everything out.
export const layoutFor = (w, h, now) => (w / h < (now === 'tall' ? 1.08 : now === 'wide' ? 0.84 : 0.95) ? 'tall' : 'wide');

// Fill the screen, but never crop the shelf, the table or the floor.
export function viewFor(w, h, layout = layoutFor(w, h)) {
  const s = SCENES[layout];
  const scale = Math.min(Math.max(w / s.w, h / s.h), h / (s.safe[1] - s.safe[0]));
  const visH = h / scale, visW = w / scale;
  const top = visH >= s.h ? (s.h - visH) / 2 : clamp((s.safe[0] + s.safe[1] - visH) / 2, 0, s.h - visH);
  const left = (s.w - visW) / 2;
  return { layout, scale, top, left, right: left + visW, bottom: top + visH, w, h };
}

// Places for things to stand: [which surface, position from -1 to 1, widest, tallest]
export const SLOTS = {
  wide: [['top', -0.86, 330, 270], ['top', 0, 300, 262], ['top', 0.86, 330, 270], ['bench', -0.94, 400, 225], ['bench', 0.94, 400, 225], ['bench', 0, 400, 160]],
  tall: [['top', -1, 236, 262], ['top', 0, 236, 262], ['top', 1, 236, 262], ['mid', -0.72, 230, 142], ['mid', 0.72, 230, 142], ['bench', 0, 400, 215]],
};
export function slotSpot(view, i, id) {
  const s = SCENES[view.layout], [surface, f, maxW, maxH] = SLOTS[view.layout][i], shelf = s[surface], def = OBJECTS[id];
  const lo = Math.max(shelf.x0, view.left + 8), hi = Math.min(shelf.x1, view.right - 8), room = Math.min(maxW, (hi - lo) / (surface === 'top' ? 3 : view.layout === 'wide' ? 2.6 : 2) - 6);
  const k = Math.min(1, room / (def.h * def.ratio), maxH / def.h), h = def.h * k, w = h * def.ratio;
  return { slot: i, surface, x: lo + room / 2 + ((hi - lo - room) * (f + 1)) / 2, y: shelf.y, w, h };
}
// What turns up in the room for a reason
const homeOf = (text) => BUCKETS.find((b) => b.reasons.some((r) => r[0] === text));
export function poolFor(text) {
  for (const b of BUCKETS) for (const r of b.reasons) if (r[0] === text) return r[2];
  for (const [re, ids] of WORDS) if (re.test(text)) return ids;
  return MIX;
}
// Its own two things. They come first.
export const stars = (text) => poolFor(text).slice(0, 2);
// Now and then something else from the same bucket turns up. Nothing that has to hang, and nothing from another bucket.
export function extras(text) { const b = homeOf(text), ids = b ? b.reasons.flatMap((r) => r[2]) : poolFor(text) === MIX ? MIX : BASICS; return [...new Set(ids)].filter((id) => !OBJECTS[id].soft && !OBJECTS[id].wall && id !== 'paper'); }
// Which pictures a reason needs
export const needsPicture = (id) => ['photo', 'frame', 'laptop'].includes(OBJECTS[id].shape) || !!OBJECTS[id].soft && id !== 'todo';
export const pictures = (text) => [...new Set([...poolFor(text), ...extras(text)])].filter(needsPicture);
export const soundsFor = (text) => [...new Set([...poolFor(text), ...extras(text)].map((id) => OBJECTS[id].sound))];
// Choose the next thing for an empty place. has: whether its picture has loaded.
export function nextThing(pool, surface, here, rand, more = MIX, has = () => true) {
  const ok = (id) => has(id) && (!OBJECTS[id].on || OBJECTS[id].on.includes(surface)), count = (id) => here.filter((h) => h === id).length, one = (l) => l[Math.floor(rand() * l.length)];
  const star = pool.slice(0, 2).filter((id) => ok(id) && !count(id)); if (star.length && rand() < 0.62) return one(star);
  const mine = pool.filter((id) => ok(id) && count(id) < pool.filter((p) => p === id).length), extra = more.filter((id) => ok(id) && !count(id) && !pool.includes(id));
  if (mine.length && (rand() < 0.86 || !extra.length)) return one(mine); if (extra.length) return one(extra);
  const any = pool.filter((id) => ok(id) && !OBJECTS[id].soft); return one(any.length ? any : BASICS);
}
// How hard a hit pushes the loose pieces lying near it. Big damage must never mean a huge push.
export const nudge = (power, near) => Math.min(power, 3) * clamp(1 - near, 0, 1);
// When the next surprise comes, and which one. Never the same one twice in a row.
export const popupWait = ([a, b], rand) => a + (b - a) * rand();
export const nextPopup = (ids, last, rand) => { const l = ids.filter((i) => i !== last); return l[Math.floor(rand() * l.length)]; };
// The room asks if you're still angry once every 40 things, and never within a minute of the last time.
// "I'm done" is always on screen, so nobody has to wait for the question.
export const CHECK_EVERY = 40, CHECK_REST = 60;
export const checkDue = (n, askedAt, seconds) => n - askedAt >= CHECK_EVERY && seconds >= CHECK_REST;
// What it asks: a plain count, then one joke about the thing you broke most. tally: { phone: 7, plate: 3 }
export function checkIn(round, n, tally) {
  const [id, most] = Object.entries(tally).filter(([k]) => OBJECTS[k]).sort((a, b) => b[1] - a[1])[0] || [null, 0];
  return { head: `${round ? '' : 'You’ve broken '}${n} things${round ? ' broken' : ''}. Still angry?`, joke: most > 1 ? JOKES[round % JOKES.length](most, OBJECTS[id].many) : FAIR };
}
// The giant T-shirt
// Who turns up at level 3 for this reason, if anyone
export const guestFor = (reason) => GUESTS.find((g) => g.match.test(reason)) || null;
// The punching toy. air: what's left in it. ax, az: how far it leans back and sideways.
export const newToy = (air) => ({ air, full: air, ax: 0, az: 0, vx: 0, vz: 0 });
// at: where the hit lands, from -1 (its left side) to 1 (its right side)
export function punch(t, power, at) { t.air = Math.max(0, t.air - Math.max(1, power)); const p = Math.min(power, 6); t.vx -= 0.7 + p * 0.3; t.vz += (Math.abs(at) < 0.12 ? (at < 0 ? -0.12 : 0.12) : at) * (2.2 + p * 0.75); }
// A round, heavy bottom: always swings back upright
export function rock(t, dt) { t.vx += (-t.ax * 34 - t.vx * 2.1) * dt; t.vz += (-t.az * 34 - t.vz * 1.7) * dt; t.ax += t.vx * dt; t.az += t.vz * dt; if (t.ax < -0.3) { t.ax = -0.3; t.vx *= -0.3; } if (t.ax > 0.28) { t.ax = 0.28; t.vx *= -0.3; } if (Math.abs(t.az) > 0.46) { t.az = 0.46 * Math.sign(t.az); t.vz *= -0.3; } }
export const shirtDue = (level, done) => !done && level >= SHIRT.level;
// The broom when it cleans by itself: one pass for each surface, there and back
export const SWEEP_PASS = 1.3;
export function sweepAt(time) { const pass = Math.floor(time / SWEEP_PASS), t = time / SWEEP_PASS - pass; return { pass, dir: pass % 2 ? -1 : 1, k: t * t * (3 - 2 * t) }; }
// What the broom takes along: anything it passed on the way, and a little in front of it. What's behind it stays put.
export const caught = (x, from, to, reach = 0.24) => { const way = Math.sign(to - from) || 1; return (x - from) * way > -0.06 && (x - to) * way < reach; };
// The machine gun: 50 bullets, then it reloads itself. Keep holding and it carries on firing.
export const ROUNDS = 50, RELOAD = 1.5;
export const ease = (k) => k * k * (3 - 2 * k);
export const reloading = (gun, dt) => (!(gun.reload > 0) ? gun : gun.reload - dt > 1e-6 ? { ...gun, reload: gun.reload - dt } : { ...gun, reload: 0, left: ROUNDS, wait: 0 });
export function shoot(gun, dt, gap) {
  if (gun.reload > 0) return { ...reloading(gun, dt), shots: 0, started: false };
  let shots = 0, wait = gun.wait - dt, left = gun.left;
  while (wait <= 0 && left > 0) { shots++; left--; wait += gap; }
  return { left, wait, shots, reload: left ? 0 : RELOAD, started: !left };
}

// One note higher for every quick break in a row
export const scale = (n) => 2 ** ([0, 2, 4, 7, 9][(n - 2) % 5] / 12 + Math.min(1, Math.floor((n - 2) / 5)));

// Hitting
export const HOLD_MS = 180;
export const chargeFrom = (ms) => clamp((ms - HOLD_MS) / 1350, 0, 1);
export const rageLevel = (c) => (c < 0.25 ? 'Annoyed' : c < 0.55 ? 'Cross' : c < 0.85 ? 'Furious' : 'Unhinged');
export const hitPower = (weapon, charge) => WEAPONS[weapon].power * (weapon === 'gun' ? 1 : 1 + 1.6 * charge);

// Weight: how fast something follows your finger, how fast it can go, how low it hangs
export const followTime = (m) => 0.025 + 0.055 * Math.pow(m, 0.62);
export const topSpeed = (m) => 5200 / (1 + 0.9 * m);
export const sag = (m) => 7 * m;
// Throwing, in metres a second. Anything breakable that hits a wall this fast is finished.
export const BREAK_SPEED = 2.6;
export const throwSpeed = (charge, m) => (4.6 + 10 * charge) / (1 + 0.13 * m);
// Letting go of a thing always throws it at the wall. charge: how long you held it. How hard, and how long it's in the air.
export function throwIt(charge, m) { const power = clamp(0.45 + charge * 0.55, 0.45, 1); return { power, seconds: clamp(0.36 - 0.16 * (power - 0.45) + Math.min(0.14, m * 0.022), 0.2, 0.6) }; }
export const throwHit = (def, speed) => (speed >= BREAK_SPEED ? Math.max(def.hp, speed * 0.6) : speed * 0.4);
export const landDamage = (def, v) => Math.max(0, (v - 420) / 500) * def.frag;

// Combos
export const COMBO_MS = 2600;
export const comboTimes = (count) => (count >= 3 ? 2 : 1); // three quick smashes and everything counts double
export const newCombo = () => ({ count: 0, best: 0, at: -1e9 });
export function addCombo(c, now) {
  const count = now - c.at <= COMBO_MS ? c.count + 1 : 1;
  return { count, best: Math.max(c.best, count), at: now };
}

// Satisfaction: the harder the hit, the more pieces, and every piece is a point.
export const piecesFor = (most, power) => Math.round(4 + (Math.max(most, 5) - 4) * clamp(power, 0, 1));
export const intensity = (charge) => clamp(0.1 + 0.9 * charge, 0, 1);
// Levels. fill: how full the rage meter is. left: points to the next level.
export function levelAt(points) { let i = LEVELS.length - 1; while (points < LEVELS[i].from) i--; const now = LEVELS[i], next = LEVELS[i + 1]; return { n: i + 1, name: now.name, news: now.news, next: next?.name, left: next ? next.from - points : 0, fill: next ? (points - now.from) / (next.from - now.from) : 1 }; }
export const surprises = (level) => (level >= 5 ? 2 : level >= 2 ? 1 : 0); // how many can hang at once
export const backIn = (wait, level) => (level >= 4 ? wait / 2 : wait); // how soon a broken thing is replaced
export const levelTimes = (level) => (level >= LEVELS.length ? 2 : 1);
export function remark(id, power, rand, last) { const level = power < 0.3 ? 0 : power < 0.62 ? 1 : power < 0.9 ? 2 : 3, l = REMARKS[id][Math.min(level, 2)].filter((t) => t !== last); return { level, text: l[Math.floor(rand() * l.length)] }; }

// How it ends. The title always matches the score, and always lets go of something.
export function verdict(points) { const l = levelAt(points), all = LEVELS.length; return { percent: l.n === all ? 100 : Math.min(99, Math.round((100 / (all - 1)) * (l.n - 1 + l.fill))), title: l.name, level: l.n, next: l.next && { title: l.next, points: l.left } }; }

// Press and hold until the anger is out. The booms get louder and closer together until you let go.
export const HOLD_FULL = 6500; // how long it takes to empty yourself
export const holdLevel = (ms) => clamp(ms / HOLD_FULL, 0, 1);
export const angerLeft = (ms) => Math.round(100 - 100 * holdLevel(ms));
export const boomGap = (level) => 0.56 - 0.43 * level;
// It never stops climbing. Quick up to 120, then slower for as long as you hold.
export const decibels = (ms) => Math.round(42 + 78 * holdLevel(ms) + (Math.max(0, ms - HOLD_FULL) / 1000) * 5);
export const loudLine = (db) => [...LOUD].reverse().find(([from]) => db >= from)[1];
export const heard = (db) => [...HEARD].reverse().find(([from]) => db >= from)[1];
export const pieces = (n) => `${n} ${n === 1 ? 'piece' : 'pieces'}`;

// Breaking
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function polyArea(p) {
  let a = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1];
  return a / 2;
}
export function centroid(p) {
  let x = 0, y = 0, a = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const c = p[j][0] * p[i][1] - p[i][0] * p[j][1];
    a += c; x += (p[j][0] + p[i][0]) * c; y += (p[j][1] + p[i][1]) * c;
  }
  return a ? [x / (3 * a), y / (3 * a)] : p[0];
}
// Keep the part of a shape that is closer to a than to b.
function closer(poly, a, b) {
  const nx = b[0] - a[0], ny = b[1] - a[1], d = (nx * (a[0] + b[0]) + ny * (a[1] + b[1])) / 2, out = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const sp = p[0] * nx + p[1] * ny - d, sq = q[0] * nx + q[1] * ny - d;
    if (sp <= 0) out.push(p);
    if (sp * sq < 0) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return out;
}
// Split a w by h rectangle into pieces that get smaller towards (ix, iy).
export function fracture(w, h, ix, iy, n, rand) {
  const pts = [], R = Math.hypot(w, h);
  for (let i = 0; i < n; i++) {
    if (i < n * 0.68) {
      const r = R * 0.75 * Math.pow(rand(), 1.9) + 4, t = (i * 2.39996 + rand() * 0.9);
      const x = ix + Math.cos(t) * r, y = iy + Math.sin(t) * r;
      if (x > 0 && y > 0 && x < w && y < h) { pts.push([x, y]); continue; }
    }
    pts.push([rand() * w, rand() * h]);
  }
  const box = [[0, 0], [w, 0], [w, h], [0, h]], cells = [];
  pts.forEach((p, i) => {
    let c = box;
    for (let j = 0; j < pts.length && c.length; j++) if (j !== i) c = closer(c, p, pts[j]);
    if (c.length > 2) cells.push(c);
  });
  return cells;
}
// Cut a convex piece along a grid, so it can bend round a curved object.
// Each corner is [u, v, broken], where broken says the edge starting there is a broken edge.
export function gridCut(cell, w, h, nu, nv) {
  let u0 = 1e9, v0 = 1e9, u1 = -1e9, v1 = -1e9; for (const [u, v] of cell) { u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const su = w / nu, sv = h / nv, sign = Math.sign(polyArea(cell)) || 1, out = [];
  for (let i = Math.max(0, Math.floor(u0 / su)); i < Math.min(nu, Math.ceil(u1 / su)); i++) for (let j = Math.max(0, Math.floor(v0 / sv)); j < Math.min(nv, Math.ceil(v1 / sv)); j++) {
    let p = [[i * su, j * sv, 0], [(i + 1) * su, j * sv, 0], [(i + 1) * su, (j + 1) * sv, 0], [i * su, (j + 1) * sv, 0]];
    for (let k = 0; k < cell.length && p.length; k++) {
      const a = cell[k], b = cell[(k + 1) % cell.length], nx = -(b[1] - a[1]) * sign, ny = (b[0] - a[0]) * sign, L2 = Math.hypot(nx, ny) || 1, d = (q) => ((q[0] - a[0]) * nx + (q[1] - a[1]) * ny) / L2, q = [];
      for (let m = 0; m < p.length; m++) {
        const c = p[m], e = p[(m + 1) % p.length], dc = d(c), de = d(e), ci = dc > -1e-9, ei = de > -1e-9, on = Math.abs(dc) < 1e-9 && Math.abs(de) < 1e-9;
        if (ci) q.push([c[0], c[1], on ? 1 : c[2]]);
        if (ci !== ei && Math.abs(dc - de) > 1e-12) { const t = dc / (dc - de), x = [c[0] + (e[0] - c[0]) * t, c[1] + (e[1] - c[1]) * t, ci ? 1 : c[2]]; if (ci && Math.abs(dc) < 1e-9) q[q.length - 1][2] = 1; else if (!(ei && Math.abs(de) < 1e-9)) q.push(x); }
      }
      p = q;
    }
    if (p.length > 2 && Math.abs(polyArea(p)) > 1e-12) out.push(p);
  }
  return out;
}
// A ragged line through (px, py) along (dx, dy), and the shapes on each side of it.
export function ripShapes(w, h, px, py, dx, dy, rand) {
  const l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, R = w + h, edge = [], step = 9;
  let off = 0;
  for (let t = -R; t <= R; t += step) {
    off = clamp(off + (rand() - 0.5) * 7, -12, 12);
    const j = off + (rand() - 0.5) * 5;
    edge.push([px + ux * t - uy * j, py + uy * t + ux * j]);
  }
  const box = [[0, 0], [w, 0], [w, h], [0, h]];
  const side = (sgn) => {
    const far = [edge[edge.length - 1], edge[0]].map(([x, y]) => [x - uy * sgn * R * 2, y + ux * sgn * R * 2]);
    return clipToBox([...edge, ...far], box, w, h);
  };
  return { left: side(1), right: side(-1), edge: edge.filter(([x, y]) => x > -20 && y > -20 && x < w + 20 && y < h + 20) };
}
function clipToBox(poly, box, w, h) {
  const planes = [[(p) => p[0], 0, 0], [(p) => w - p[0], 0, w], [(p) => p[1], 1, 0], [(p) => h - p[1], 1, h]];
  for (const [dist] of planes) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length], a = dist(p), b = dist(q);
      if (a >= 0) out.push(p);
      if (a * b < 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    }
    poly = out;
  }
  return poly;
}

export const REASON_MAX = 60;
export const tidyReason = (t) => t.replace(/\s+/g, ' ').trim().slice(0, REASON_MAX);

export function resultText({ rage, smashed, points, best, loud, url }) {
  const v = verdict(points), lines = [`I let go of ${v.percent}% of this: ${rage}`, `Level ${v.level} of ${LEVELS.length}: ${v.title}. ${smashed} ${smashed === 1 ? 'thing' : 'things'} smashed for ${points} points. Best combo ${best}.`];
  if (loud != null) lines.push(`Let it out at ${loud} decibels. ${heard(loud)}.`);
  if (url) lines.push(url);
  return lines.join('\n');
}
// An email with an idea for the next thing to break
export const IDEA_MAX = 60;
export const ideaMail = (to, idea, rage) => `mailto:${to}?subject=${encodeURIComponent('Rage Room idea: ' + idea)}&body=${encodeURIComponent(`Hi Sana,\n\nNext time I want to break: ${idea}\n${rage ? `Because: ${rage}\n` : ''}\nSent from The Rage Room`)}`;

// Side by side numbers with labels under them. sizes: [number width, label width]. Numbers shrink together until everything fits,
// then the space left over is shared out between them. Returns where each one starts, and how much the numbers shrank.
export function columns(sizes, total, gap) {
  let k = 1; const wide = () => sizes.map(([n, l]) => Math.max(n * k, l)), sum = () => wide().reduce((a, b) => a + b, 0); while (k > 0.35 && sum() + gap * (sizes.length - 1) > total) k -= 0.01;
  const w = wide(), space = (total - sum()) / (sizes.length - 1), x = []; let at = 0; for (const n of w) { x.push(at); at += n + space; } return { x, k };
}
