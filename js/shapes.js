// Turns each thing into a real 3D object, whole or in pieces.
// Everything is a "skin": a flat sheet (u, v) in metres that is bent into shape, with an outside and an inside.
import * as T from '../vendor/three.min.js';
import * as L from './logic.js';
import { OBJECTS, POPUPS, WEAPONS, BROOM } from './content.js';

const TAU = Math.PI * 2, { clamp } = L;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
export function texture(c) { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }

// ---------- building a mesh from a skin ----------
// skin: { w, h, nu, nv, at(u, v) -> [outside point, inside point], solid?(u, v), rim? }
export function build(skin, cell, whole = false) {
  const outer = [], inner = [], wall = [], bits = L.gridCut(cell, skin.w, skin.h, skin.nu, skin.nv), memo = new Map();
  const point = (u, v) => { const k = Math.round(u * 1e5) * 4e5 + Math.round(v * 1e5); let p = memo.get(k); if (!p) { p = skin.at(u, v); const e = 1e-3, a = skin.at(u + e, v), b = skin.at(u - e, v), c = skin.at(u, v + e), d = skin.at(u, v - e); p.n = cross(sub(a[0], b[0]), sub(c[0], d[0])); if (dot(p.n, sub(p[0], p[1])) < 0) p.n = p.n.map((x) => -x); memo.set(k, p); } return p; };
  const uv = (u, v) => [u / skin.w, 1 - v / skin.h];
  for (const b of bits) {
    if (skin.solid && !b.some((q) => skin.solid(q[0], q[1])) && !skin.solid((b[0][0] + b[2][0]) / 2, (b[0][1] + b[2][1]) / 2)) continue;
    const pts = b.map((q) => point(q[0], q[1]));
    for (let i = 1; i < b.length - 1; i++) { tri(outer, [0, i, i + 1].map((k) => [pts[k][0], pts[k].n, uv(b[k][0], b[k][1])]), 1); if (!skin.oneSided) tri(inner, [0, i, i + 1].map((k) => [pts[k][1], pts[k].n.map((x) => -x), uv(b[k][0], b[k][1])]), 1); }
    b.forEach((q, i) => {
      if (!q[2]) return; const r = b[(i + 1) % b.length];
      if (whole && !(skin.rim && skin.rim(q, r))) return;
      const p = pts[i], s = pts[(i + 1) % b.length], mid = [(b[0][0] + b[2][0]) / 2, (b[0][1] + b[2][1]) / 2], out = sub(mul(add(p[0], s[0]), 0.5), point(mid[0], mid[1])[0]);
      let n = cross(sub(s[0], p[0]), sub(p[1], p[0])); if (dot(n, out) < 0) n = n.map((x) => -x); const a = uv(q[0], q[1]), c = uv(r[0], r[1]);
      tri(wall, [[p[0], n, a], [s[0], n, c], [s[1], n, c]], 1); tri(wall, [[p[0], n, a], [s[1], n, c], [p[1], n, a]], 1);
    });
  }
  const all = [...outer, ...inner, ...wall]; if (!all.length) return null;
  const g = new T.BufferGeometry(), P = new Float32Array(all.length * 3), N = new Float32Array(all.length * 3), U = new Float32Array(all.length * 2);
  all.forEach(([p, n, t], i) => { const l = Math.hypot(...n) || 1; P.set(p, i * 3); N.set([n[0] / l, n[1] / l, n[2] / l], i * 3); U.set(t, i * 2); });
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2));
  g.addGroup(0, outer.length, 0); g.addGroup(outer.length, inner.length, 1); g.addGroup(outer.length + inner.length, wall.length, 2);
  return g;
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function tri(list, v) { const n = cross(sub(v[1][0], v[0][0]), sub(v[2][0], v[0][0])); if (n[0] * n[0] + n[1] * n[1] + n[2] * n[2] < 1e-16) return; if (dot(n, v[0][1]) < 0) v = [v[0], v[2], v[1]]; list.push(...v); }
export const wholeCell = (s) => s.outline || [[0, 0], [s.w, 0], [s.w, s.h], [0, s.h]];

