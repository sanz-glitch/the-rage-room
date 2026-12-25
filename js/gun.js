// An invented machine gun, built from scratch and seen from behind.
import * as T from '../vendor/three.min.js';

export function makeGun() {
  const g = new T.Group(), steel = new T.MeshStandardMaterial({ color: '#8a7c72', roughness: 0.33, metalness: 0.86, envMapIntensity: 3 }), dark = new T.MeshStandardMaterial({ color: '#4d423c', roughness: 0.46, metalness: 0.75, envMapIntensity: 2.4 }), wood = new T.MeshStandardMaterial({ color: '#7a3f1f', roughness: 0.55 }), tape = new T.MeshStandardMaterial({ color: '#b0085a', roughness: 0.7 }), brass = new T.MeshStandardMaterial({ color: '#d79a3c', roughness: 0.3, metalness: 0.9, envMapIntensity: 2 });
  const put = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; }, H = Math.PI / 2;
  const slab = (w, h, d, r = 0.012) => { const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, H); s.absarc(-a, b, r, H, 2 * H); s.absarc(-a, -b, r, 2 * H, 3 * H); s.absarc(a, -b, r, 3 * H, 4 * H); const e = new T.ExtrudeGeometry(s, { depth: d - 0.008, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 5 }); e.translate(0, 0, -d / 2); return e; };
  put(slab(0.1, 0.12, 0.46), steel, 0, 0, 0); put(slab(0.07, 0.022, 0.36), dark, 0, 0.068, -0.02); for (let i = 0; i < 9; i++) put(slab(0.074, 0.01, 0.014, 0.003), steel, 0, 0.083, 0.12 - i * 0.034);
  put(new T.CylinderGeometry(0.05, 0.05, 0.4, 28, 1), dark, 0, 0.012, -0.42, H); // cooling sleeve
  for (let r = 0; r < 6; r++) for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + (r % 2) * 0.35, h = put(new T.CylinderGeometry(0.0095, 0.0095, 0.006, 10), new T.MeshBasicMaterial({ color: '#050202' }), Math.sin(a) * 0.0492, 0.012 + Math.cos(a) * 0.0492, -0.28 - r * 0.055); h.rotation.set(0, 0, 0); h.lookAt(Math.sin(a) * 2, 0.012 + Math.cos(a) * 2, h.position.z); h.rotateX(H); }
  for (const z of [-0.225, -0.612]) put(new T.TorusGeometry(0.05, 0.008, 10, 30), steel, 0, 0.012, z); put(new T.CylinderGeometry(0.022, 0.022, 0.2, 18), steel, 0, 0.012, -0.7, H); put(new T.CylinderGeometry(0.036, 0.029, 0.06, 20), dark, 0, 0.012, -0.8, H);
  put(new T.BoxGeometry(0.01, 0.05, 0.016), dark, 0, 0.085, -0.6); put(new T.TorusGeometry(0.02, 0.0045, 8, 24), dark, 0, 0.122, 0.18);
  const from = g.children.length; put(new T.CylinderGeometry(0.135, 0.135, 0.085, 44), dark, 0, -0.17, -0.1, H); put(new T.TorusGeometry(0.128, 0.011, 10, 48), steel, 0, -0.17, -0.057); put(new T.CylinderGeometry(0.03, 0.03, 0.1, 20), brass, 0, -0.17, -0.1, H); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; put(new T.BoxGeometry(0.012, 0.07, 0.006), steel, Math.sin(a) * 0.078, -0.17 + Math.cos(a) * 0.078, -0.055, 0, 0, -a); }
  const drum = new T.Group(); drum.add(...g.children.slice(from)); g.add(drum); g.userData.drum = drum; // comes off when it reloads
  put(slab(0.05, 0.17, 0.06, 0.02), wood, 0, -0.13, 0.16, -0.34); put(slab(0.056, 0.032, 0.066, 0.02), tape, 0, -0.105, 0.15, -0.34); put(slab(0.056, 0.02, 0.066, 0.02), tape, 0, -0.16, 0.17, -0.34);
  put(slab(0.062, 0.09, 0.05, 0.02), wood, 0, -0.018, 0.27); put(new T.TorusGeometry(0.036, 0.006, 8, 24, Math.PI), steel, 0, -0.065, 0.075, 0, H, Math.PI); put(new T.CylinderGeometry(0.012, 0.012, 0.055, 14), brass, 0.072, 0.02, 0.08, 0, 0, H); put(new T.SphereGeometry(0.018, 16, 12), dark, 0.104, 0.02, 0.08);
  for (let i = 0; i < 7; i++) put(new T.CylinderGeometry(0.0075, 0.0075, 0.05, 9), brass, -0.066 - i * 0.004, 0.022 - i * 0.021, -0.07, H, 0, 0.2);
  g.userData.muzzle = new T.Vector3(0, 0.012, -0.84); return g;
}
