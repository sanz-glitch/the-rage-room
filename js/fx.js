// The small stuff: chips, keys, springs, shells, paper sheets, sparks, dust and smoke.
import * as T from '../vendor/three.min.js';
import * as L from './logic.js';
import { canvas, texture } from './shapes.js';
const rnd = (a, b) => a + (b - a) * Math.random(), TAU = Math.PI * 2, M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), E = new T.Euler(), C = new T.Color();

function lined() { const c = canvas(64, 88), g = c.getContext('2d'); g.fillStyle = '#efe0cb'; g.fillRect(0, 0, 64, 88); g.fillStyle = 'rgba(70,40,34,.42)'; for (let i = 0; i < 9; i++) g.fillRect(9, 12 + i * 7.6, i % 4 === 3 ? 28 : 46, 1.8); return texture(c); }
const std = (o) => new T.MeshStandardMaterial(o);
const KINDS = {
  chip: { n: 620, geo: () => new T.TetrahedronGeometry(1, 0).scale(1, 0.45, 0.9), mat: () => std({ roughness: 0.4 }), bounce: 0.34 },
  glint: { n: 360, geo: () => new T.TetrahedronGeometry(1, 0).scale(1, 0.3, 0.8), mat: () => new T.MeshPhysicalMaterial({ color: '#ffe8d2', roughness: 0.05, transparent: true, opacity: 0.55, envMapIntensity: 3 }), bounce: 0.38 },
  key: { n: 90, geo: () => new T.BoxGeometry(1, 0.45, 1), mat: () => std({ color: '#33231c', roughness: 0.6 }), bounce: 0.4 },
  spring: { n: 26, geo: () => { const p = []; for (let i = 0; i <= 90; i++) p.push(new T.Vector3(Math.cos(i * 0.42) * 0.32, (i / 90 - 0.5) * 2, Math.sin(i * 0.42) * 0.32)); return new T.TubeGeometry(new T.CatmullRomCurve3(p), 90, 0.05, 5); }, mat: () => std({ color: '#d39a4d', roughness: 0.3, metalness: 0.85 }), bounce: 0.55 },
  shell: { n: 110, geo: () => new T.CylinderGeometry(0.5, 0.5, 2.6, 9), mat: () => std({ color: '#e0a64a', roughness: 0.25, metalness: 0.9 }), bounce: 0.45, lie: true },
  coin: { n: 80, geo: () => new T.CylinderGeometry(1, 1, 0.16, 18), mat: () => std({ color: '#f0b445', roughness: 0.25, metalness: 0.92 }), bounce: 0.5 },
  drop: { n: 90, geo: () => new T.SphereGeometry(1, 8, 6), mat: () => std({ color: '#c4005f', roughness: 0.2 }), bounce: 0 },
  fluff: { n: 90, geo: () => new T.IcosahedronGeometry(1, 1), mat: () => std({ color: '#f3e8d8', roughness: 1 }), bounce: 0, air: 2.4 },
  leaf: { n: 70, geo: () => new T.CircleGeometry(1, 5).scale(0.5, 1, 1), mat: () => std({ roughness: 0.95, side: T.DoubleSide }), bounce: 0, air: 3, tint: true },
  flake: { n: 120, geo: () => new T.PlaneGeometry(1, 0.62), mat: () => std({ roughness: 0.45, side: T.DoubleSide }), bounce: 0, air: 2.6, tint: true },
  wet: { n: 130, geo: () => new T.SphereGeometry(1, 8, 6), mat: () => std({ roughness: 0.14 }), bounce: 0, tint: true },
  sheet: { n: 60, geo: () => new T.PlaneGeometry(0.72, 1), mat: () => std({ map: lined(), roughness: 0.95, side: T.DoubleSide }), bounce: 0, air: 3.4 },
};
export class Fx {
  constructor(stage) {
    this.stage = stage; this.k = {};
    for (const [id, d] of Object.entries(KINDS)) { const m = new T.InstancedMesh(d.geo(), d.mat(), d.n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = id !== 'glint'; m.receiveShadow = true; m.count = 0; if (id === 'chip' || d.tint) for (let i = 0; i < d.n; i++) m.setColorAt(i, C.set('#fff')); stage.scene.add(m); this.k[id] = { m, d, list: [], next: 0 }; }
    this.soft = this.points(150, T.NormalBlending, 'gl_FragColor = vec4(vCol, vA * pow(max(0.0, 1.0 - d), 1.6));'); this.hot = this.points(170, T.AdditiveBlending, 'gl_FragColor = vec4(vCol, vA * pow(max(0.0, 1.0 - d), 2.2) * 1.8);');
  }
  points(n, blending, frag) {
    const g = new T.BufferGeometry(); for (const [k, s] of [['position', 3], ['col', 3], ['size', 1], ['a', 1]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * s), s).setUsage(T.DynamicDrawUsage));
    const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending, toneMapped: false, uniforms: { px: { value: 800 } }, vertexShader: 'attribute vec3 col; attribute float size, a; uniform float px; varying vec3 vCol; varying float vA; void main() { vCol = col; vA = a; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * px / -p.z; gl_Position = projectionMatrix * p; }', fragmentShader: `varying vec3 vCol; varying float vA; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; ${frag} }` })); m.frustumCulled = false; m.renderOrder = 5; this.stage.scene.add(m); return { m, g, n, list: [] };
  }
  put(kind, p, v, s, col) { const k = this.k[kind], i = k.next; k.next = (i + 1) % k.d.n; k.m.count = Math.max(k.m.count, i + 1); k.list[i] = { x: p.x, y: p.y, z: p.z, vx: v[0], vy: v[1], vz: v[2], rx: rnd(0, TAU), ry: rnd(0, TAU), rz: rnd(0, TAU), wx: rnd(-14, 14), wz: rnd(-14, 14), s, live: true, w: rnd(0, TAU) }; k.m.setMatrixAt(i, M.compose(P.set(p.x, p.y, p.z), Q.identity(), S.setScalar(s))); k.m.instanceMatrix.needsUpdate = true; if (col) { k.m.setColorAt(i, C.set(col).multiplyScalar(rnd(0.5, 1))); k.m.instanceColor.needsUpdate = true; } }
  burst(kind, p, n, speed, [a, b], col, spread = 0.05) { for (let i = 0; i < n; i++) { const t = rnd(0, TAU), u = rnd(-0.6, 1), s = rnd(0.2, 1) * speed; this.put(kind, { x: p.x + rnd(-spread, spread), y: p.y + rnd(-spread, spread), z: Math.max(0.03, p.z + rnd(-0.02, 0.06)) }, [Math.cos(t) * s, u * s + 0.6, Math.abs(Math.sin(t)) * s * 0.55], rnd(a, b), col); } }
  dust(p, n, size = 0.1, col = [0.62, 0.3, 0.18], a = 0.3) { for (let i = 0; i < n; i++) this.soft.list.push({ x: p.x + rnd(-0.06, 0.06), y: p.y + rnd(-0.06, 0.06), z: p.z + rnd(0.02, 0.1), vx: rnd(-0.3, 0.3), vy: rnd(-0.12, 0.32), vz: rnd(0, 0.35), s: rnd(0.6, 1.4) * size, g: size * 1.6, a, col, t: 0, life: rnd(0.6, 1.8) }); if (this.soft.list.length > this.soft.n) this.soft.list.splice(0, this.soft.list.length - this.soft.n); }
  sparks(p, n, speed = 3) { for (let i = 0; i < n; i++) { const t = rnd(0, TAU), s = rnd(0.3, 1) * speed; this.hot.list.push({ x: p.x, y: p.y, z: p.z + 0.03, vx: Math.cos(t) * s, vy: Math.sin(t) * s + 0.8, vz: rnd(0, 0.6) * s, s: rnd(0.012, 0.034), a: 1, col: [1, rnd(0.5, 0.85), 0.28], t: 0, life: rnd(0.15, 0.55), fall: 1 }); } if (this.hot.list.length > this.hot.n) this.hot.list.splice(0, this.hot.list.length - this.hot.n); this.stage.spark(new T.Vector3(p.x, p.y, p.z + 0.2), 0.9 + n * 0.05); }
  glow(p, s, a, life) { this.hot.list.push({ x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, s, a, col: [1, 0.72, 0.36], t: 0, life }); }
  sweep(x, y, z, r, dx) { for (const { list, m } of Object.values(this.k)) list.forEach((b) => { if (b && Math.abs(b.x - x) < r && Math.abs(b.y - y) < r * 1.2) { b.live = true; b.vx = dx * rnd(0.7, 1.4); b.vy = rnd(0.2, 0.9); b.swept = true; } }); }
  clear() { for (const k of Object.values(this.k)) { k.list.length = 0; k.next = k.m.count = 0; } this.soft.list.length = this.hot.list.length = 0; }
  step(dt) {
    const sc = this.stage.s, [l, r] = this.stage.edge;
    for (const { m, d, list } of Object.values(this.k)) { let dirty = false; for (let i = 0; i < list.length; i++) { const b = list[i]; if (!b || !b.live) continue; dirty = true; const was = b.y; b.vy -= 9.8 * dt; if (d.air) { b.vy *= Math.exp(-dt * d.air * 1.6); b.vx *= Math.exp(-dt * 1.4); b.vz *= Math.exp(-dt * 1.6); b.w += dt * 6; b.x += Math.sin(b.w) * 0.28 * dt; } b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rx += b.wx * dt; b.rz += b.wz * dt; if (b.z < 0.02) { b.z = 0.02; b.vz = Math.abs(b.vz) * 0.3; } if (b.z > sc.front + 0.02) { b.z = sc.front + 0.02; b.vz *= -0.2; } if (!b.swept) { if (b.x < l + 0.05) { b.x = l + 0.05; b.vx *= -0.4; } if (b.x > r - 0.05) { b.x = r - 0.05; b.vx *= -0.4; } }
      const f = L.groundAt(sc, b.x, b.z, was) + b.s * 0.25; if (b.y < f && b.vy < 0) { b.y = f; if (-b.vy * d.bounce > 0.35) { b.vy *= -d.bounce; b.vx *= 0.6; b.vz *= 0.6; b.wx *= 0.6; b.wz *= 0.6; } else { b.vy = 0; b.vx *= 0.55; b.vz *= 0.5; b.rx = d.air ? -Math.PI / 2 : d.lie ? Math.PI / 2 : Math.round(b.rx / Math.PI) * Math.PI; b.rz *= d.air || d.lie ? 1 : 0.2; if (d.air || d.lie) b.ry = 0; if (Math.abs(b.vx) + Math.abs(b.vz) < 0.05) b.live = false; } }
      if (b.swept && Math.abs(b.x) > 3.4) { b.s = 0; b.live = false; } m.setMatrixAt(i, M.compose(P.set(b.x, b.y, b.z), Q.setFromEuler(E.set(b.rx, b.ry, b.rz)), S.setScalar(b.s))); } if (dirty) m.instanceMatrix.needsUpdate = true; }
    for (const q of [this.soft, this.hot]) { q.list = q.list.filter((b) => (b.t += dt) < b.life); const g = q.g.attributes; q.list.forEach((b, i) => { b.vy -= (b.fall ? 6 : 0) * dt; if (!b.fall) { b.vx *= Math.exp(-dt * 2.2); b.vy *= Math.exp(-dt * 2); b.vz *= Math.exp(-dt * 2.2); b.s += (b.g || 0) * dt; } b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const t = b.t / b.life; g.position.setXYZ(i, b.x, b.y, b.z); g.col.setXYZ(i, ...b.col); g.size.setX(i, b.s); g.a.setX(i, b.a * (1 - t) * (b.fall ? 1 : Math.min(1, t * 9 + (b.g ? 0 : 1))) * (q === this.soft ? this.stage.level : 1)); }); q.g.setDrawRange(0, q.list.length); for (const k in g) g[k].needsUpdate = true; q.m.material.uniforms.px.value = this.stage.s.cam.f * this.stage.view.scale * this.stage.dpr; }
  }
}