// ---------- round things ----------
// pts: [radius, height] from the middle of the base up to the rim
function lathe(pts, thick, nu = 40, nv = 34) {
  const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = len[len.length - 1], wide = Math.max(...pts.map((p) => p[0]));
  const along = (v) => { v = clamp(v, 0, total); let i = 1; while (i < len.length - 1 && len[i] < v) i++; const t = (v - len[i - 1]) / (len[i] - len[i - 1] || 1), a = pts[i - 1], b = pts[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  const w = TAU * wide * 0.8;
  return { w, h: total, nu, nv, along, total, rim: (a, b) => a[1] > total - 1e-6 && b[1] > total - 1e-6, at(u, v) {
    const t = (u / w) * TAU + Math.PI, [r, y] = along(v), [r2, y2] = along(v + 0.004), [r1, y1] = along(v - 0.004), l = Math.hypot(r2 - r1, y2 - y1) || 1, nr = (y2 - y1) / l, ny = -(r2 - r1) / l, th = thick(v, r, y), q = Math.max(r - nr * th, 0.0005);
    return [[Math.sin(t) * r, y, Math.cos(t) * r], [Math.sin(t) * q, y - ny * th, Math.cos(t) * q]];
  } };
}
function plate(R) {
  const n = 56, outline = Array.from({ length: n }, (_, i) => [R + Math.cos((i / n) * TAU) * R, R + Math.sin((i / n) * TAU) * R]);
  return { w: 2 * R, h: 2 * R, nu: 40, nv: 40, outline, rim: () => true, at(u, v) { const x = u - R, y = R - v, r = Math.hypot(x, y) / R, z = R * (0.15 * smooth(0.5, 0.82, r) + 0.05 * smooth(0.7, 1, r)); return [[x, y, z], [x, y, z - R * 0.045]]; } };
}
function handle(r, h, reach) {
  const t = h * 0.062, c = new T.CatmullRomCurve3([[r * 0.94, 0.87], [r + reach * 0.5, 0.88], [r + reach * 0.93, 0.7], [r + reach * 0.9, 0.45], [r + reach * 0.45, 0.28], [r * 0.94, 0.25]].map(([x, y]) => new T.Vector3(x, y * h, 0)));
  const len = c.getLength(), w = TAU * t; return { w, h: len, nu: 12, nv: 20, at(u, v) { const k = clamp(v / len, 0, 1), p = c.getPointAt(k), d = c.getTangentAt(k), a = (u / w) * TAU, nx = -d.y, ny = d.x, s = Math.sin(a) * t, q = Math.cos(a) * t; return [[p.x + nx * q, p.y + ny * q, s], [p.x + nx * q * 0.1, p.y + ny * q * 0.1, s * 0.1]]; } };
}

// ---------- things made from a photo ----------
// Finds the outline in the picture and puffs it up, so the photo has real depth.
export function relief(img, w, h, { deep, round }) {
  const nx = 128, ny = Math.max(24, Math.round((nx * h) / w)), c = canvas(nx, ny), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, nx, ny);
  const a = g.getImageData(0, 0, nx, ny).data, W = nx + 2, D = new Float32Array(W * (ny + 2)), px = w / nx, dg = Math.SQRT2;
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) D[(y + 1) * W + x + 1] = a[(y * nx + x) * 4 + 3] > 110 ? 1e3 : 0;
  for (let y = 1; y <= ny; y++) for (let x = 1; x <= nx; x++) { const i = y * W + x; if (D[i]) D[i] = Math.min(D[i], D[i - 1] + 1, D[i - W] + 1, D[i - W - 1] + dg, D[i - W + 1] + dg); }
  for (let y = ny; y > 0; y--) for (let x = nx; x > 0; x--) { const i = y * W + x; if (D[i]) D[i] = Math.min(D[i], D[i + 1] + 1, D[i + W] + 1, D[i + W + 1] + dg, D[i + W - 1] + dg); }
  const far = (u, v) => { const x = clamp((u / w) * nx + 0.5, 0, W - 1.001), y = clamp((v / h) * ny + 0.5, 0, ny + 0.999), i = x | 0, j = y | 0, s = x - i, t = y - j, k = j * W + i; return ((D[k] * (1 - s) + D[k + 1] * s) * (1 - t) + (D[k + W] * (1 - s) + D[k + W + 1] * s) * t) * px; };
  const edge = 1.45 * Math.max(w / 48, h / Math.round(clamp((48 * h) / w, 26, 60))); // front and back meet just inside the outline, so the edge stays clean
  const puff = (u, v) => { const k = clamp((far(u, v) - edge) / round, 0, 1); return 0.0012 + deep * Math.sqrt(1 - (1 - k) * (1 - k)); };
  return { far, puff, solid: (u, v) => far(u, v) > 0.0001 };
}
function photo(img, def, w, h) {
  const r = relief(img, w, h, def), at0 = (u, v) => [u - w / 2, h / 2 - v], grid = { w, h, nu: 48, nv: Math.round(clamp((48 * h) / w, 26, 60)), solid: r.solid };
  const frame = def.shape === 'frame', laptop = def.shape === 'laptop', hinge = h * 0.64, th = def.hollow ? 0.007 : 0;
  const front = (u, v) => { let z = r.puff(u, v); if (frame) { const e = Math.min(u, v, w - u, h - v); z = e < w * 0.118 ? z * 1.5 * (0.72 + 0.28 * Math.sin((e / (w * 0.118)) * Math.PI)) : def.deep * 0.45; } if (laptop && v > hinge) z += ((v - hinge) / (h - hinge)) * 0.2; return z; };
  const back = (u, v) => (laptop ? front(u, v) - 2 * r.puff(u, v) : frame ? 0 : -r.puff(u, v));
  if (!def.hollow) return [{ ...grid, at(u, v) { const [x, y] = at0(u, v); return [[x, y, front(u, v)], [x, y, back(u, v)]]; } }];
  return [{ ...grid, at(u, v) { const [x, y] = at0(u, v), z = front(u, v); return [[x, y, z], [x * 0.985, y * 0.985, Math.max(z - th, back(u, v) + 0.0007)]]; } }, { ...grid, back: true, at(u, v) { const [x, y] = at0(u, v), z = back(u, v); return [[x, y, z], [x * 0.985, y * 0.985, Math.min(z + th, front(u, v) - 0.0007)]]; } }];
}

