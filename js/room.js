// The room you smash. Weight, throwing, hitting, tearing, shooting and sweeping.
import * as T from '../vendor/three.min.js';
import * as C from '../vendor/cannon-es.min.js';
import * as L from './logic.js';
import { OBJECTS, WEAPONS, POPUPS, POPUP_GAP, POPUP_STAY, SHIRT } from './content.js';
import { Stage, shine } from './stage.js';
import { Fx } from './fx.js';
import { Cloth } from './cloth.js';
import { Toy } from './toy.js';
import { makeThing, makeWeapon, meshes, shards, crack, canvas, texture, wrap } from './shapes.js';
import { makeGun } from './gun.js';
import { play, buzz } from './sound.js';

const { clamp } = L, rnd = (a, b) => a + (b - a) * Math.random(), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const ROOM = 1, THING = 2, SHARD = 4, SIDE = 8, FRONT = 16;
const TAP = { glass: 'tapGlass', ceramic: 'tapCeramic', plastic: 'tapPlastic', screen: 'tapGlass', metal: 'tapMetal', heavy: 'tapHeavy', frame: 'tapFrame', paper: 'tapSoft', cloth: 'tapSoft', ball: 'crumple', wood: 'tapFrame', stack: 'tapSoft', soft: 'tapSoft', foam: 'tapSoft' };
const ray = new T.Raycaster(), v2 = new T.Vector2(), tmp = V(), box = new T.Box3(), inv = new T.Matrix4(), local = new T.Ray(), qa = new T.Quaternion(), qb = new T.Quaternion(), eu = new T.Euler();

