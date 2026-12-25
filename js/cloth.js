// Cloth and paper that hang from pins, sway, and tear where you pull.
import * as T from '../vendor/three.min.js';
import * as L from './logic.js';

export class Cloth {
  constructor({ paint, tex, w, h, x, y, z, paper, pins, scene, big }) {
    Object.assign(this, { w, h, big, paper, scene, paint, tex, broken: 0, alive: true, held: null, still: 0 });
    const nx = (this.nx = big ? 27 : paper ? 15 : 19), ny = (this.ny = Math.max(12, Math.round((nx * h) / w))), n = nx * ny;
    this.p = new Float32Array(n * 3); this.o = new Float32Array(n * 3); this.pin = new Uint8Array(n); this.on = new Uint8Array(n); this.floor = new Float32Array(n);
    const c = document.createElement('canvas'); c.width = nx; c.height = ny; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(paint, 0, 0, nx, ny); const a = g.getImageData(0, 0, nx, ny).data, uv = new Float32Array(n * 2);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, edge = i === 0 || j === 0 || i === nx - 1 || j === ny - 1, u = (i + (edge ? 0 : (Math.random() - 0.5) * 0.62)) / (nx - 1), v = (j + (edge ? 0 : (Math.random() - 0.5) * 0.62)) / (ny - 1);
      uv[k * 2] = u; uv[k * 2 + 1] = 1 - v; this.on[k] = a[k * 4 + 3] > 70 ? 1 : 0;
      this.p[k * 3] = x + (u - 0.5) * w; this.p[k * 3 + 1] = y + (0.5 - v) * h; this.p[k * 3 + 2] = z + Math.random() * 0.004;
    }
    this.o.set(this.p); this.links = []; const id = new Map(), link = (a0, b0) => { const [m, q] = a0 < b0 ? [a0, b0] : [b0, a0], key = m * 9999 + q; if (!id.has(key)) { const d = this.dist(m, q); id.set(key, this.links.length); this.links.push([m, q, d, 1]); } return id.get(key); };
    this.tris = [];
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const q = j * nx + i, r = q + 1, s = q + nx, t = s + 1; if (this.on[q] + this.on[r] + this.on[s] + this.on[t] < 2) continue; for (const [d, e, f] of (i + j) % 2 ? [[q, s, r], [r, s, t]] : [[q, s, t], [q, t, r]]) this.tris.push([d, e, f, link(d, e), link(e, f), link(f, d), 1]); }
    this.bend = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; for (const s of [i < nx - 2 && 1, j < ny - 2 && nx]) if (s && id.has(k * 9999 + k + s) && id.has((k + s) * 9999 + k + 2 * s)) this.bend.push([k, k + 2 * s, this.dist(k, k + 2 * s), id.get(k * 9999 + k + s), id.get((k + s) * 9999 + k + 2 * s)]); }
    this.used = new Uint8Array(n); for (const t of this.tris) for (let q = 0; q < 3; q++) this.used[t[q]] = 1;
    for (const [u, v] of pins) this.pin[this.nearest(x + (u - 0.5) * w, y + (0.5 - v) * h, z)] = 1;
    this.pinned = pins.length;
    const geo = (this.geo = new T.BufferGeometry()); geo.setAttribute('position', new T.BufferAttribute(this.p, 3).setUsage(T.DynamicDrawUsage)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); this.index();
    this.mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ map: tex, roughness: paper ? 0.9 : 0.96, side: T.DoubleSide, alphaTest: 0.5 })); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.userData.cloth = this;
  }
  dist(a, b) { const p = this.p; return Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]); }
  nearest(x, y, z) { let m = 0, d = 1e9; for (let i = 0; i < this.used.length; i++) if (this.used[i]) { const q = (this.p[i * 3] - x) ** 2 + (this.p[i * 3 + 1] - y) ** 2 + (this.p[i * 3 + 2] - z) ** 2; if (q < d) { d = q; m = i; } } return m; }
  index() { const a = []; for (const t of this.tris) if (t[6]) a.push(t[0], t[1], t[2]); this.geo.setIndex(a); this.geo.computeVertexNormals(); this.geo.computeBoundingSphere(); }
  // A hand takes hold of the threads around a point
  hand(x, y, z, r) { const m = this.nearest(x, y, z), list = []; for (let i = 0; i < this.used.length; i++) if (this.used[i] && this.dist(i, m) < r) list.push([i, this.p[i * 3] - x, this.p[i * 3 + 1] - y]); this.still = 0; return { list, x, y, z }; }
  // Two hands, one on each side. Pull them apart and it tears between them.
  grab(x, y, z) {
    const [cx] = this.middle(), side = x < cx ? -1 : 1, reach = this.w * 0.3, near = Math.max(Math.abs(x - cx), reach) * side, r = this.w * (this.torn() >= 1 ? 0.1 : 0.17); this.held = [this.hand(cx + near, y, z, r)]; if (this.torn() < 1) { this.held.push(this.hand(cx - near, y, z, r)); this.seam(); }
    this.from = [x, y, near, cx]; return this;
  }
  // The ragged line it will tear along, from the top down
  seam() {
    const [a, b] = this.held, mx = (a.x + b.x) / 2, list = [], wob = Array.from({ length: 12 }, () => (Math.random() - 0.5) * this.w * 0.14), top = Math.max(...Array.from(this.used, (u, i) => (u ? this.p[i * 3 + 1] : -9))), at = (y) => { const t = Math.min(10.999, Math.max(0, ((top - y) / this.h) * 11)), k = t | 0; return mx + wob[k] + (wob[k + 1] - wob[k]) * (t - k); };
    this.links.forEach((l, k) => { if (!l[3]) return; const i = l[0] * 3, j = l[1] * 3, ya = this.p[i + 1], yb = this.p[j + 1]; if ((this.p[i] - at(ya)) * (this.p[j] - at(yb)) < 0) list.push([top - (ya + yb) / 2, k]); }); list.sort((p, q) => p[0] - q[0]); this.line = { list, done: 0 }; this.gap0 = Math.abs(a.x - b.x);
  }
  // Move the first hand, and the second one if there's only one finger
  pull(x, y, z, x2, y2) {
    if (!this.held) return; const [a, b] = this.held, [fx, fy, near, cx] = this.from, dx = x - fx, dy = y - fy; a.x = cx + near + dx; a.y = fy + dy; a.z = z; if (b) { b.x = x2 === undefined ? cx - near - dx * 0.8 : x2; b.y = y2 === undefined ? fy + dy * 0.15 : y2; b.z = z; if (this.pinned && (Math.abs(dx) > 0.03 || Math.abs(dy) > 0.05 || x2 !== undefined)) this.unpin(); } this.still = 0;
  }
  let() { this.held = null; this.line = null; }
  // Rip a line of threads through a point
  slash(x, y, angle, len) { let n = 0; const dx = Math.cos(angle), dy = Math.sin(angle); for (const l of this.links) if (l[3]) { const p = this.p, ax = p[l[0] * 3] - x, ay = p[l[0] * 3 + 1] - y, bx = p[l[1] * 3] - x, by = p[l[1] * 3 + 1] - y, sa = ax * dy - ay * dx, sb = bx * dy - by * dx, t = ((ax + bx) * dx + (ay + by) * dy) / 2; if (sa * sb < 0 && Math.abs(t) < len) { l[3] = 0; n++; } } this.broken += n; this.dirty = true; return n; }
  hole(x, y, r) { let n = 0; for (const l of this.links) if (l[3]) { const mx = (this.p[l[0] * 3] + this.p[l[1] * 3]) / 2 - x, my = (this.p[l[0] * 3 + 1] + this.p[l[1] * 3 + 1]) / 2 - y; if (mx * mx + my * my < r * r) { l[3] = 0; n++; } } this.broken += n; this.dirty = true; return n; }
  push(x, y, z, r, vx, vy, vz) { for (let i = 0; i < this.used.length; i++) { const d = Math.hypot(this.p[i * 3] - x, this.p[i * 3 + 1] - y, this.p[i * 3 + 2] - z); if (d < r) { const k = (1 - d / r) * 0.011; this.o[i * 3] -= vx * k; this.o[i * 3 + 1] -= vy * k; this.o[i * 3 + 2] -= vz * k; } } this.still = 0; }
  // Carry the whole thing along
  shift(dx, dy) { for (let k = 0; k < this.p.length; k += 3) { this.p[k] += dx; this.o[k] += dx; this.p[k + 1] += dy; this.o[k + 1] += dy; } this.still = 0; this.fresh = true; }
  // Any scrap of it lying in this space?
  lies(y0, y1, x0 = -9, x1 = 9) { for (let i = 0; i < this.used.length; i++) if (this.used[i]) { const x = this.p[i * 3], y = this.p[i * 3 + 1]; if (y > y0 && y < y1 && x > x0 && x < x1) return true; } return false; }
  // The broom takes along every scrap it passes. Says how many threads it caught.
  sweep(from, x, y, way) { let n = 0; for (let i = 0; i < this.used.length; i++) if (this.used[i] && Math.abs(this.p[i * 3 + 1] - y - 0.06) < 0.4 && L.caught(this.p[i * 3], from, x, 0.3) && (this.p[i * 3] - x) * way < 0.1) { const d = x + way * (0.14 + (i % 5) * 0.03) - this.p[i * 3]; this.p[i * 3] += d; this.o[i * 3] += d; this.o[i * 3 + 1] -= 0.0015; this.o[i * 3 + 2] -= 0.003; n++; } if (n) this.still = 0; return n; }
  gone(edge) { for (let i = 0; i < this.used.length; i++) if (this.used[i] && Math.abs(this.p[i * 3]) < edge) return false; return true; }
  unpin() { this.pin.fill(0); this.pinned = 0; this.still = 0; }
  // How torn it is: 1 means properly ripped
  torn() { return this.halved ? 1 : Math.min(1, this.broken / (Math.max(this.nx, this.ny) * 2.4)); }
  middle() { let x = 0, y = 0, n = 0; for (let i = 0; i < this.used.length; i++) if (this.used[i]) { x += this.p[i * 3]; y += this.p[i * 3 + 1]; n++; } return [x / n, y / n]; }
  step(dt) {
    if (this.still > 1.2 && !this.held) return 0;
    const { p, o, used, pin, scene } = this, n = used.length, g = -9.8 * dt * dt, drag = this.pinned ? 0.982 : this.paper ? 0.955 : 0.965; let moved = 0, tore = 0;
    for (let i = 0; i < n; i++) if (used[i] && !pin[i]) for (let a = 0; a < 3; a++) { const k = i * 3 + a, v = (p[k] - o[k]) * drag; o[k] = p[k]; p[k] += v + (a === 1 ? g * (this.pinned ? 0.7 : this.paper ? 0.42 : 0.62) : 0); }
    const pair = this.held?.length === 2; if (pair && this.line.done < this.line.list.length) { const gap = Math.abs(this.held[0].x - this.held[1].x) / this.gap0, want = Math.floor(L.clamp((gap - (this.paper ? 1.03 : this.big ? 1.06 : 1.16)) / (this.paper ? 0.7 : this.big ? 0.36 : 1.0), 0, 1) * this.line.list.length + 0.001); while (this.line.done < want) { const l = this.links[this.line.list[this.line.done++][1]]; if (l[3]) { l[3] = 0; this.broken++; tore++; this.dirty = true; } } if (this.line.done >= this.line.list.length) this.halved = true; }
    const limit = pair ? 9 : this.paper ? 1.16 : 1.38, times = this.paper ? 9 : 6;
    for (let q = 0; q < times; q++) {
      if (this.held) for (const c of this.held) for (const [i, dx, dy] of c.list) { p[i * 3] = c.x + dx; p[i * 3 + 1] = c.y + dy; p[i * 3 + 2] = c.z; }
      for (const l of this.links) if (l[3]) {
        const a = l[0] * 3, b = l[1] * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6;
        if (q === times - 1 && this.held && d > l[2] * limit) { l[3] = 0; this.broken++; tore++; this.dirty = true; continue; }
        const wa = pin[l[0]] ? 0 : 1, wb = pin[l[1]] ? 0 : 1, s = wa + wb; if (!s) continue; const f = ((d - l[2]) / d / s) * (this.paper ? 0.98 : d > l[2] ? 0.9 : 0.4); p[a] += x * f * wa; p[a + 1] += y * f * wa; p[a + 2] += z * f * wa; p[b] -= x * f * wb; p[b + 1] -= y * f * wb; p[b + 2] -= z * f * wb;
      }
    }
    const stiff = this.paper ? 0.95 : 0.16; for (let q = 0; q < (this.paper ? 3 : 1); q++) for (const b of this.bend) if (this.links[b[3]][3] && this.links[b[4]][3]) { const a = b[0] * 3, c = b[1] * 3, x = p[c] - p[a], y = p[c + 1] - p[a + 1], z = p[c + 2] - p[a + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6, wa = pin[b[0]] ? 0 : 1, wb = pin[b[1]] ? 0 : 1, s = wa + wb; if (!s) continue; const f = ((d - b[2]) / d / s) * stiff; p[a] += x * f * wa; p[a + 1] += y * f * wa; p[a + 2] += z * f * wa; p[c] -= x * f * wb; p[c + 1] -= y * f * wb; p[c + 2] -= z * f * wb; }
    for (let i = 0; i < n; i++) if (used[i]) {
      const k = i * 3; if (p[k + 2] < 0.008) p[k + 2] = 0.008; const y = this.big ? -9 : L.groundAt(scene, p[k], p[k + 2], Math.max(o[k + 1], p[k + 1]) + 0.03) + 0.006;
      if (p[k + 1] < y) { p[k + 1] = y; o[k] += (p[k] - o[k]) * 0.75; o[k + 2] += (p[k + 2] - o[k + 2]) * 0.75; o[k + 1] = y; } moved = Math.max(moved, Math.abs(p[k] - o[k]) + Math.abs(p[k + 1] - o[k + 1]));
    }
    this.still = moved < 0.00035 ? this.still + dt : 0; this.fresh = true; return tore;
  }
  draw() {
    if (this.dirty) { for (const t of this.tris) if (t[6] && !(this.links[t[3]][3] && this.links[t[4]][3] && this.links[t[5]][3])) t[6] = this.links[t[3]][3] + this.links[t[4]][3] + this.links[t[5]][3] === 2 && Math.random() < 0.35 ? 1 : 0; this.dirty = false; this.index(); }
    if (this.fresh) { this.fresh = false; this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals(); this.geo.computeBoundingSphere(); }
  }
  dispose() { this.geo.dispose(); this.mesh.material.dispose(); this.tex.dispose(); }
}