// ---------- surfaces ----------
const speckle = (g, w, h, n, col, lo, hi) => { g.fillStyle = col; for (let i = 0; i < n; i++) { g.globalAlpha = 0.25 + Math.random() * 0.6; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, lo + Math.random() ** 3 * (hi - lo), 0, TAU); g.fill(); } g.globalAlpha = 1; };
const PAINT = {
  plate() { const c = canvas(512, 512), g = c.getContext('2d'); g.fillStyle = '#d3c6b4'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#7a0f28'; g.lineWidth = 7; g.beginPath(); g.arc(256, 256, 244, 0, TAU); g.stroke(); g.lineWidth = 0.8; g.strokeStyle = '#a88f78'; for (let i = 0; i < 34; i++) { const a = Math.random() * TAU, r = Math.random() * 120, x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r, b = Math.random() * TAU, l = 14 + Math.random() * 70; g.globalAlpha = 0.1 + Math.random() * 0.35; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(b) * l * 0.5 + 3, y + Math.sin(b) * l * 0.5 - 3, x + Math.cos(b) * l, y + Math.sin(b) * l); g.stroke(); } g.globalAlpha = 1; return c; },
  mug() { const c = canvas(1024, 512), g = c.getContext('2d'); g.fillStyle = '#cf9496'; g.fillRect(0, 0, 1024, 512); for (let i = 0; i < 90; i++) { g.fillStyle = Math.random() < 0.5 ? '#d8a2a3' : '#c18588'; g.globalAlpha = 0.16; g.beginPath(); g.ellipse(Math.random() * 1024, Math.random() * 512, 40 + Math.random() * 90, 14 + Math.random() * 30, 0, 0, TAU); g.fill(); } g.globalAlpha = 1; speckle(g, 1024, 512, 900, '#4a2226', 0.5, 4.6); const y = 512 * 0.345, q = g.createLinearGradient(0, y - 4, 0, y + 12); q.addColorStop(0, 'rgba(178,128,84,1)'); q.addColorStop(1, 'rgba(178,128,84,0)'); g.fillStyle = q; g.fillRect(0, y - 4, 1024, 18); g.fillStyle = '#b28054'; g.fillRect(0, 0, 1024, y - 3); speckle(g, 1024, y, 260, '#7a5230', 0.4, 2); return c; },
};
const std = (o) => new T.MeshStandardMaterial({ roughness: 0.6, metalness: 0, ...o }), glaze = (o) => new T.MeshPhysicalMaterial({ roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.18, ...o });
function glassy() {
  const m = new T.MeshPhysicalMaterial({ color: '#3a2a24', roughness: 0.04, metalness: 0, transparent: true, opacity: 1, side: T.DoubleSide, depthWrite: false, envMapIntensity: 2.4, clearcoat: 1, clearcoatRoughness: 0.03 });
  // Real glass is clear when you look straight through it and bright at its edges
  m.onBeforeCompile = (s) => { s.uniforms.lampOn = glassLight; s.fragmentShader = 'uniform float lampOn;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'float edge = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));\n float shine = clamp(max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b) - 0.62, 0.0, 1.0);\n outgoingLight = outgoingLight * (0.6 + edge * 0.7) + vec3(0.52, 0.33, 0.21) * pow(edge, 1.6) * lampOn;\n diffuseColor.a = clamp(0.03 + pow(edge, 3.0) * 0.62 + shine * 0.85, 0.0, 0.95);\n#include <opaque_fragment>'); };
  return m;
}
let GLASS, PANE, CLAY, CREAM; export const glassLight = { value: 1 };
// The outline of a photo, so the inside of a broken piece is cut to the same shape
const masks = {}; function mask(id, img) { if (masks[id]) return masks[id]; const c = canvas(img.width / 2, img.height / 2), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); const m = canvas(c.width, c.height), k = m.getContext('2d'); k.drawImage(img, 0, 0, c.width, c.height); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#fff'; k.fillRect(0, 0, c.width, c.height); g.drawImage(m, 0, 0); return (masks[id] = new T.CanvasTexture(c)); }