export class Room {
  constructor(el, art, on) {
    this.el = el; this.art = art; this.on = on; this.stage = new Stage(el, art); this.fx = new Fx(this.stage); this.calm = this.stage.calm;
    this.things = []; this.shards = []; this.swings = []; this.queue = []; this.waiting = []; this.weapon = 'hand'; this.press = null; this.aim = null; this.kind = 'mouse'; this.ease = 0; this.active = false; this.time = 0; this.freeze = 0; this.slow = 0; this.sharp = 2; this.most = 230;
    this.later = []; this.surprise = POPUP_GAP[0]; this.gun = { left: L.ROUNDS, wait: 0, reload: 0, kick: 0 }; this.rand = L.rng((Math.random() * 1e9) | 0); this.score();
    this.world = new C.World({ gravity: new C.Vec3(0, -9.8, 0), allowSleep: true }); this.world.solver.iterations = 7; Object.assign(this.world.defaultContactMaterial, { friction: 0.42, restitution: 0.2, contactEquationStiffness: 5e7 });
    this.tracer = new T.Mesh(new T.BoxGeometry(0.007, 0.007, 1), new T.MeshBasicMaterial({ color: '#ffd38a', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); this.stage.scene.add(this.tracer);
    this.resize();
  }
  score() { this.combo = L.newCombo(); this.smashed = 0; this.points = 0; this.tally = {}; this.level = 1; this.byHand = null; this.shirted = this.called = false; this.soon = 0; }
  get light() { return this.stage.levelTo; } set light(v) { this.stage.levelTo = v; }
  get burst() { return this.stage.burst; } set burst(v) { this.stage.burst = v; }

  // ---------- size and setup ----------
  resize() {
    const w = this.el.clientWidth || 300, h = this.el.clientHeight || 300, was = this.view?.layout; this.view = L.viewFor(w, h, this.fixed ? was : L.layoutFor(w, h, was)); this.scene = L.SCENES[this.view.layout];
    this.stage.size(this.view, Math.min(this.sharp, window.devicePixelRatio || 1)); if (was === this.view.layout) return;
    for (const b of [...this.world.bodies]) if (b.room) this.world.removeBody(b); this.walls();
    if (this.tools) for (const t of Object.values(this.tools)) this.stage.scene.remove(t); this.tools = {}; for (const id of ['bat', 'hammer', 'chappal', 'broom']) { const g = makeWeapon(id, this.art[id], L.metres(this.scene, 0.45)); g.visible = false; this.tools[id] = g; this.stage.scene.add(g); } const gun = makeGun(); gun.visible = false; this.tools.gun = gun; this.stage.scene.add(gun);
    if (was) { this.clearAll(); if (this.pool) this.fill(); }
  }
  walls() {
    const s = this.scene, add = (shape, x, y, z, group, rx = 0, ry = 0, name) => { const b = new C.Body({ mass: 0, shape, collisionFilterGroup: group, collisionFilterMask: THING | SHARD }); b.position.set(x, y, z); b.quaternion.setFromEuler(rx, ry, 0); b.room = name; this.world.addBody(b); return b; }, [l, r] = this.stage.edge, H = Math.PI / 2;
    add(new C.Plane(), 0, 0, 0, ROOM, -H, 0, 'floor'); add(new C.Plane(), 0, 0, 0, ROOM, 0, 0, 'wall'); add(new C.Plane(), l, 0, 0, SIDE, 0, H, 'side'); add(new C.Plane(), r, 0, 0, SIDE, 0, -H, 'side'); add(new C.Plane(), 0, this.stage.ceil + 0.4, 0, ROOM, H, 0, 'ceiling'); add(new C.Plane(), 0, 0, s.front + 0.04, FRONT, 0, Math.PI, 'front');
    for (const p of L.furniture(s)) if (p.id !== 'bar') add(new C.Box(new C.Vec3((p.x1 - p.x0) / 2, (p.y1 - p.y0) / 2, (p.z1 - p.z0) / 2)), (p.x0 + p.x1) / 2, (p.y0 + p.y1) / 2, (p.z0 + p.z1) / 2, ROOM, 0, 0, p.id);
  }
  open(reason) { this.reason = reason; this.pool = L.poolFor(reason); this.more = L.extras(reason); this.active = true; this.fill(true); }
  fill(first) { this.waiting = L.SLOTS[this.view.layout].map((_, i) => ({ i, t: first ? 0.05 + i * 0.13 : 0.4 + i * 0.1, note: i === (this.view.layout === 'wide' ? 2 : 2) })); }
  pause(on) { this.active = !on; if (on) this.cancel(); }
  clearAll() { this.later = []; this.big = this.auto = this.byHand = null; for (const t of [...this.things]) this.remove(t); for (const s of [...this.shards]) this.drop(s); this.fx.clear(); this.waiting = []; }
  reset() { this.clearAll(); this.pool = null; this.active = this.sweeping = this.showing = this.fixed = false; this.burst = false; this.stage.roar = 0; this.light = 1; this.score(); this.gun = { left: L.ROUNDS, wait: 0, reload: 0, kick: 0 }; this.stage.mark((g) => g.clearRect(0, 0, 9999, 9999)); }
  reload() { Object.assign(this.gun, { left: L.ROUNDS, reload: 0 }); this.on.ammo?.(this.gun.left); }
  // How far the reload has got, 0 to 1. Zero when it isn't reloading.
  loading() { return this.gun.reload > 0 ? 1 - this.gun.reload / L.RELOAD : 0; }

  // Put something new on the shelf
  spawn(slot, wantNote, only) {
    const surface = L.SLOTS[this.view.layout][slot][0], id = only || (wantNote ? 'todo' : L.nextThing(this.pool, surface, this.things.filter((t) => t.pop === undefined).map((t) => t.id), this.rand, this.more, (id) => !L.needsPicture(id) || !!this.art[id])), def = OBJECTS[id], spot = L.slotSpot(this.view, slot, id), s = this.scene, solid = s.solid.find((p) => p.id === surface);
    if (def.soft) return this.hang(slot, id, spot);
    const low = surface === 'bench', z = def.shape === 'plate' && !low ? 0.17 : id === 'phone' && !low ? 0.12 : def.wall ? (def.shape === 'frame' ? 0.012 : def.deep + 0.008) : s.depth[surface], size = spot.h * L.metres(s, z), t = Object.assign(makeThing(id, this.art, size, this.reason), { slot, hp: def.hp, alive: true, born: this.time, fall: 0.5 });
    t.group = new T.Group(); t.meshes = meshes(t); t.group.add(...t.meshes); t.group.traverse((o) => (o.userData.t = t)); this.stage.scene.add(t.group);
    const x = L.toWorld(s, spot.x, 0, z)[0], lean = def.shape === 'plate' ? (low ? -0.05 : -0.16) : id === 'phone' ? (low ? -0.03 : -0.1) : 0, y = solid.y1 + (def.shape === 'ball' ? size * 0.46 : (t.h / 2) * Math.cos(lean)) + (def.wall ? 0.05 : 0.001);
    t.body = new C.Body({ mass: Math.max(0.08, def.mass), type: C.Body.STATIC, shape: def.shape === 'ball' ? new C.Sphere(size * 0.42) : new C.Box(new C.Vec3(t.box[0] / 2, t.box[1] / 2, Math.max(0.012, t.box[2] / 2))), collisionFilterGroup: THING, collisionFilterMask: ROOM | SIDE | THING, linearDamping: def.shape === 'ball' ? 0.25 : 0.03, angularDamping: 0.18, sleepSpeedLimit: 0.12, sleepTimeLimit: 0.5 });
    t.body.position.set(x, y, z); t.body.quaternion.setFromEuler(lean, def.shape === 'ball' ? rnd(0, 6) : 0, 0); t.body.t = t; t.home = [x, y, z]; t.body.addEventListener('collide', (e) => { if (t.alive) this.queue.push([t, e.body, Math.abs(e.contact.getImpactVelocityAlongNormal()), e.contact.bi === t.body ? e.contact.ri.vadd(t.body.position) : e.contact.rj.vadd(t.body.position)]); });
    this.world.addBody(t.body); this.things.push(t); this.pose(t); return t;
  }
  // ---------- surprises ----------
  popup(id = L.nextPopup(Object.keys(POPUPS), this.lastPop, this.rand)) {
    const s = this.scene, def = POPUPS[id], z = 0.52, k = L.metres(s, z), v = this.view, size = def.h * k * (v.layout === 'tall' ? 0.86 : 1), t = Object.assign(makeThing(id, this.art, size), { slot: null, hp: def.hp, alive: true, born: this.time, fall: 0, pop: POPUP_STAY, drop: 1 }); this.lastPop = id;
    const side = this.rand() < 0.5 ? -1 : 1, half = ((v.right - v.left) * k) / 2, x = L.toWorld(s, s.lamp.x, 0, z)[0] + side * Math.min(half * 0.56, 0.62 + this.rand() * 0.5), [, y] = L.toWorld(s, 0, v.layout === 'tall' ? 430 : 268, z);
    t.group = new T.Group(); t.meshes = meshes(t); t.group.add(...t.meshes); t.string = new T.Mesh(new T.CylinderGeometry(0.004, 0.004, 3, 6), new T.MeshStandardMaterial({ color: '#c9b089', roughness: 1 })); t.string.position.y = t.h * 0.42 + 1.5; t.group.add(t.string); if (id === 'bomb') { const f = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(0, t.h * 0.4, 0), V(t.h * 0.1, t.h * 0.52, 0.02), V(t.h * 0.26, t.h * 0.5, 0.03)]), 14, 0.006, 6), new T.MeshStandardMaterial({ color: '#d8c79a', roughness: 1 })); t.group.add(f); t.fuse = V(t.h * 0.27, t.h * 0.5, 0.03); }
    t.group.traverse((o) => (o.userData.t = t)); this.stage.scene.add(t.group); t.body = new C.Body({ mass: Math.max(0.08, def.mass), type: C.Body.STATIC, shape: new C.Sphere(size * 0.42), collisionFilterGroup: THING, collisionFilterMask: ROOM | SIDE | THING, angularDamping: 0.2 }); t.body.position.set(x, y, z); t.body.t = t; t.home = [x, y, z]; t.body.addEventListener('collide', (e) => { if (t.alive) this.queue.push([t, e.body, Math.abs(e.contact.getImpactVelocityAlongNormal()), t.body.position.clone()]); }); this.world.addBody(t.body); this.things.push(t); this.pose(t); play('whoosh', { gain: 0.35, rate: 1.4, pan: this.panAt({ x }) }); this.on.popup?.(id); return t;
  }
  dangle(t, dt) {
    if (t.body.type !== C.Body.STATIC || t.held) { if (t.string) { t.group.remove(t.string); t.string = null; } if (t.held) t.pop = Math.max(t.pop, 1); } else { t.pop -= dt; t.drop += ((t.pop > 0 ? 0 : 1.4) - t.drop) * Math.min(1, dt * (t.pop > 0 ? 7 : 3)); const w = Math.sin((this.time - t.born) * 2.6) * 0.11 * Math.exp(-(this.time - t.born) * 0.12); t.group.position.y += t.drop * 1.5; t.group.rotation.z = w; t.group.position.x += w * -0.5; if (t.pop < -1.2) { this.remove(t); return; } }
    if (t.fuse) { if (Math.random() < 0.7) { const p = t.group.localToWorld(t.fuse.clone()); this.fx.glow(p, 0.09, 0.9, 0.06); if (Math.random() < 0.5) this.fx.sparks(p, 1, 0.9); } if (this.time > (t.hiss || 0)) { t.hiss = this.time + 0.42; play('fuse', { gain: 0.3, pan: this.panAt(t.group.position) }); } }
  }
  bang(t, p) {
    const near = this.things.filter((o) => o !== t && o.alive && !o.big); play('blast', { gain: 1 }); this.stage.jolt(1.5); this.stage.knock(rnd(-1.4, 1.4), 0.7); this.stage.spark(p.clone(), 9); this.fx.sparks(p, 60, 5.5); this.fx.glow(p, 1.7, 1, 0.16); this.fx.glow(p, 0.8, 1, 0.3); this.fx.dust(p, 26, 0.32, [0.3, 0.2, 0.17], 0.42); this.mark(p.clone().setZ(0), this.view.layout === 'tall' ? 105 : 120, 0.72); this.freeze = 0.07; this.slow = this.calm ? 0 : 0.5; this.kick(p, 1.6, 3); buzz([70, 30, 90]); this.light = 0.25; this.later.push({ t: 0.35, go: () => { this.light = 1; } });
    for (const o of near) { const q = o.cloth ? V(...o.cloth.middle(), 0.05) : V().copy(o.body.position), d = q.distanceTo(p); if (d < 2.4) this.later.push({ t: 0.03 + d * 0.11, go: () => { if (o.alive && !o.torn && !o.held) { this.blast = true; this.hurt({ t: o, p: q, part: 0 }, 99, clamp(1.05 - d * 0.22, 0.45, 1), q.x < p.x ? 1 : -1); this.blast = false; } } }); }
  }
  // Wet stuff on the wall. ink: its colour and its shine. k: how big.
  splat(p, ink = ['rgba(188,4,78,.95)', 'rgba(240,96,150,.45)'], k = 1) {
    this.stage.mark((g) => {
      const at = L.toPhoto(this.scene, p.x, p.y, 0); g.save(); g.translate(...at); g.scale(k, k); g.translate(-at[0], -at[1]);
      const [x, y] = L.toPhoto(this.scene, p.x, p.y, 0), TAU = Math.PI * 2, blob = (a, b, r, n = 11, wild = 0.2) => { const q = Array.from({ length: n }, (_, i) => { const t = (i / n) * TAU, d = r * (1 + rnd(-wild, wild)); return [a + Math.cos(t) * d, b + Math.sin(t) * d]; }); g.beginPath(); for (let i = 0; i < n; i++) { const c = q[i], e = q[(i + 1) % n], m = [(c[0] + e[0]) / 2, (c[1] + e[1]) / 2]; if (!i) { const z = q[n - 1]; g.moveTo((z[0] + c[0]) / 2, (z[1] + c[1]) / 2); } g.quadraticCurveTo(c[0], c[1], m[0], m[1]); } g.closePath(); g.fill(); };
      g.fillStyle = ink[0]; blob(x, y, 58, 15, 0.24); for (let i = 0; i < 9; i++) { const a = rnd(0, TAU), d = rnd(40, 66); blob(x + Math.cos(a) * d, y + Math.sin(a) * d, rnd(11, 26), 9, 0.18); }
      for (let i = 0; i < 34; i++) { const a = rnd(0, TAU), d = 60 + Math.random() ** 1.8 * 130, r = rnd(2, 10) * (1.35 - d / 210), c = x + Math.cos(a) * d, e = y + Math.sin(a) * d; g.save(); g.translate(c, e); g.rotate(a); g.scale(1.5, 1); blob(0, 0, Math.max(1.6, r), 7, 0.12); g.restore(); }
      for (let i = 0; i < 6; i++) { const a = x + rnd(-44, 44), l = rnd(50, 170), w = rnd(2.4, 5.5); g.beginPath(); g.moveTo(a - w, y + 16); g.quadraticCurveTo(a - w * 0.4, y + 40, a - w * 0.45, y + 16 + l); g.arc(a, y + 16 + l, w * 0.75, Math.PI, 0, true); g.quadraticCurveTo(a + w * 0.4, y + 40, a + w, y + 16); g.fill(); } g.fillStyle = ink[1]; blob(x - 15, y - 17, 13, 9, 0.2);
      g.restore();
    });
  }

  // ---------- the guest at level 3 ----------
  // Someone for this reason, if her pictures have loaded. Otherwise it's the T-shirt.
  get guest() { const g = L.guestFor(this.reason || ''); return g && this.art[g.id] && this.art[g.id + '-2'] ? g : null; }
  bigGuest(g) {
    const s = this.scene, v = this.view, z = 0.96, k = L.metres(s, z), img = this.art[g.id], ratio = img.width / img.height, tall = v.layout === 'tall', h = Math.min((v.bottom - v.top) * k * (tall ? 0.62 : 0.74), ((v.right - v.left) * k * 0.8) / ratio), [x, y] = L.toWorld(s, (v.left + v.right) / 2, v.bottom - (v.bottom - v.top) * 0.035, z); this.cancel(); this.shirted = true;
    const t = (this.big = new Toy(g, this.art, { w: h * ratio, h, x, y, z })); this.stage.scene.add(t.pivot, t.shade); this.things.push(t); play('boing', { gain: 0.8 }); play('whoosh', { gain: 0.5, rate: 0.7 }); this.on.guest?.(g); this.later.push({ t: 0.75, go: () => this.speak(t) }); return t;
  }
  // She asks. She always asks.
  speak(t) { if (this.big !== t) return; const g = t.guest, list = t.look ? g.hurt : g.ask, i = t.look ? (t.saidHurt = (t.saidHurt ?? -1) + 1) : t.said++; t.spoke = this.time; this.on.says?.(list[i % list.length]); }
  punchToy(h, power, side, weapon) {
    const t = h.t, g = t.guest, pan = this.panAt(h.p), q = t.dent(h.p, power); L.punch(t, power * (weapon === g.weak ? 1.7 : 1), clamp((q.x / t.w) * 2.4 + side * -0.25, -1, 1)); play('slap', { gain: clamp(0.5 + power * 0.1, 0, 1), rate: 1.15 - Math.min(0.3, power * 0.05), pan }); play('boing', { gain: 0.25 + Math.min(0.5, power * 0.09), rate: rnd(0.85, 1.25), pan }); this.stage.jolt(0.12 + power * 0.07); this.freeze = Math.min(0.05, 0.012 + power * 0.007); buzz(Math.round(14 + power * 8)); this.fx.dust(h.p, 3, 0.1); this.fx.glow(h.p.clone().setZ(h.p.z + 0.03), 0.12 + power * 0.03, 0.8, 0.09);
    const n = 1 + Math.round(power); this.points += n; const c = h.p.clone().project(this.stage.cam); this.on.hit?.({ pieces: n, total: this.points, level: Math.min(3, Math.floor(power / 1.6)), x: ((c.x + 1) / 2) * this.view.w, y: ((1 - c.y) / 2) * this.view.h });
    if (!t.look && t.air <= t.full / 2) { t.wear(1); play('squeak', { gain: 0.7, pan }); this.fx.burst('chip', h.p, 14, 1.8, [0.005, 0.014], '#e9c3a5'); this.later.push({ t: 0.35, go: () => this.speak(t) }); } else if (t.air > 0 && this.time - (t.spoke ?? -9) > 1.5) this.later.push({ t: 0.45, go: () => this.time - (t.spoke ?? -9) > 1.2 && this.speak(t) });
    if (t.air <= 0) { this.big = null; t.whizz(); play('deflate', { gain: 0.95 }); this.stage.jolt(0.6); this.stage.knock(rnd(-0.9, 0.9), 0.4); this.slow = this.calm ? 0 : 0.25; buzz([60, 30, 120]); this.on.says?.(g.bye, true); this.on.guest?.(null); this.done({ id: t.id, slot: null }, h.p, g.bonus, 1, g.say); }
  }
  // ---------- the giant T-shirt ----------
  bigShirt() {
    const s = this.scene, v = this.view, z = 0.92, k = L.metres(s, z), img = this.art.tshirt, paint = canvas(img.width, img.height), ratio = OBJECTS.tshirt.ratio, w = Math.min((v.right - v.left) * k * 1.06, (v.bottom - v.top) * k * 0.78 * ratio), h = w / ratio, [x, y] = L.toWorld(s, (v.left + v.right) / 2, v.top + (v.bottom - v.top) * 0.5, z); this.print(paint.getContext('2d'), img); this.cancel(); this.shirted = true;
    const t = (this.big = { id: 'tshirt', def: OBJECTS.tshirt, big: true, pokes: 0, z, slot: null, hp: 1e9, alive: true, born: this.time, w, h, parts: [], drop: h + 1.2, home: [x, y, z] }); t.cloth = new Cloth({ paint, tex: texture(paint), w, h, x, y, z, big: true, pins: [[0.2, 0.07], [0.8, 0.07]], scene: s }); t.cloth.mesh.userData.t = t; t.pins = new T.Group();
    for (let i = 0; i < t.cloth.pin.length; i++) if (t.cloth.pin[i]) { const at = [t.cloth.p[i * 3], t.cloth.p[i * 3 + 1], z + 0.02], m = new T.Mesh(new T.SphereGeometry(0.028, 18, 12), new T.MeshStandardMaterial({ color: '#c4143a', roughness: 0.3 })), r = new T.Mesh(new T.CylinderGeometry(0.007, 0.007, 4, 8), new T.MeshStandardMaterial({ color: '#c9b089', roughness: 1 })); m.position.set(...at); r.position.set(at[0], at[1] + 2, z); t.pins.add(m, r); }
    t.cloth.shift(0, t.drop); t.pins.position.y = t.drop; this.stage.scene.add(t.cloth.mesh, t.pins); this.things.push(t); play('whoosh', { gain: 0.6, rate: 0.6 }); this.on.shirt?.(true); return t;
  }
  // Your reason, printed across the chest
  print(g, img) {
    const W = img.width, H = img.height; g.drawImage(img, 0, 0); g.save(); g.globalCompositeOperation = 'multiply'; g.translate(W * 0.5, H * 0.53); g.fillStyle = '#6d0a30'; g.textAlign = 'center'; g.textBaseline = 'middle'; let size = H * 0.2, lines;
    do { g.font = `${size}px "Covered By Your Grace", cursive`; lines = wrap(g, this.reason, W * 0.44); size *= 0.93; } while ((lines.length * size > H * 0.5 || Math.max(...lines.map((l) => g.measureText(l).width)) > W * 0.46) && size > 12); size /= 0.93; lines.forEach((l, i) => g.fillText(l, 0, (i - (lines.length - 1) / 2) * size * 0.98)); g.restore();
  }
  // It comes down on its ropes, then hangs there until it's torn
  lower(t, dt) { if (t.drop > 0) { const was = t.drop; t.drop = Math.max(0, t.drop - (t.drop * 5 + 0.12) * dt); t.cloth.shift(0, t.drop - was); t.pins.position.y = t.drop; if (!t.drop) { t.cloth.push(t.home[0], t.home[1], t.z, t.w * 0.6, 0.5, 0, 1.5); play('tapSoft', { gain: 0.6, rate: 0.6 }); this.stage.jolt(0.12); } } }
  dropShirt() { const t = this.big; if (!t) return; this.big = null; if (t.toy) return this.remove(t); t.torn = true; t.cloth.let(); t.cloth.unpin(); t.pins.clear(); }

  hang(slot, id, spot) {
    const s = this.scene, z = 0.03, k = L.metres(s, z), img = this.art[id === 'todo' ? 'note' : id], paint = canvas(img.width, img.height), g = paint.getContext('2d'); g.drawImage(img, 0, 0); if (id === 'todo') this.write(g, paint);
    const tex = texture(paint), lift = 14, [x, y] = L.toWorld(s, spot.x, spot.y - spot.h / 2 - lift, z), t = { id, def: OBJECTS[id], slot, hp: OBJECTS[id].hp, alive: true, born: this.time, w: spot.w * k, h: spot.h * k, parts: [] };
    t.cloth = new Cloth({ paint, tex, w: t.w, h: t.h, x, y, z, paper: id !== 'tshirt', pins: id === 'tshirt' ? [[0.2, 0.07], [0.8, 0.07]] : id === 'todo' ? [[0.1, 0.06], [0.88, 0.05]] : [[0.12, 0.05], [0.84, 0.06]], scene: s }); t.home = [x, y, z]; t.cloth.mesh.userData.t = t; this.stage.scene.add(t.cloth.mesh); t.pins = new T.Group();
    for (let i = 0; i < t.cloth.pin.length; i++) if (t.cloth.pin[i]) { const m = new T.Mesh(new T.SphereGeometry(0.012, 14, 10), new T.MeshStandardMaterial({ color: '#c4143a', roughness: 0.3 })); m.position.set(t.cloth.p[i * 3], t.cloth.p[i * 3 + 1], z + 0.012); m.castShadow = true; t.pins.add(m); } this.stage.scene.add(t.pins); this.things.push(t); return t;
  }
  // Your reason, in marker, on the note
  write(g, c) { const w = c.width, h = c.height; g.save(); g.translate(w * 0.5, h * 0.47); g.rotate(-0.03); g.fillStyle = '#2b0d16'; g.textAlign = 'center'; let size = h * 0.24, lines; do { g.font = `${size}px "Covered By Your Grace", cursive`; lines = wrap(g, this.reason, w * 0.8); size *= 0.92; } while ((lines.length * size > h * 0.74 || Math.max(...lines.map((l) => g.measureText(l).width)) > w * 0.84) && size > 12); lines.forEach((l, i) => g.fillText(l, 0, (i - (lines.length - 1) / 2) * size * 1.05 + size * 0.34)); g.restore(); }
  pose(t) { if (!t.body) return; const e = t.fall > 0 ? t.fall ** 2 * 1.4 : 0; t.group.position.set(t.body.position.x, t.body.position.y + e, t.body.position.z); t.group.quaternion.copy(t.body.quaternion); }
  remove(t) { t.alive = false; const i = this.things.indexOf(t); if (i >= 0) this.things.splice(i, 1); if (t.toy) { this.stage.scene.remove(t.pivot, t.shade); t.dispose(); return; } if (t.cloth) { this.stage.scene.remove(t.cloth.mesh, t.pins); t.cloth.dispose(); return; } this.stage.scene.remove(t.group); this.world.removeBody(t.body); if (!t.users) this.free(t); for (const m of t.meshes) m.geometry.dispose(); }
  free(t) { t.tex?.dispose(); for (const p of t.parts) for (const m of p.mats) if (m.map) m.dispose(); }
  vacate(slot, wait = 1.3) { if (slot !== null && !this.showing && !this.waiting.some((w) => w.i === slot)) this.waiting.push({ i: slot, t: L.backIn(wait, this.level) }); }
  loosen(t) { if (t.body.type !== C.Body.DYNAMIC) { t.body.type = C.Body.DYNAMIC; t.body.mass = Math.max(0.08, t.def.mass); t.body.updateMassProperties(); } t.fall = 0; t.body.wakeUp(); }

  // ---------- aiming ----------
  ndc(px, py) { return v2.set((px / this.view.w) * 2 - 1, 1 - (py / this.view.h) * 2); }
  // Quick check for the crosshair: is there something here?
  over(px, py) {
    ray.setFromCamera(this.ndc(px, py), this.stage.cam); let best = null, d = 1e9; for (const t of this.things) { let hit; if (t.toy && !t.big) continue; if (t.cloth) { box.setFromBufferAttribute(t.cloth.geo.attributes.position); hit = ray.ray.intersectBox(box, tmp); } else { inv.copy(t.group.matrixWorld).invert(); local.copy(ray.ray).applyMatrix4(inv); box.min.set(-t.w / 2, -t.h / 2, -t.box[2] / 2 - 0.02); box.max.set(t.w / 2, t.h / 2, t.box[2] / 2 + 0.02); hit = local.intersectBox(box, tmp); if (hit) hit.applyMatrix4(t.group.matrixWorld); } if (hit) { const q = hit.distanceTo(ray.ray.origin); if (q < d) { d = q; best = t; } } } return best;
  }
  pick(px, py, skip, wide = 0) {
    const list = []; for (const t of this.things) if (t !== skip) list.push(...(t.cloth ? [t.cloth.mesh] : t.meshes)); const tries = [[0, 0]]; if (wide) for (let i = 0; i < 8; i++) tries.push([Math.cos(i * 0.785) * wide, Math.sin(i * 0.785) * wide]);
    for (const [dx, dy] of tries) { ray.setFromCamera(this.ndc(px + dx, py + dy), this.stage.cam); const h = ray.intersectObjects(list, false)[0]; if (h) return { t: h.object.userData.t, p: h.point, uv: h.uv, part: h.object.userData.part ?? 0 }; } return null;
  }
  wallAt(px, py) { ray.setFromCamera(this.ndc(px, py), this.stage.cam); const h = ray.intersectObjects(this.stage.hits, false)[0]; return h ? { p: h.point, surface: h.object.userData.surface, n: h.face.normal.clone().transformDirection(h.object.matrixWorld) } : { p: ray.ray.at(4, V()), surface: 'wall', n: V(0, 0, 1) }; }
  down(px, py, kind = 'mouse') {
    this.kind = kind; this.ease = 0; this.finger = [px, py]; this.aim = [px, py]; if (!this.active && !this.sweeping) return; const p = (this.press = { sx: px, sy: py, t: 0, mode: this.weapon, moved: false, last: [] }); if (this.big?.toy && p.mode !== 'hand') return; if (this.big) { const h = this.pick(px, py, null, 18); p.hit = h?.t === this.big && !this.big.drop ? h : null; p.mode = p.hit ? 'wait' : 'none'; return; }
    if (this.weapon === 'hand' && !this.sweeping) { p.hit = this.pick(px, py, null, kind === 'touch' ? 18 : 6); p.mode = p.hit ? 'wait' : 'none'; } else if (this.sweeping || this.weapon === 'broom') { p.mode = 'broom'; p.bx = null; } else if (this.weapon === 'gun') this.gun.wait = Math.min(this.gun.wait, 0);
  }
  move(px, py) { this.finger = [px, py]; const p = this.press; if (p && Math.hypot(px - p.sx, py - p.sy) > 10) p.moved = true; if (p) p.last.push([px, py, this.time]); if (this.kind === 'mouse') this.aim = [px, py]; this.stage.leanTo = [(px / this.view.w) * 2 - 1, 1 - (py / this.view.h) * 2]; }
  up() {
    const p = this.press; this.press = null; this.two = null; if (!p) return; if (p.mode === 'broom') return; const c = L.chargeFrom(p.t * 1000);
    if (p.mode === 'wait') { if (p.hit.t.alive) this.strike(p.hit, 'hand', c); } else if (p.mode === 'hold') this.launch(p, c); else if (p.mode === 'pull') p.hit.t.cloth?.let(); else if (WEAPONS[p.mode]?.swing) { this.swings.push({ id: p.mode, aim: [...this.aim], t: 0, c, side: this.side(this.aim[0]) }); play('whoosh', { gain: 0.35 + c * 0.4, rate: { bat: 0.8, hammer: 0.95, chappal: 1.35 }[p.mode], pan: this.pan(this.aim[0]) }); }
  }
  // A second finger, for tearing things apart
  second(px, py) { this.two = px === null ? null : [px, py]; const p = this.press; if (this.two && p && p.mode === 'wait' && p.hit.t.cloth) this.lift(p); }
  spotOf(t) { const q = (t.cloth ? V(...t.cloth.middle(), 0.05) : V().copy(t.group.position)).project(this.stage.cam); return [((q.x + 1) / 2) * this.view.w, ((1 - q.y) / 2) * this.view.h]; }
  // The top of her head on the screen, for what she says
  headAt() { const t = this.things.find((o) => o.toy); if (!t) return null; const q = t.head().project(this.stage.cam); return [((q.x + 1) / 2) * this.view.w, ((1 - q.y) / 2) * this.view.h]; }
  hands() { const p = this.press, c = p?.mode === 'pull' && p.hit.t.cloth?.held; return c ? c.map((h) => { const q = V(h.x, h.y, h.z).project(this.stage.cam); return [((q.x + 1) / 2) * this.view.w, ((1 - q.y) / 2) * this.view.h]; }) : []; }
  cancel() { this.two = null; const p = this.press; this.press = null; if (p?.mode === 'hold') { const b = p.hit.t.body; b.collisionFilterMask = ROOM | SIDE | THING; p.hit.t.held = false; } if (p?.mode === 'pull') p.hit.t.cloth?.let(); }
  side(px) { return px > this.view.w * 0.52 ? -1 : 1; }
  pan(px) { return (px / this.view.w) * 1.5 - 0.75; }
  panAt(p) { return clamp(p.x / 2, -0.8, 0.8); }

  // ---------- holding and throwing ----------
  lift(p) {
    const t = p.hit.t, m = t.def.mass; if (t.toy) return; if (!t.alive) { this.press = null; return; }
    if (t.cloth) { p.mode = 'pull'; t.cloth.grab(p.hit.p.x, p.hit.p.y, p.hit.p.z); play('tapSoft', { gain: 0.4 }); return; }
    p.mode = 'hold'; t.held = true; this.loosen(t); t.body.collisionFilterMask = 0; const a = this.at(...this.finger, t.body.position.z); p.off = [t.body.position.x - a.x, t.body.position.y - a.y]; p.off = p.off.map((v) => clamp(v, -0.3, 0.3)); play(m > 2 ? 'heave' : t.def.material === 'ball' ? 'tapSoft' : 'lift', { gain: m > 2 ? 0.35 + m * 0.05 : 0.45, rate: m > 2 ? 1.25 - m * 0.05 : 1 }); buzz(m > 2 ? [18, 25, Math.round(12 + m * 5)] : Math.round(4 + m * 9));
  }
  at(px, py, z) { ray.setFromCamera(this.ndc(px, py), this.stage.cam); const o = ray.ray.origin, d = ray.ray.direction; return o.clone().addScaledVector(d, (z - o.z) / d.z); }
  carry(p, dt) {
    const t = p.hit.t, b = t.body, m = t.def.mass, c = L.chargeFrom(p.t * 1000), a = this.at(...this.finger, this.scene.hold), tau = L.followTime(m) * 1.1, top = L.topSpeed(m) / 330, shake = this.calm ? 0 : c * c * 0.012;
    const want = V(a.x + p.off[0], Math.max(a.y + p.off[1] - L.sag(m) / 330, t.h * 0.4), this.scene.hold + c * 0.3).sub(tmp.copy(b.position)).divideScalar(tau); if (want.length() > top) want.setLength(top); const k = Math.min(1, dt / (tau * 0.6)); b.velocity.x += (want.x - b.velocity.x) * k; b.velocity.y += (want.y - b.velocity.y) * k; b.velocity.z += (want.z - b.velocity.z) * k; b.velocity.y += 9.8 * dt;
    b.position.x += rnd(-shake, shake); b.position.y += rnd(-shake, shake); qa.copy(b.quaternion); qb.setFromEuler(eu.set(clamp(-b.velocity.y * 0.06, -0.4, 0.4) + c * 0.32, 0, clamp(-b.velocity.x * 0.12, -0.6, 0.6))); qa.slerp(qb, Math.min(1, (dt * 11) / (1 + m * 0.2))); b.quaternion.set(qa.x, qa.y, qa.z, qa.w); b.angularVelocity.set(0, 0, 0); b.wakeUp();
  }
  launch(p, c) {
    const t = p.hit.t, b = t.body, m = t.def.mass; t.held = false; if (!t.alive) return; const l = p.last.filter((q) => this.time - q[2] < 0.12), flick = l.length > 1 ? Math.min(1, Math.hypot(l[l.length - 1][0] - l[0][0], l[l.length - 1][1] - l[0][1]) / 150) : 0, power = Math.max(c, flick * 0.55), speed = L.throwSpeed(power, m);
    t.moved = true; this.leave(t); const from = V().copy(b.position); buzz(Math.round(8 + power * 20));
    if (t.def.hp === Infinity) { play('whoosh', { gain: 0.5, rate: 1.3, pan: this.panAt(from) }); const d = this.wallAt(...this.aim).p.sub(from), time = d.length() / speed; b.velocity.set(d.x / time, d.y / time + 4.9 * time, d.z / time); b.angularVelocity.set(rnd(-4, 1), rnd(-3, 3), rnd(-5, 5)); b.collisionFilterMask = ROOM | SIDE | THING; b.wakeUp(); t.thrown = { power, speed }; return; }
    // It flies away from you, spinning, into the wall under the crosshair. It always gets there, and it always breaks.
    const f = L.throwIt(power, m), to = this.landing(t); t.flight = { from, to, k: 0, s: f.seconds, power: f.power, arc: 0.1 + from.distanceTo(to) * 0.09, spin: V(rnd(-7, -3), rnd(-3, 3), rnd(-6, 6)).divideScalar(1 + m * 0.18), q: b.quaternion.clone() }; b.collisionFilterMask = 0; b.type = C.Body.KINEMATIC; b.velocity.set(0, 0, 0); play('throw', { gain: 0.55 + f.power * 0.35, rate: 1.3 - Math.min(0.5, m * 0.1), pan: this.panAt(from) });
  }
  // Where a throw ends: the wall you aimed at, but never inside a shelf. Aim below the bench and it hits the front of it.
  landing(t) {
    const w = this.wallAt(...this.aim).p, [l, r] = this.stage.edge, bench = this.scene.solid.find((o) => o.id === 'bench'), half = t.h / 2, x = clamp(w.x, l + t.w * 0.3, r - t.w * 0.3);
    if (w.z > 0.3 || w.y < bench.y1 - 0.02) return V(x, Math.max(half * 0.8, Math.min(w.y, bench.y0 + 0.02)), Math.max(w.z, w.y > bench.y0 - 0.25 ? bench.z1 + 0.06 : 0.12));
    return V(x, Math.max(w.y, L.groundAt(this.scene, x, 0.1, w.y + 0.02) + half * 0.9), 0.05 + Math.min(0.12, t.box[2] / 2));
  }
  soar(t, dt) {
    const f = t.flight, b = t.body; f.k = Math.min(1, f.k + dt / f.s); const k = f.k, x = f.from.x + (f.to.x - f.from.x) * k, y = f.from.y + (f.to.y - f.from.y) * k + Math.sin(k * Math.PI) * f.arc, z = f.from.z + (f.to.z - f.from.z) * k; b.position.set(x, y, z); qb.setFromEuler(eu.set(f.spin.x * k * f.s * 2.4, f.spin.y * k * f.s * 2.4, f.spin.z * k * f.s * 2.4)); qa.copy(f.q).multiply(qb); b.quaternion.set(qa.x, qa.y, qa.z, qa.w);
    // Anything standing in the way gets it too
    const near = k > 0.55 && this.things.find((o) => o !== t && o.alive && !o.held && !o.flight && !o.big && o.body && Math.abs(o.body.position.z - z) < 0.3 && Math.hypot(o.body.position.x - x, o.body.position.y - y) < (o.w + t.w) * 0.3); if (k < 1 && !near) return;
    const p = V(x, y, z), feel = L.intensity(f.power), m = t.def.mass; t.flight = null; b.type = C.Body.DYNAMIC; if (near) this.hurt({ t: near, p: V().copy(near.body.position), part: 0 }, 2.2 + f.power * 2.4 + m * 0.3, feel * 0.9, 0); else if (z < 0.25) this.mark(p.clone().setZ(0), 13 + Math.min(4, m) * 5 + f.power * 13); play('wall', { gain: 0.45 + f.power * 0.4, rate: 1.1 - Math.min(0.3, m * 0.05), pan: this.panAt(p) }); this.stage.jolt(0.12 + f.power * 0.2); this.shatter(t, { t, p, part: 0 }, feel, V(0, 0.4, 1.2));
  }
  leave(t) { if (t.slot !== null) { this.vacate(t.slot, 1.5); t.slot = null; } }

  // ---------- hitting ----------
  strike(h, weapon, c, side = 0) {
    const power = L.hitPower(weapon, c), feel = weapon === 'gun' ? 0.38 : weapon === 'hand' ? 0.1 + c * 0.6 : L.intensity(c) * (weapon === 'hammer' ? 1 : 0.92); if (h.t.toy) return this.punchToy(h, power, side, weapon); this.hurt(h, power, feel, side); const w = WEAPONS[weapon];
    if (w.reach) for (const t of [...this.things]) if (t !== h.t && t.alive && !t.held && !t.big) { const q = t.cloth ? V(...t.cloth.middle(), 0.05) : V().copy(t.body.position); if (q.distanceTo(h.p) < w.reach + t.w * 0.3) this.hurt({ t, p: q, part: 0 }, power * 0.5, feel * 0.6, side); }
  }
  hurt(h, power, feel, side = 0) {
    const t = h.t, d = t.def, m = d.mass, pan = this.panAt(h.p); if (!t.alive) return; this.kick(h.p, 0.24 + power * 0.06, power);
    if (t.big) { t.cloth.push(h.p.x, h.p.y, h.p.z, 0.5, rnd(-2, 2), 0.5, -7); play('tapSoft', { gain: 0.6, rate: 0.8, pan }); if (++t.pokes >= 6) { t.cloth.grab(h.p.x, h.p.y, h.p.z); for (const [, k] of t.cloth.line.list) { t.cloth.links[k][3] = 0; t.cloth.broken++; } t.cloth.dirty = t.cloth.halved = true; t.cloth.let(); } else this.on.poke?.(); return; }
    if (t.cloth) { t.hp -= power; t.cloth.push(h.p.x, h.p.y, h.p.z, 0.3, side * -2 + rnd(-1, 1), 1, -3 * power); play('tapSoft', { gain: 0.5, pan }); if (t.hp <= 0 && !t.torn) { const n = 2 + Math.round(feel * 4), a = rnd(0, 3); for (let i = 0; i < n; i++) t.cloth.slash(h.p.x + rnd(-0.05, 0.05), h.p.y + rnd(-0.05, 0.05), a + (i / n) * Math.PI + rnd(-0.2, 0.2), t.h); t.cloth.unpin(); t.pins.clear(); play(d.sound, { gain: 0.95, pan }); this.done(t, h.p, 2 * n, feel); } else t.cloth.hole(h.p.x, h.p.y, 0.028 + power * 0.008); return; }
    if (d.shape === 'ball') { this.loosen(t); t.body.velocity.set(side * -2.4 + rnd(-1, 1), rnd(1, 3), -3 - power * 2); play('crumple', { gain: 0.7, pan }); this.leave(t); return; }
    t.hp -= power; if (t.hp <= 0) return this.shatter(t, h, feel, V(-side * 1.4, 0.2, -1.2));
    if (h.uv) crack(t, h.uv.x, h.uv.y, power); this.loosen(t); const b = t.body; b.velocity.x += (side ? -side : rnd(-0.5, 0.5)) * (power * 0.5) / (m + 0.5); b.velocity.y += (power * 0.42) / (m + 0.6); b.angularVelocity.z += rnd(-1, 1) * power / (m + 0.5); b.angularVelocity.y += rnd(-1, 1) * power / (m + 0.6); t.moved = true;
    play(d.tap || TAP[d.material], { gain: clamp(0.4 + power * 0.18, 0, 1) * (d.tap === 'squeak' ? 0.7 : 1), rate: 1.08 - Math.min(0.25, m * 0.03), pan }); this.stage.jolt(0.05 + power * 0.06 + m * 0.02); this.freeze = Math.max(this.freeze, Math.min(0.03, power * 0.007)); buzz(Math.round(10 + power * 7)); this.fx.burst('chip', h.p, Math.round(3 + power * 3), 1.7, [0.005, 0.014], d.edge); this.fx.dust(h.p, 2, 0.08); if (d.extra === 'sparks' || d.extra === 'keys' || d.extra === 'sheets') this.fx.sparks(h.p, 5); if (d.extra === 'sheets') this.fx.burst('sheet', h.p, 1, 2, [0.09, 0.11]); this.stage.knock(rnd(-0.05, 0.05) * power, 0.02 * power);
  }
  // Pieces on the ground jump when you hit near them
  kick(p, r, power) { for (const s of this.shards) { const d = s.mesh.position.distanceTo(p); if (d < r) { const k = L.nudge(power, d / r); this.wake(s); s.body.velocity.x += ((s.mesh.position.x - p.x) / (d + 0.03)) * 0.5 * k; s.body.velocity.y += 0.55 * k; s.body.angularVelocity.set(rnd(-5, 5), rnd(-5, 5), rnd(-5, 5)); } } }
  // A broken patch of plaster: pale torn edge, dark hole, a few cracks if it was hit hard
  mark(p, r, deep = 0.85) {
    const [x, y] = L.toPhoto(this.scene, p.x, p.y, p.z), TAU = Math.PI * 2; this.stage.mark((g) => {
      if (r > 40) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(20,8,5,${deep})`); q.addColorStop(0.45, `rgba(26,10,6,${deep * 0.7})`); q.addColorStop(1, 'rgba(26,10,6,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); return; }
      const n = r < 8 ? 7 : 13, off = Array.from({ length: n }, () => rnd(0.66, 1.22)), rim = (k, dx, dy, col) => { g.fillStyle = col; g.beginPath(); off.forEach((o, i) => { const a = (i / n) * TAU, d = r * k * o; g[i ? 'lineTo' : 'moveTo'](x + dx + Math.cos(a) * d, y + dy + Math.sin(a) * d * 0.94); }); g.closePath(); g.fill(); };
      if (r > 9) { g.lineCap = 'round'; for (let i = 0, m = 3 + Math.round(r / 9); i < m; i++) { let a = rnd(0, TAU), px = x + Math.cos(a) * r * 0.6, py = y + Math.sin(a) * r * 0.6, w = rnd(0.9, 1.7); for (let q = 0; q < 5; q++) { const s = r * rnd(0.16, 0.42); a += rnd(-0.55, 0.55); g.strokeStyle = 'rgba(24,7,6,.75)'; g.lineWidth = w; g.beginPath(); g.moveTo(px, py); px += Math.cos(a) * s; py += Math.sin(a) * s; g.lineTo(px, py); g.stroke(); w *= 0.72; } } }
      rim(0.92, 0.6, 0.9, 'rgba(176,128,98,.9)'); rim(0.8, 0.2, 0.3, 'rgba(120,76,56,.95)'); rim(0.62, -r * 0.05, -r * 0.07, `rgba(24,9,7,${Math.min(0.96, deep + 0.1)})`);
      g.fillStyle = 'rgba(168,120,92,.75)'; for (let i = 0; i < r / 3.5; i++) { const a = rnd(0, TAU), d = r * rnd(1.05, 1.7), q = rnd(0.5, 1.5); g.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, q, q); }
    });
  }

  // ---------- breaking ----------
  shatter(t, h, feel, push) {
    const d = t.def, m = d.mass, p = h.p, want = L.piecesFor(d.pieces, feel), punch = 0.55 + feel * 1.25, soft = V().copy(t.body.velocity).multiplyScalar(0.16), full = t.parts.reduce((n, q) => n + (q.pane ? 0 : q.n), 0), pan = this.panAt(p); this.leave(t); t.users = 0; t.group.updateWorldMatrix(true, true); let made = 0;
    if (t.id === 'balloon') { made = 4; this.fx.burst('chip', p, 26, 2.4, [0.008, 0.024], '#d2006a', 0.07); } else t.parts.forEach((part, i) => {
      const n = part.pane ? 14 : Math.max(2, Math.round((part.n / full) * want)), hit = h.uv && i === h.part ? [h.uv.x * part.skin.w, (1 - h.uv.y) * part.skin.h] : null, mesh = t.meshes[i];
      for (const s of shards({ ...part, n }, hit, this.rand)) {
        const o = new T.Mesh(s.g, part.mats); o.castShadow = !part.glass; o.receiveShadow = !part.glass; if (part.glass) o.renderOrder = 3; o.position.copy(s.c).applyMatrix4(mesh.matrixWorld); o.quaternion.copy(t.group.quaternion); this.stage.scene.add(o); if (!part.pane) made++; t.users++;
        const b = new C.Body({ mass: 0.05, shape: new C.Box(new C.Vec3(Math.max(0.007, s.size.x * 0.46), Math.max(0.007, s.size.y * 0.46), Math.max(0.007, s.size.z * 0.46))), collisionFilterGroup: SHARD, collisionFilterMask: ROOM | SIDE | FRONT, linearDamping: 0.04, angularDamping: 0.2, sleepSpeedLimit: 0.28, sleepTimeLimit: 0.22 }); b.position.copy(o.position); b.quaternion.copy(o.quaternion);
        const out = o.position.clone().sub(p), r = out.length() + 0.04; out.multiplyScalar((rnd(0.6, 2.3) * punch * (0.1 / (r + 0.1) + 0.55)) / r); b.velocity.set(out.x + push.x * rnd(0.1, 0.6) + soft.x, out.y * 0.8 + rnd(0.3, 1.9) * punch + soft.y * 0.4, Math.abs(out.z) * 0.5 + rnd(0.1, 1.25) * punch); const w = 9 * punch; b.angularVelocity.set(rnd(-w, w), rnd(-w, w), rnd(-w, w)); this.world.addBody(b); this.shards.push({ mesh: o, body: b, t, glass: part.glass, small: s.size.length() < 0.1, rest: false });
      }
    });
    const pos = V().copy(t.body.position); if (t.pop !== undefined) { this.remove(t); play(d.sound, { gain: 1, pan }); if (t.id === 'bomb') this.bang(t, p); if (t.id === 'gullak') { play('coins', { gain: 0.8, delay: 0.05, pan }); this.fx.burst('coin', p, 46, 2.6, [0.02, 0.027], null, 0.09); this.fx.dust(p, 6, 0.13); this.stage.jolt(0.3); } if (t.id === 'balloon') { this.splat(p); this.fx.burst('drop', p, 60, 2.5, [0.006, 0.019], null, 0.08); this.stage.jolt(0.2); } buzz(30); this.done({ ...t, slot: null }, p, made + (d.bonus || 0), t.id === 'bomb' ? 1 : 0.75, d.say); return; }
    this.remove(t); const glassy = d.material === 'glass', bright = glassy || d.material === 'screen' || d.extra === 'pane', col = d.edge, has = (k) => !!d.extra && d.extra.split(' ').includes(k);
    if (bright) this.fx.burst('glint', p, Math.round(26 + 60 * feel), 2.4 * punch, [0.004, 0.015], null, t.w * 0.25); if (!glassy) this.fx.burst('chip', p, Math.round(12 + 34 * feel), 2.2 * punch, [0.004, 0.015], col, t.w * 0.2); this.fx.dust(p, Math.round(4 + feel * 9), 0.13); if (has('springs')) this.fx.burst('spring', pos, 4 + Math.round(feel * 5), 3, [0.022, 0.045]); if (has('keys')) { this.fx.burst('key', pos, 18 + Math.round(feel * 26), 2.9, [0.013, 0.02], null, t.w * 0.3); this.fx.sparks(p, 14); } if (has('sparks')) this.fx.sparks(p, 24); if (has('sheets')) { this.fx.burst('sheet', pos, 8 + Math.round(feel * 10), 3.4, [0.1, 0.13], null, t.w * 0.25); if (d.material !== 'stack') this.fx.sparks(p, 18); } this.inside(has, p, pos, t, feel);
    play(d.sound, { gain: 0.72 + feel * 0.3, rate: 1.1 - feel * 0.14 + rnd(-0.03, 0.03), pan }); play('bits', { gain: 0.25 + feel * 0.25, delay: rnd(0.35, 0.55), pan }); this.stage.jolt(0.18 + feel * 0.55 + m * 0.05); this.freeze = Math.max(this.freeze, 0.025 + feel * 0.05); if (feel > 0.88 && !this.calm) this.slow = 0.42; this.stage.knock(rnd(-1, 1) * (0.2 + feel * 0.8), rnd(-0.3, 0.3) * feel); buzz([Math.round(18 + feel * 40 + m * 4), 18, Math.round(12 + m * 5)]);
    this.done({ ...t, slot: null }, p, made, feel); while (this.shards.length > this.most) this.drop(this.shards.find((s) => s.rest) || this.shards[0]);
  }
  // What was inside it
  inside(has, p, pos, t, feel) {
    const f = this.fx, k = 0.7 + feel * 0.6, many = (n) => Math.round(n * k);
    if (has('confetti')) for (const c of ['#d9a441', '#a3122a', '#e8c37a']) f.burst('flake', pos, many(16), 3, [0.016, 0.034], c, t.w * 0.2);
    if (has('notes')) for (const c of ['#f6e04a', '#f59ac0']) f.burst('flake', pos, 4, 2.6, [0.05, 0.062], c, t.w * 0.3);
    if (has('chai')) { this.splat(p, ['rgba(150,92,48,.92)', 'rgba(214,160,104,.4)'], 0.62); f.burst('wet', p, many(46), 2.4, [0.005, 0.016], '#a8683a', t.w * 0.15); f.burst('chip', pos, 10, 2, [0.014, 0.03], '#d9973f', t.w * 0.2); play('splat', { gain: 0.45, delay: 0.03 }); }
    if (has('ink')) for (const [c, x] of [['20,14,16', -0.36], ['0,140,196', -0.12], ['214,16,110', 0.12], ['236,186,16', 0.36]]) { const q = V(pos.x + x * t.w, pos.y + rnd(-0.08, 0.06), pos.z); this.splat(q, [`rgba(${c},.94)`, 'rgba(255,255,255,.16)'], 0.4); f.burst('wet', q, many(16), 2, [0.005, 0.014], `rgb(${c})`, 0.04); }
    if (has('fluff')) f.burst('fluff', pos, many(46), 1.9, [0.016, 0.042], null, t.w * 0.22);
    if (has('foam')) for (const c of ['#efe6da', '#e8b92e', '#2f78b0', '#c9432c']) f.burst('chip', pos, many(12), 2.1, [0.007, 0.02], c, t.w * 0.3);
    if (has('leaves')) f.burst('leaf', pos, many(22), 1.7, [0.016, 0.034], '#9a6a35', t.w * 0.3);
    if (has('soil')) f.burst('chip', pos, many(60), 1.7, [0.005, 0.016], '#4a2d1b', t.w * 0.18);
    if (has('coins')) { f.burst('coin', pos, 7, 2.4, [0.016, 0.022], null, 0.06); play('coins', { gain: 0.3, delay: 0.1 }); }
    if (has('chips')) f.burst('chip', pos, many(26), 1.9, [0.012, 0.028], '#c98a3a', t.w * 0.2);
    if (has('steam')) f.dust(pos, 10, 0.16, [0.9, 0.8, 0.7], 0.22);
  }
  // Points, combo and a remark
  done(t, p, pieces, feel, own) {
    if (t.cloth) { this.things.find((x) => x.cloth === t.cloth).torn = true; this.leave(t); } this.smashed++; if (t.pop === undefined) { this.tally[t.id] = (this.tally[t.id] || 0) + 1; } if (!this.blast) this.combo = L.addCombo(this.combo, this.time * 1000); const times = (this.blast ? 1 : L.comboTimes(this.combo.count)) * L.levelTimes(this.level); pieces *= times; this.points += pieces; const lv = this.showing ? 1 : L.levelAt(this.points).n;
    const q = p.clone().project(this.stage.cam), say = own ? { level: feel >= 1 ? 3 : 2, text: own[Math.floor(this.rand() * own.length)] } : L.remark(t.id, feel, this.rand, this.said); this.said = say.text; if (!this.showing && !this.blast && this.combo.count > 1) play('note', { gain: 0.2, rate: L.scale(this.combo.count), delay: 0.12 }); this.on.smash?.({ id: t.id, pieces, times, combo: this.combo.count, total: this.points, count: this.smashed, remark: say, x: ((q.x + 1) / 2) * this.view.w, y: ((1 - q.y) / 2) * this.view.h }); if (lv > this.level) { if (this.level < 2) this.surprise = 4; this.level = lv; this.upAt = this.time; this.reload(); this.on.level?.(lv); }
  }
  wake(s) { if (s.rest) { s.rest = false; this.world.addBody(s.body); } s.body.wakeUp(); }
  drop(s) { const i = this.shards.indexOf(s); if (i >= 0) this.shards.splice(i, 1); this.stage.scene.remove(s.mesh); if (!s.rest) this.world.removeBody(s.body); s.mesh.geometry.dispose(); if (s.t && --s.t.users === 0) this.free(s.t); }
  pieces() { return this.shards.length + this.things.filter((t) => t.torn && !t.big).length; }
  mess() { return this.shards.length + this.things.filter((t) => t.torn || t.def.shape === 'ball').length * 4; }

  // What happens when things bump into other things
  bump([t, other, v, at]) {
    if (!t.alive || t.held || !t.body || t.body.type !== C.Body.DYNAMIC && !other.t) return; const p = V().copy(at), d = t.def, o = other.t, fly = t.thrown;
    if (o && o.alive && !o.held && fly && v > 1) { const h = { t: o, p, part: 0 }; this.hurt(h, d.shape === 'ball' ? 0.62 : L.throwHit(d, fly.speed) * 0.9, fly.power * 0.9, 0); }
    if (d.shape === 'ball') { if (v > 0.8) play('crumple', { gain: clamp(v * 0.12, 0.1, 0.7), pan: this.panAt(p) }); t.thrown = null; return; }
    if (fly && v > 0.6) { t.thrown = null; const hit = L.throwHit(d, fly.speed); if (other.room === 'wall' && d.mass > 0.3) { this.mark(p.clone().setZ(0), 12 + d.mass * 5 + fly.power * 12); play('wall', { gain: 0.4 + fly.power * 0.4, pan: this.panAt(p) }); } if (hit >= t.hp) return this.shatter(t, { t, p, part: 0 }, L.intensity(fly.power), V()); t.hp -= hit; }
    if (o || t.body.type !== C.Body.DYNAMIC || v < 0.7) return; const dmg = L.landDamage(d, v * 330); play(d.mass > 1.5 ? 'land' : TAP[d.material], { gain: clamp(v * 0.12 * (0.6 + d.mass * 0.15), 0.05, 0.9), rate: 1.2 - Math.min(0.5, d.mass * 0.08), pan: this.panAt(p) }); if (d.mass > 1.5 && v > 1.5) { this.stage.jolt(0.1 + d.mass * 0.03); this.fx.dust(p, 6, 0.14); }
    if (dmg > 0) { t.hp -= dmg; if (t.hp <= 0) this.shatter(t, { t, p, part: 0 }, 0.35, V()); else crack(t, rnd(0.3, 0.7), rnd(0.1, 0.4), dmg); }
  }

  // ---------- machine gun ----------
  fire(dt) {
    const g = this.gun; if (g.reload > 0) return; const r = L.shoot(g, dt, WEAPONS.gun.gap); Object.assign(g, { left: r.left, wait: r.wait, reload: r.reload });
    for (let i = 0; i < r.shots; i++) { const heat = Math.min(1, this.press.t / 2.5), s = (3 + heat * 13) * (this.view.w < 600 ? 0.8 : 1.2), x = this.aim[0] + rnd(-s, s), y = this.aim[1] + rnd(-s, s), gun = this.tools.gun, m = gun.localToWorld(gun.userData.muzzle.clone()); let h = this.pick(x, y); if (h?.t.def.bulletproof) h = this.pick(x, y, h.t); const w = this.wallAt(x, y), end = h ? h.p : w.p;
      if (h) this.strike(h, 'gun', 0); else { this.mark(w.p, 5.5, 0.95); this.fx.burst('chip', w.p, 3, 1.3, [0.004, 0.009], '#7a3a2a'); this.fx.dust(w.p, 1, 0.07); this.kick(w.p, 0.16, 0.8); } play('shot', { gain: 0.5, rate: rnd(0.94, 1.06), pan: this.pan(x) * 0.4 }); this.fx.glow(m, 0.34, 1, 0.05); this.fx.glow(m, 0.12, 1, 0.07); this.stage.spark(m.clone().setZ(1.5), 2.6); g.kick = 1; this.stage.jolt(0.09 + heat * 0.08); buzz(9);
      this.tracer.position.copy(m).add(end).multiplyScalar(0.5); this.tracer.scale.z = m.distanceTo(end); this.tracer.lookAt(end); this.tracer.material.opacity = 0.9; const e = gun.localToWorld(V(0.07, 0.03, 0)); this.fx.put('shell', { x: e.x, y: e.y, z: Math.min(e.z, this.scene.front) }, [rnd(0.4, 1.9), rnd(1, 2.4), rnd(-0.55, 0.35)], 0.011); if (i === 0 && Math.random() < 0.3) play('shell', { gain: 0.22, delay: 0.4, pan: 0.4 }); this.on.ammo?.(g.left); }
    if (r.started) { play('empty', { gain: 0.6 }); play('reload', { gain: 0.5, rate: 0.8, delay: 0.12 }); this.press.t = 0; }
  }

  // ---------- broom ----------
  // The surfaces, from the top down. y: height. z: where the broom stands on it.
  decks() { const s = this.scene; return [...s.solid.filter((p) => ['top', 'mid', 'bench'].includes(p.id)).map((p) => ({ y: p.y1, x0: p.x0, x1: p.x1, z: Math.min(p.z1 - 0.06, s.front - 0.1) })).sort((a, b) => b.y - a.y), { y: 0, x0: -9, x1: 9, z: s.front * 0.72, floor: true }]; }
  // Which one a finger means: the first surface at or below it on the screen
  under(px, py) {
    const seen = this.decks().map((d) => { const at = (x) => { const q = V(x, d.y, d.z).project(this.stage.cam); return [((q.x + 1) / 2) * this.view.w, ((1 - q.y) / 2) * this.view.h]; }, [a, sy] = at(0), [b] = at(1); return { ...d, sy, x: (px - a) / (b - a) }; });
    return seen.find((d) => py < d.sy + 14) || seen.at(-1);
  }
  // You, dragging it. It stays on the same surface until you clearly move to another.
  brush(p, dt) {
    const [px, py] = this.aim; if (p.py === undefined || Math.abs(py - p.py) > 46) { const d = this.under(px, py); if (d.y !== p.deck) p.bx = undefined; p.deck = d.y; p.py = py; }
    const d = this.under(px, p.py), q = V(d.x, d.y, d.z), from = p.bx ?? q.x, dx = q.x - from; p.bx = q.x; this.broomAt = q; this.broomV = (this.broomV || 0) * 0.7 + (dx / Math.max(dt, 0.004)) * 0.3; if (Math.abs(dx) > 0.0008) { if (this.byHand) this.byHand.swiped = true; this.push(q, from, Math.sign(dx) * clamp(Math.abs(this.broomV) * 1.1, 0.5, 5)); }
  }
  // Everything it passes gathers in front of it, and goes over the edge if you take it that far
  push(q, from, v) {
    const way = Math.sign(v), edge = this.wide(q.y, q.z), last = q.x * way > edge - 0.2, above = this.decks().filter((d) => d.y > q.y + 0.1).at(-1), top = above ? above.y - 0.05 : q.y + 0.8; let n = 0; for (const b of this.shards) { const m = b.mesh.position; if (!L.caught(m.x, from, q.x) || m.y < q.y - 0.12 || (m.y > top && above && m.x > above.x0 && m.x < above.x1) || m.y > q.y + 0.8) continue; this.wake(b); b.body.collisionFilterMask = ROOM | FRONT; if ((b.body.position.x - q.x) * way < 0.05) b.body.position.x = q.x + way * rnd(0.05, 0.2); b.body.velocity.x = last ? way * Math.max(3, Math.abs(v)) : v * rnd(0.85, 1.3); b.body.velocity.y = Math.max(b.body.velocity.y, rnd(0.1, 0.7)); b.body.angularVelocity.set(rnd(-4, 4), rnd(-4, 4), rnd(-6, 6)); n++; }
    for (const t of this.things) if (t.torn && !t.big) { if (t.cloth.sweep(from, q.x, q.y, way)) { if (t.pins.children.length) { t.cloth.unpin(); t.pins.clear(); } n++; } } else if (t.def.shape === 'ball' && !t.held && L.caught(t.body.position.x, from, q.x) && Math.abs(t.body.position.y - q.y) < 0.4) { this.loosen(t); t.body.collisionFilterMask = ROOM; t.body.velocity.set(v * 1.2, 0.6, 0); this.leave(t); n++; }
    this.fx.sweep((from + q.x) / 2, q.y, q.z, 0.3 + Math.abs(q.x - from) / 2, v); if (this.time - (this.swept || 0) > 0.23) { this.swept = this.time; play('broom', { gain: clamp(Math.abs(v) * 0.16, 0.15, 0.6), pan: this.panAt(q) }); this.fx.dust(q, 3, 0.13, [0.5, 0.3, 0.2], 0.24); if (n) buzz(6); }
  }
  // Your turn with the broom. It's done when nothing is left; the last three bits come along by themselves.
  // How far you can see to each side at this height and depth. Things nearer to you leave the screen sooner.
  wide(y, z) { const a = V(0, y, z).project(this.stage.cam).x, b = V(1, y, z).project(this.stage.cam).x - a; return Math.min((1 - a) / b, (1 + a) / b); }
  // Anything out of sight doesn't count as your mess
  trim() { let n = 0; for (const x of [...this.shards]) { const p = x.mesh.position; if (Math.abs(p.x) > this.wide(p.y, p.z) + 0.03) { this.drop(x); n++; } } for (const t of this.things.filter((o) => o.torn && !o.big && o.cloth.gone(this.wide(0.4, 0.4) + 0.02))) { this.remove(t); n++; } return n; }
  sweep(done) { this.trim(); const n = this.pieces(), a = this.sweepPath(); this.auto = null; this.byHand = { done, all: Math.max(1, n), swiped: false, tock: 0 }; if (a) this.broomAt = V(a.x0, a.y, a.z); }
  // One more piece over the edge
  offIt() { const b = this.byHand; if (!b || this.time - b.tock < 0.04) return; b.tock = this.time; play('tick', { gain: 0.24, rate: 0.75 + (1 - this.pieces() / b.all) * 0.9 }); }
  cleaned() { const b = this.byHand; if (!b || this.auto) return; if (this.trim()) this.offIt(); const n = this.pieces(); if (n > 3 || n && !b.swiped) return; for (const x of [...this.shards]) { this.fx.dust(x.mesh.position, 2, 0.08); this.drop(x); } for (const t of this.things.filter((o) => o.torn && !o.big)) this.remove(t); this.fx.clear(); this.byHand = null; this.press = null; b.done?.(); }
  // Where the most mess is, and the stroke that would clear it
  sweepPath() { return this.lanes().sort((a, b) => b.n - a.n)[0]; }
  pathOnScreen() { const a = this.sweepPath(); if (!a) return null; const e = this.wide(a.y, a.z); return [Math.max(a.x0, -e * 0.85), Math.min(a.x1, e * 0.92)].map((x) => { const q = V(x, a.y + 0.05, a.z).project(this.stage.cam); return [((q.x + 1) / 2) * this.view.w, ((1 - q.y) / 2) * this.view.h]; }); }
  // For anyone who'd rather not: the broom does every shelf with a mess on it, then the floor
  tidy(done) { this.auto = { t: 0, pass: -1, was: null, done, rounds: 0, route: this.lanes(true) }; }
  // Where there's still a mess, from the top down. n: how many pieces.
  lanes(all) {
    const [l, r] = this.stage.edge, decks = this.decks(), n = new Map(); const add = (x, y, k) => { const d = decks.find((o) => o.floor || (y > o.y - 0.06 && x > o.x0 - 0.03 && x < o.x1 + 0.03)); n.set(d, (n.get(d) || 0) + k); };
    for (const { mesh: { position: p } } of this.shards) add(p.x, p.y, 1); for (const t of this.things) if (t.torn && !t.big) for (const d of decks) if (t.cloth.lies(d.y - 0.03, d.y + 0.3, d.x0, d.x1)) n.set(d, (n.get(d) || 0) + 2);
    return decks.filter((d) => n.get(d) || (all && d.floor)).map((d) => (d.floor ? { ...d, n: n.get(d) || 0, x0: l - 0.5, x1: r + 0.5 } : { ...d, n: n.get(d), x0: Math.max(d.x0, l) - 0.1, x1: Math.min(d.x1, r) + 0.15 }));
  }
  clean(dt) {
    const a = this.auto; if (this.press) { a.was = null; return; } a.t += dt; const m = L.sweepAt(a.t); if (m.pass !== a.pass) { a.pass = m.pass; a.was = null; if (m.pass === a.route.length && a.rounds++ < 2) a.route.push(...this.lanes()); } const lane = a.route[m.pass];
    if (!lane) { this.auto = null; for (const b of [...this.shards]) this.drop(b); for (const t of this.things.filter((o) => o.torn)) this.remove(t); this.fx.clear(); a.done?.(); return; }
    const x = m.dir > 0 ? lane.x0 + (lane.x1 - lane.x0) * m.k : lane.x1 - (lane.x1 - lane.x0) * m.k, from = a.was ?? x, v = clamp((x - from) / Math.max(dt, 0.004), -5, 5); a.was = x; this.broomV = v; this.broomAt = V(x, lane.y, lane.z); if (Math.abs(v) > 0.05) this.push(this.broomAt, from, v);
  }
  // A clean room catches the light
  sparkle() { const s = this.scene, [l, r] = this.stage.edge; for (let i = 0; i < 16; i++) this.later.push({ t: i * 0.07, go: () => { const p = [...s.solid.filter((q) => ['top', 'mid', 'bench'].includes(q.id)).map((q) => q.y1), 0][i % (this.view.layout === 'tall' ? 4 : 3)] ?? 0; this.fx.glow(V(rnd(l * 0.8, r * 0.8), p + rnd(0.01, 0.05), 0.3), rnd(0.1, 0.24), 1, 0.55); } }); }
  startSweep(done) { this.sweeping = true; this.active = false; this.waiting = []; this.cancel(); this.sweep(done); }

  // ---------- every frame ----------
  step(dt) {
    this.time += dt; const p = this.press; if (this.gun.reload > 0) { const was = this.loading(); Object.assign(this.gun, L.reloading(this.gun, dt)); const now = this.loading() || 1; if (was < 0.72 && now >= 0.72) { play('reload', { gain: 0.9 }); this.stage.jolt(0.12); buzz(18); } if (!this.gun.reload) { this.on.ammo?.(this.gun.left); this.gun.kick = 0.8; } }
    if (this.kind === 'touch' && this.finger) { const want = p && (p.mode === 'none' ? 0 : p.t > 0.13 || p.moved) && p.mode !== 'wait' && p.mode !== 'pull' && p.mode !== 'broom' ? 1 : 0; this.ease += (want - this.ease) * Math.min(1, dt * 14); if (p) this.aim = L.aimAt(...this.finger, 'touch', this.ease); }
    if (p) { p.t += dt; if (p.mode === 'wait' && (p.t * 1000 > L.HOLD_MS || p.moved)) this.lift(p); if (p.mode === 'gun') this.fire(dt); if (p.mode === 'broom') this.brush(p, dt); if (p.mode === 'pull' && this.press) { const t = p.hit.t, z = (t.z || 0) + 0.12 + Math.min(0.24, p.t * 0.5), a = this.at(...this.finger, z), b = this.two && this.at(...this.two, z); t.cloth.pull(a.x, a.y, z, b?.x, b?.y); if (!t.cloth.pinned && t.pins.children.length) t.pins.clear(); } }
    this.stage.step(dt); if (this.freeze > 0) { this.freeze -= dt; return; } if (this.slow > 0) { this.slow -= dt; dt *= 0.32; }
    for (const s of this.swings) { s.t += dt; if (!s.done && s.t >= WEAPONS[s.id].swing) { s.done = true; const h = this.pick(...s.aim, null, 14), power = L.hitPower(s.id, s.c); if (h) this.strike(h, s.id, s.c, s.side); else { const w = this.wallAt(...s.aim); this.kick(w.p, 0.24 + power * 0.07, power); this.mark(w.p, 8 + power * 4); play('wall', { gain: 0.35 + power * 0.12, rate: w.surface === 'wall' ? 1 : 1.3, pan: this.pan(s.aim[0]) }); this.stage.jolt(0.06 + power * 0.07); this.fx.dust(w.p, 4 + Math.round(power * 2), 0.12); this.fx.burst('chip', w.p, 5, 1.4, [0.004, 0.012], '#7a3a2a'); buzz(Math.round(8 + power * 5)); } } } this.swings = this.swings.filter((s) => s.t < WEAPONS[s.id].swing + 0.16);
    if (this.active) for (const w of [...this.waiting]) if ((w.t -= dt) <= 0) { this.waiting.splice(this.waiting.indexOf(w), 1); this.spawn(w.i, w.note); }
    if (this.later.length) { for (const l of this.later) l.t -= dt; const now = this.later.filter((l) => l.t <= 0); this.later = this.later.filter((l) => l.t > 0); for (const l of now) l.go(); }
    // Level 3 opens with it. The room says so first, waits for you to let go and for any surprise to clear, then it comes down.
    if (this.active && !this.big && !this.showing && !this.auto && L.shirtDue(this.level, this.shirted)) { this.called = true; this.soon += dt; if (this.soon > 7 || this.soon > 2.8 && !p && !this.things.some((t) => t.pop !== undefined)) { const g = this.guest; if (g) this.bigGuest(g); else this.bigShirt(); } }
    if (this.auto) this.clean(dt);
    if (this.active && !this.big && !this.showing && !this.auto && this.weapon !== 'broom' && !(this.called && !this.shirted) && this.things.filter((t) => t.pop !== undefined).length < L.surprises(this.level) && (this.surprise -= dt) <= 0) { this.surprise = L.popupWait(POPUP_GAP, this.rand) / L.surprises(this.level); this.popup(); }
    if (p?.mode === 'hold' && p.hit.t.alive) this.carry(p, dt); this.world.step(1 / 90, dt, 5); const q = this.queue; this.queue = []; for (const e of q) this.bump(e);
    for (const t of [...this.things]) {
      if (t.flight) { this.soar(t, dt); if (this.things.includes(t)) this.pose(t); continue; }
      if (t.toy) { if (t.step(dt)) this.remove(t); else if (this.active && t.big && t.quiet > 4.2 && this.time - (t.spoke ?? 0) > 4.2) { t.vz += rnd(-1, 1) * 1.6; play('squeak', { gain: 0.3 }); this.speak(t); } continue; }
      if (t.big) { this.lower(t, dt); if (t.torn && t.cloth.middle()[1] < -1.2) { this.remove(t); continue; } }
      if (t.cloth) { const n = Math.min(3, Math.max(1, Math.round(dt * 90))); let tore = 0; for (let i = 0; i < n; i++) tore += t.cloth.step(dt / n); if (tore > 1 && this.time - (t.cry || 0) > 0.13) { t.cry = this.time; play(t.def.sound, { gain: 0.45 + Math.min(0.45, tore * 0.04), rate: rnd(0.9, 1.25), pan: this.panAt({ x: t.cloth.middle()[0] }) }); buzz(9); this.stage.jolt(0.03); } if (!t.torn && t.cloth.torn() >= 1) { const [x, y] = t.cloth.middle(), fast = clamp(1.25 - (p?.t || 0.6) * 0.75, 0.15, 1); if (t.big) { this.big = null; this.on.shirt?.(false); play('cloth', { gain: 1, rate: 0.62 }); this.stage.jolt(0.7); this.stage.knock(rnd(-0.8, 0.8), 0.3); buzz([40, 20, 70]); this.fx.burst('chip', V(x, y, t.z), 40, 2, [0.005, 0.012], t.def.edge, 0.5); this.done(t, V(x, y, t.z), 11 + SHIRT.bonus, 1, SHIRT.say); } else this.done(t, V(x, y, 0.1), Math.round(4 + fast * 7), fast); this.fx.burst(t.cloth.paper ? 'chip' : 'chip', V(x, y, 0.2), 16, 1.1, [0.003, 0.007], t.def.edge, 0.12); } if (t.torn && t.pins && !t.cloth.held && (t.since = (t.since || 0) + dt) > 0.5) { t.cloth.unpin(); t.pins.clear(); } t.cloth.draw(); if (t.torn && !t.big && t.cloth.gone(this.stage.edge[1] + 0.1)) this.remove(t); continue; }
      if (t.fall > 0) { t.fall -= dt * 1.9; if (t.fall <= 0) { t.fall = 0; play(TAP[t.def.material] || 'land', { gain: 0.16, rate: 1.1, pan: this.panAt(t.body.position) }); this.fx.dust(V(t.body.position.x, t.body.position.y - t.h / 2, t.body.position.z + 0.05), 2, 0.07); } }
      this.pose(t); if (t.pop !== undefined) { this.dangle(t, dt); if (!t.alive) continue; }
      if (t.moved && t.slot !== null && t.body.sleepState === C.Body.SLEEPING && Math.hypot(t.body.position.x - t.home[0], t.body.position.y - t.home[1]) > 0.35) this.leave(t); if (Math.abs(t.body.position.x) > this.stage.edge[1] + 0.5 || t.body.position.y < -1) { this.leave(t); this.remove(t); }
    }
    const balls = this.things.filter((t) => t.def.shape === 'ball' && t.slot === null); if (balls.length > 5) this.remove(balls[0]); const rags = this.things.filter((t) => t.torn && !t.big); if (rags.length > 5) this.remove(rags[0]);
    if (this.byHand) this.cleaned(); const over = this.stage.edge[1] + (this.byHand || this.auto ? 0.06 : 0.35);
    for (const s of [...this.shards]) { if (s.rest) continue; s.mesh.position.copy(s.body.position); s.mesh.quaternion.copy(s.body.quaternion); if (Math.abs(s.body.position.x) > over || s.body.position.y < -0.5) { this.drop(s); this.offIt(); } else if (s.body.sleepState === C.Body.SLEEPING) { s.rest = true; this.world.removeBody(s.body); } }
    this.fx.step(dt); this.tracer.material.opacity *= Math.exp(-dt * 40);
  }
  hold() { const p = this.press; if (!p) return 0; return p.mode === 'wait' || p.mode === 'hold' || WEAPONS[p.mode]?.swing ? L.chargeFrom(p.t * 1000) : 0; }
  draw() {
    const p = this.press, w = this.weapon, back = (id, aim, b, side) => { const g = this.tools[id], d = WEAPONS[id], h = this.pick(...aim) || this.wallAt(...aim), len = g.userData.len, q = (k) => qa.setFromEuler(eu.set(-0.62 + k * 0.62, 0, side * (0.42 - k * 0.6))), head = V((id === 'hammer' ? -0.4 * g.userData.wide : 0) * side, len * d.head, 0).applyQuaternion(q(0)); g.position.copy(h.p).sub(head); g.position.x += b * 0.06 * side; g.position.z = Math.max(0.5, g.position.z) + b * 0.1; g.position.y += b * 0.07; g.quaternion.copy(q(b)); g.scale.set(side, 1, 1); g.visible = true; };
    for (const g of Object.values(this.tools)) g.visible = false; const live = this.active && this.aim;
    if (this.swings.length) for (const s of this.swings) { const t = s.t / WEAPONS[s.id].swing; back(s.id, s.aim, t < 1 ? (1 - t ** 3) * (0.8 + 0.9 * s.c) : Math.min(0.6, (t - 1) * 0.5), s.side); } else if (live && WEAPONS[w]?.swing && (p || this.kind === 'mouse')) { const c = p ? L.chargeFrom(p.t * 1000) : 0, j = this.calm ? 0 : c * 2.5; back(w, [this.aim[0] + rnd(-j, j), this.aim[1] + rnd(-j, j)], 0.8 + 0.9 * c, this.side(this.aim[0])); }
    if (w === 'broom' || this.sweeping) { const g = this.tools.broom; if (!p && !this.auto) { if (this.aim && this.kind === 'mouse') { const d = this.under(...this.aim); this.broomAt = V(d.x, d.y, d.z); } else this.broomAt ||= V(0, 0, this.scene.front * 0.72); this.broomV = (this.broomV || 0) * 0.86; } if (this.broomAt) { g.visible = true; g.position.copy(this.broomAt); g.rotation.set(0.72, 0, clamp(-(this.broomV || 0) * 0.09, -0.4, 0.4)); g.scale.setScalar(1); } }
    if (w === 'gun' && this.active) { const g = this.tools.gun, v = this.view, c = this.scene.cam, z = 3.05, k = L.metres(this.scene, z), size = clamp(((v.right - v.left) * k) / 0.62, 0.95, 1.15), aim = this.aim || [v.w / 2, v.h * 0.42], h = this.at(...aim, 0.15); this.gun.kick *= 0.82; const [x, y] = L.toWorld(this.scene, (v.left + v.right) / 2 + (aim[0] / v.w - 0.5) * (v.right - v.left) * 0.22, v.bottom, z); g.visible = true; g.scale.setScalar(size * 0.8); g.position.set(x, y + 0.045 * size, z + this.gun.kick * 0.035); g.lookAt(h); g.rotateY(Math.PI); g.rotateX(this.gun.kick * 0.035 + rnd(-1, 1) * this.gun.kick * 0.006);
      // Reloading: it tips over, the empty drum drops away and a full one slides in
      const q = this.loading(), up = L.ease(clamp(q / 0.2, 0, 1)) * (1 - L.ease(clamp((q - 0.8) / 0.2, 0, 1))), off = q < 0.5 ? L.ease(clamp((q - 0.12) / 0.26, 0, 1)) : 1 - L.ease(clamp((q - 0.5) / 0.22, 0, 1)), d = g.userData.drum; d.position.set(-off * 0.1, -off * 0.62, 0); d.rotation.z = off * 1.4; d.visible = !(q > 0.42 && q < 0.5); if (q) { g.position.y += up * 0.1 * size; g.rotateZ(up * 0.42); g.rotateX(up * 0.2); } }
    this.stage.draw();
  }
  // Little pictures of the tools for the tray
  icon(id) { const g = makeGun(), s = new T.Scene(), c = new T.PerspectiveCamera(19, 1, 0.1, 10); s.add(g, new T.HemisphereLight('#ffd9b0', '#7a2a1a', 3.4)); const l = new T.DirectionalLight('#ffd2a0', 5); l.position.set(1, 2, 1.4); s.add(l); g.rotation.set(0.12, 2.0, 0.5); g.position.set(-0.13, 0.16, -2.95); const r = new T.WebGLRenderer({ alpha: true, antialias: true }); r.setSize(180, 180, false); r.toneMapping = T.ACESFilmicToneMapping; s.environment = shine(r); r.render(s, c); const o = canvas(180, 180); o.getContext('2d').drawImage(r.domElement, 0, 0); r.dispose(); r.forceContextLoss(); return o; }
}
