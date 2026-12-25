// A blow-up punching toy: dents where you hit it, rocks on its round bottom, and pops back up.
import * as T from '../vendor/three.min.js';
import * as L from './logic.js';
import { relief, texture, canvas } from './shapes.js';

const paper = (img) => { const c = canvas(img.width, img.height); c.getContext('2d').drawImage(img, 0, 0); return texture(c); };
function skin(img, w, h) {
  const r = relief(img, w, h, { deep: w * 0.27, round: w * 0.46 }), nu = 46, nv = Math.round((nu * h) / w), g = new T.PlaneGeometry(w, h, nu, nv), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, r.puff(p.getX(i) + w / 2, h / 2 - p.getY(i))); g.computeVertexNormals();
  const m = new T.Mesh(g, new T.MeshPhysicalMaterial({ map: paper(img), roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.24, envMapIntensity: 0.7, transparent: true, alphaTest: 0.08, side: T.DoubleSide })); m.castShadow = true; m.renderOrder = 2; m.userData.rest = p.array.slice(); return m;
}
export class Toy {
  constructor(guest, art, { w, h, x, y, z }) {
    Object.assign(this, L.newToy(guest.air), { id: guest.id, guest, w, h, z, home: [x, y, z], box: [w, h, w * 0.5], big: true, toy: true, alive: true, slot: null, def: { material: 'vinyl', mass: 1, edge: '#b01858' }, dents: [], up: -h * 1.25, vy: 0, squash: 0, vs: 0, age: 0, quiet: 0, said: 0, parts: [] });
    this.pivot = new T.Group(); this.group = new T.Group(); this.group.position.y = h / 2; this.pivot.add(this.group); this.pivot.position.set(x, y + this.up, z);
    this.looks = [skin(art[guest.id], w, h), skin(art[guest.id + '-2'], w, h)]; for (const m of this.looks) m.userData.t = this; this.group.add(...this.looks); this.wear(0);
    const c = canvas(128, 64), g = c.getContext('2d'), q = g.createRadialGradient(64, 32, 4, 64, 32, 60); q.addColorStop(0, 'rgba(0,0,0,.8)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.setTransform(1, 0, 0, 0.5, 0, 16); g.fillStyle = q; g.fillRect(0, -32, 128, 128); this.shade = new T.Mesh(new T.PlaneGeometry(w * 1.25, w * 0.34), new T.MeshBasicMaterial({ map: texture(c), transparent: true, depthWrite: false })); this.shade.position.set(x, y + w * 0.02, z - 0.02); this.shade.renderOrder = 1; this.shade.material.opacity = 0;
  }
  wear(i) { this.look = i; this.looks.forEach((m, k) => (m.visible = k === i)); this.meshes = [this.looks[i]]; }
  // Where the hit is on her, in her own space
  dent(p, power) { const q = this.group.worldToLocal(p.clone()); this.dents.push({ x: q.x, y: q.y, a: Math.min(0.17, 0.05 + power * 0.03) * this.w * 1.5, t: 0 }); if (this.dents.length > 4) this.dents.shift(); this.vs -= 1.2 + power * 0.7; this.quiet = 0; return q; }
  whizz() { this.fly = 0.0001; this.alive = false; this.meshes = []; this.big = false; this.spin = (Math.random() < 0.5 ? -1 : 1) * 9; }
  // Returns true when she's gone
  step(dt) {
    this.age += dt; this.quiet += dt; const n = Math.max(1, Math.ceil(dt * 90)), s = dt / n;
    for (let i = 0; i < n; i++) { this.vy += (-this.up * 95 - this.vy * 9) * s; this.up += this.vy * s; this.vs += (-this.squash * 240 - this.vs * 9) * s; this.squash += this.vs * s; L.rock(this, s); }
    this.squash = L.clamp(this.squash, -0.2, 0.2); const sag = this.look ? 0.035 : 0, breath = Math.sin(this.age * 2.1) * 0.004; let k = 1;
    if (this.fly) { this.fly += dt; const f = this.fly; k = Math.max(0.16, 1 - f * 0.62); this.pivot.position.set(this.home[0] + Math.sin(f * 7.2) * 0.5 * Math.min(1, f * 1.6), this.home[1] + f * f * 1.15 + Math.sin(f * 11) * 0.12, this.z); this.group.rotation.z += this.spin * dt; this.shade.material.opacity = 0; if (this.pivot.position.y > this.home[1] + this.h * 1.9) return true; } else { this.pivot.position.y = this.home[1] + this.up; this.pivot.rotation.set(this.ax, 0, this.az); this.shade.material.opacity = 0.75 * L.clamp(1 + this.up / (this.h * 0.4), 0, 1); }
    this.group.scale.set((1 - this.squash * 0.6 + sag * 0.6) * k, (1 + this.squash + breath - sag) * k, k); this.group.position.y = (this.h / 2) * this.group.scale.y;
    this.dents = this.dents.filter((d) => (d.t += dt) < 0.9); if (this.dents.length || this.soft) { this.soft = this.dents.length > 0; const m = this.looks[this.look], p = m.geometry.attributes.position, r = m.userData.rest, R = (this.w * 0.24) ** 2, now = this.dents.map((d) => [d.x, d.y, d.a * Math.exp(-d.t * 4.6) * Math.cos(d.t * 15)]); for (let i = 0; i < p.count; i++) { let z = r[i * 3 + 2]; if (z > 0.004) { for (const [x, y, a] of now) { const dx = r[i * 3] - x, dy = r[i * 3 + 1] - y, q = (dx * dx + dy * dy) / R; if (q < 6) z -= a * Math.exp(-q); } z = Math.max(0.002, z); } p.array[i * 3 + 2] = z; } p.needsUpdate = true; m.geometry.computeVertexNormals(); }
    return false;
  }
  head() { return this.group.localToWorld(new T.Vector3(0, this.h * 0.5, this.w * 0.1)); }
  dispose() { for (const m of this.looks) { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); } this.shade.geometry.dispose(); this.shade.material.map.dispose(); this.shade.material.dispose(); }
}