// Everything the room needs to show a thing and to break it
export function makeThing(id, art, size, reason) {
  const def = OBJECTS[id] || POPUPS[id], h = size, w = size * def.ratio; GLASS ||= glassy(); if (!PANE) { PANE = glassy(); PANE.roughness = 0.42; PANE.clearcoat = 0; PANE.envMapIntensity = 1; } CLAY ||= std({ color: '#e2bf9a', roughness: 0.95, side: T.DoubleSide }); CREAM ||= glaze({ color: '#e9dcc6' });
  let parts = [], tex = null, paint = null, offset = [0, 0, 0], box;
  if (def.shape === 'plate') { paint = PAINT.plate(); tex = texture(paint); const m = glaze({ map: tex, side: T.DoubleSide }); parts = [{ skin: plate(h / 2), mats: [m, CREAM, CLAY], n: 13 }]; box = [w, h, h * 0.11]; offset = [0, 0, -h * 0.05]; }
  else if (def.shape === 'mug') {
    const r = h * 0.43; paint = PAINT.mug(); tex = texture(paint); const m = glaze({ map: tex, roughness: 0.3 }), s = lathe([[0.001, 0], [r * 0.82, 0], [r * 0.93, h * 0.03], [r * 0.955, h * 0.1], [r * 0.975, h * 0.4], [r, h * 0.985], [r * 0.99, h]], (v, q, y) => (y < h * 0.035 ? h * 0.07 : h * 0.032));
    parts = [{ skin: s, mats: [m, CREAM, CLAY], n: 12 }, { skin: handle(r * 0.99, h, h * 0.36), mats: [glaze({ color: '#cf9496' }), CLAY, CLAY], n: 3 }]; box = [r * 2, h, r * 2]; offset = [-h * 0.17, -h / 2, 0];
  } else if (def.shape === 'glass' || def.shape === 'vase') {
    const k = h, prof = def.shape === 'glass' ? [[0.001, 0], [0.355, 0], [0.372, 0.02], [0.374, 0.12], [0.385, 0.3], [0.408, 0.65], [0.43, 1]] : [[0.001, 0], [0.18, 0], [0.19, 0.012], [0.19, 0.1], [0.174, 0.15], [0.168, 0.24], [0.168, 0.42], [0.174, 0.58], [0.188, 0.74], [0.212, 0.88], [0.257, 1]], base = def.shape === 'glass' ? 0.1 : 0.115;
    parts = [{ skin: lathe(prof.map(([a, b]) => [a * k, b * k]), (v, q, y) => (y < 0.01 * k ? base * k : 0.017 * k), 40, 30), mats: [GLASS, GLASS, GLASS], n: def.pieces, glass: true }]; box = [prof[prof.length - 1][0] * k * 2, k, prof[2][0] * k * 2]; offset = [0, -h / 2, 0];
  } else if (def.shape === 'bomb') {
    // Green jute string wound round and round, with a fuse on top
    const c = canvas(512, 256), g = c.getContext('2d'); g.fillStyle = '#6d6a22'; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 46; i++) { const y = (i / 46) * 256; g.fillStyle = i % 2 ? '#8f8a35' : '#4b4915'; g.fillRect(0, y, 512, 4.4); } g.lineWidth = 5; for (let i = 0; i < 26; i++) { g.strokeStyle = ['#a39c43', '#5d5a1c', '#847f30'][i % 3]; g.beginPath(); const y = Math.random() * 256, d = (Math.random() - 0.5) * 210; g.moveTo(0, y); g.bezierCurveTo(170, y + d, 340, y + d, 512, y); g.stroke(); } speckle(g, 512, 256, 500, '#2f2d0c', 0.4, 1.3);
    paint = c; tex = texture(c); const R = h * 0.42, m = std({ map: tex, roughness: 0.95, bumpMap: tex, bumpScale: 2 }), prof = Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * Math.PI; return [Math.max(0.001, Math.sin(a) * R * (1 + (i % 2) * 0.012)), R - Math.cos(a) * R]; }); parts = [{ skin: lathe(prof, () => R * 0.3, 36, 28), mats: [m, std({ color: '#cbb58a' }), std({ color: '#b9a06f' })], n: def.pieces }]; box = [R * 2, R * 2, R * 2]; offset = [0, -R, 0];
  } else if (def.shape === 'pot') {
    const c = canvas(512, 256), g = c.getContext('2d'); g.fillStyle = '#b5633a'; g.fillRect(0, 0, 512, 256); speckle(g, 512, 256, 420, '#7d3d1f', 0.5, 2.6); speckle(g, 512, 256, 160, '#d98d5e', 0.6, 2); g.strokeStyle = '#f3e3cf'; g.lineWidth = 4; for (const y of [96, 150]) { g.beginPath(); for (let x = 0; x <= 512; x += 4) g.lineTo(x, y + Math.sin(x * 0.0982) * 7); g.stroke(); } g.fillStyle = '#f3e3cf'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(16 + i * 32, 123, 4.5, 0, TAU); g.fill(); } g.fillStyle = '#1c0a05'; g.fillRect(228, 186, 56, 7);
    paint = c; tex = texture(c); const r = w / 2, m = std({ map: tex, roughness: 0.85 }), clay = std({ color: '#c97a4d', roughness: 0.95 }); parts = [{ skin: lathe([[0.001, 0], [r * 0.52, 0], [r * 0.74, h * 0.09], [r * 0.95, h * 0.28], [r, h * 0.42], [r * 0.93, h * 0.6], [r * 0.7, h * 0.76], [r * 0.38, h * 0.86], [r * 0.2, h * 0.92], [r * 0.24, h * 0.97], [r * 0.12, h], [0.001, h]], () => h * 0.045), mats: [m, clay, clay], n: def.pieces }]; box = [w * 0.9, h, w * 0.9]; offset = [0, -h / 2, 0];
  } else if (def.shape === 'balloon') {
    const r = w / 2, m = new T.MeshPhysicalMaterial({ color: '#c0005c', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 2 }), prof = [[0.001, 0]]; for (let i = 1; i < 18; i++) { const a = (i / 18) * Math.PI; prof.push([Math.max(0.004, Math.sin(a) * r * (1 + 0.16 * Math.cos(a))), (0.5 - Math.cos(a) * 0.5) * h * 0.9]); } prof.push([r * 0.09, h * 0.93], [r * 0.18, h]); parts = [{ skin: lathe(prof, () => 0.002, 40, 30), mats: [m, m, m], n: def.pieces }]; box = [w, h, w]; offset = [0, -h / 2, 0];
  } else if (def.shape === 'ball') { return { id, def, ball: ball(h / 2), w: h, h, box: [h, h, h], offset, parts: [] }; }
  else {
    paint = canvas(art[id].width, art[id].height); const g = paint.getContext('2d'); g.drawImage(art[id], 0, 0); if (id === 'phone' && reason) notify(g, paint, reason); tex = texture(paint);
    const rough = { clock: 0.42, phone: 0.3, portrait: 0.6 }[id] ?? { metal: 0.36, soft: 1, stack: 0.95, foam: 0.95, ceramic: 0.7, screen: 0.4 }[def.material] ?? 0.62, m = std({ map: tex, roughness: rough, alphaTest: 0.5 }), dark = std({ map: tex, color: '#4b3a34', roughness: 0.8, alphaTest: 0.5 }), guts = std({ color: def.guts || (id === 'printer' ? '#94806a' : id === 'portrait' ? '#8a5733' : { stack: '#efe3d3', foam: '#f3ebe0', soft: '#efe4d3', ceramic: '#d9c2a2', metal: '#8d7f70' }[def.material] || '#3b2a24'), roughness: 0.9, side: T.DoubleSide, alphaMap: mask(id, art[id]), alphaTest: 0.5 });
    parts = photo(art[id], def, w, h).map((skin, i) => ({ skin, mats: skin.back ? [dark, guts, guts] : def.hollow ? [m, guts, guts] : [m, dark, guts], n: i ? Math.ceil(def.pieces * 0.6) : def.pieces }));
    if (def.shape === 'frame') { const a = w * 0.76, b = h * 0.8; parts.push({ skin: { w: a, h: b, nu: 4, nv: 4, at: (u, v) => [[u - a / 2, b / 2 - v, 0.022], [u - a / 2, b / 2 - v, 0.0205]] }, mats: [PANE, PANE, PANE], n: 20, glass: true, pane: true }); }
    box = [w * 0.94, h, def.shape === 'laptop' ? 0.2 : def.shape === 'frame' ? 0.04 : def.deep * 2]; if (def.shape === 'laptop') offset = [0, 0, -0.08];
  }
  return { id, def, parts, tex, paint, w, h, box, offset };
}
export function meshes(thing) {
  if (thing.ball) return [thing.ball];
  return thing.parts.map((p, i) => { const g = build(p.skin, wholeCell(p.skin), true), m = new T.Mesh(g, p.mats); m.position.set(...thing.offset); m.castShadow = !p.glass; m.receiveShadow = !p.glass; m.userData.part = i; if (p.glass) m.renderOrder = 3; return m; });
}
// Break one part around a point. Returns pieces with their own middle.
export function shards(part, hit, rand) {
  const s = part.skin, at = hit || [s.w * (0.3 + rand() * 0.4), s.h * (0.3 + rand() * 0.4)], out = [];
  for (let cell of L.fracture(s.w, s.h, at[0], at[1], part.n, rand)) {
    if (s.outline) { cell = trim(cell, s.outline); if (cell.length < 3) continue; }
    const g = build(s, cell); if (!g) continue; g.computeBoundingBox(); const c = g.boundingBox.getCenter(new T.Vector3()), size = g.boundingBox.getSize(new T.Vector3()); g.translate(-c.x, -c.y, -c.z); out.push({ g, c, size });
  }
  return out;
}
function trim(cell, by) { const s = Math.sign(L.polyArea(by)); for (let i = 0; i < by.length && cell.length > 2; i++) { const a = by[i], b = by[(i + 1) % by.length], d = (p) => ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) * s, o = []; cell.forEach((p, k) => { const q = cell[(k + 1) % cell.length], x = d(p), y = d(q); if (x >= 0) o.push(p); if (x * y < 0) { const t = x / (x - y); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); cell = o; } return cell; }

function ball(r) {
  const g = new T.IcosahedronGeometry(r, 5), p = g.attributes.position, v = new T.Vector3(), planes = Array.from({ length: 30 }, () => [new T.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), 0.72 + Math.random() * 0.24]);
  const seen = new Map(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = `${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`; let q = seen.get(k); if (!q) { const d = v.clone().normalize(); let m = 1; for (const [n, o] of planes) { const t = d.dot(n); if (t > 0.05) m = Math.min(m, o / t); } q = d.multiplyScalar(r * m * (0.97 + Math.random() * 0.08)); seen.set(k, q); } p.setXYZ(i, q.x, q.y, q.z); }
  g.computeVertexNormals(); const m = new T.Mesh(g, std({ color: '#e8d6bf', roughness: 0.95, flatShading: true })); m.castShadow = m.receiveShadow = true; return m;
}
// Bat, hammer and chappal, held at the bottom
export function makeWeapon(id, img, scale) {
  const w = WEAPONS[id] || BROOM, h = w.len * scale, wd = (h * img.width) / img.height, r = photo(img, { ...w, shape: 'photo' }, wd, h)[0], c = canvas(img.width, img.height); c.getContext('2d').drawImage(img, 0, 0);
  r.nu = 22; r.nv = 46; const t = texture(c), m = new T.Mesh(build(r, wholeCell(r), true), [std({ map: t, roughness: 0.55, alphaTest: 0.5 }), std({ map: t, color: '#8d7468', alphaTest: 0.5 }), std({ map: t })]); m.position.y = h / 2; m.castShadow = true; const g = new T.Group(); g.add(m); g.userData = { len: h, wide: wd }; return g;
}
// Your reason, on the phone
function notify(g, c, text) { const k = c.width / 229; g.save(); g.scale(k, k); g.fillStyle = '#ffe9d4'; g.beginPath(); g.roundRect(22, 98, 186, 62, 11); g.fill(); g.fillStyle = '#980047'; g.font = '600 13px "Barlow Semi Condensed", sans-serif'; g.fillText('Today', 33, 116); g.fillStyle = '#3c0a1c'; g.font = '500 14px "Barlow Semi Condensed", sans-serif'; wrap(g, text, 164).slice(0, 2).forEach((l, i) => g.fillText(l, 33, 133 + i * 15)); g.restore(); }
export function wrap(g, text, width) { const out = []; let line = ''; for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > width && line) { out.push(line); line = w; } else line = t; } out.push(line); return out; }

// Cracks, drawn onto the thing itself so they stay on the pieces
export function crack(thing, u, v, power) {
  if (!thing.paint || ['soft', 'stack'].includes(thing.def.material)) return; const c = thing.paint, g = c.getContext('2d'), W = c.width, H = c.height, x = u * W, y = (1 - v) * H, mat = thing.def.material, k = Math.min(W, H) / 200, R = Math.min(W, H) * clamp(0.28 + power * 0.14, 0.3, 0.95), rnd = (a, b) => a + (b - a) * Math.random();
  g.save(); g.globalCompositeOperation = 'source-atop'; g.lineCap = 'round';
  if (mat === 'heavy' || mat === 'plastic' || mat === 'metal') { const s = (15 + power * 6) * k, q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, 'rgba(16,4,3,.8)'); q.addColorStop(0.7, 'rgba(16,4,3,.32)'); q.addColorStop(1, 'rgba(16,4,3,0)'); g.fillStyle = q; g.fillRect(x - s, y - s, 2 * s, 2 * s); }
  const bright = mat === 'screen' || mat === 'frame', n = Math.round((bright ? 11 : 5) + power * 1.3), run = (a0, b0, a, len, m) => { const p = [[a0, b0]]; for (let q = 0; q < m; q++) { a += rnd(-0.62, 0.62); const l = (len / m) * rnd(0.5, 1.5); a0 += Math.cos(a) * l; b0 += Math.sin(a) * l; p.push([a0, b0]); } return p; };
  const line = (p, d, col, w) => { g.strokeStyle = col; for (let q = 1; q < p.length; q++) { g.lineWidth = Math.max(0.4, w * (1 - (q - 1) / p.length)) * k; g.beginPath(); g.moveTo(p[q - 1][0] + d, p[q - 1][1] + d); g.lineTo(p[q][0] + d, p[q][1] + d); g.stroke(); } }, ink = bright ? 'rgba(255,240,220,.9)' : 'rgba(20,4,4,.88)', lit = bright ? 'rgba(30,6,8,.5)' : 'rgba(255,225,190,.35)';
  for (let q = 0; q < n; q++) { const a = (q / n) * TAU + rnd(-0.4, 0.4), len = R * rnd(0.3, 1.15), p = run(x, y, a, len, 7); line(p, 0.8 * k, lit, 1.5); line(p, 0, ink, 2); for (let m = 0; m < 2; m++) if (Math.random() < 0.7) line(run(...p[2 + ((Math.random() * 4) | 0)], a + rnd(0.5, 1.1) * (Math.random() < 0.5 ? -1 : 1), len * rnd(0.15, 0.4), 3), 0, ink, 0.95); }
  g.restore(); thing.tex.needsUpdate = true;
}
