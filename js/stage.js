// The room: your photo wrapped onto real walls and furniture, a real swinging lamp, and the camera.
import * as T from '../vendor/three.min.js';
import * as L from './logic.js';
import { canvas, texture, glassLight } from './shapes.js';

const SPOT = `float cone(vec3 p, vec3 lp, vec3 ld) { vec3 d = p - lp; float r = length(d); return smoothstep(0.36, 0.86, dot(d / r, ld)) / (1.0 + 0.22 * r * r); }`;

// A tiny dark red room with one bright lamp, for glass, glaze and steel to reflect
export function shine(gl) {
  const s = new T.Scene(), box = new T.Mesh(new T.BoxGeometry(6, 4, 6), new T.MeshBasicMaterial({ color: '#3a0d0b', side: T.BackSide })), lamp = new T.Mesh(new T.CircleGeometry(0.5, 24), new T.MeshBasicMaterial({ color: new T.Color(26, 15, 7), side: T.DoubleSide })); lamp.position.set(0, 1.6, 0.5); lamp.rotation.x = Math.PI / 2;
  const bench = new T.Mesh(new T.BoxGeometry(4, 0.1, 1), new T.MeshBasicMaterial({ color: new T.Color(0.9, 0.36, 0.12) })); bench.position.set(0, -1, 0.5); const win = new T.Mesh(new T.PlaneGeometry(0.5, 1.5), new T.MeshBasicMaterial({ color: new T.Color(5, 2.6, 1.3), side: T.DoubleSide })); win.position.set(-2, 0.6, 2.4); win.rotation.y = 2.5; const win2 = win.clone(); win2.position.set(2.3, 0.7, 2); win2.rotation.y = -2.4; win2.scale.set(0.6, 0.8, 1);
  s.add(box, lamp, bench, win, win2); const p = new T.PMREMGenerator(gl), t = p.fromScene(s, 0.02).texture; p.dispose(); return t;
}

export class Stage {
  constructor(el, art) {
    this.el = el; this.art = art; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const r = (this.gl = new T.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' }));
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.08; r.setClearColor('#0b0102');
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(40, 1, 0.3, 30); this.scene.add(this.cam);
    this.level = 1; this.levelTo = 1; this.burst = false; this.shake = 0; this.roar = 0; this.lean = [0, 0]; this.leanTo = [0, 0]; this.swing = { x: 0, z: 0, vx: 0, vz: 0 }; this.t = 0;
    this.spot = new T.SpotLight('#ffc48e', 9.5, 0, 1.1, 0.8, 0.55); this.spot.castShadow = true; this.spot.shadow.mapSize.set(1024, 1024); this.spot.shadow.bias = -0.0006; this.spot.shadow.normalBias = 0.012; this.spot.shadow.radius = 5; this.spot.shadow.camera.near = 0.2; this.spot.shadow.camera.far = 5;
    this.sky = new T.HemisphereLight('#a8573a', '#4a160e', 0.8); this.fill = new T.PointLight('#ffb27a', 4.6, 0, 1.4); this.flash = new T.PointLight('#ffb04a', 0, 3.2, 1.6); this.scene.add(this.sky, this.fill, this.flash);
    this.reflections(); this.uni = { photo: { value: null }, marks: { value: null }, size: { value: new T.Vector2() }, lens: { value: new T.Vector4() }, eye: { value: 1.5 }, lp: { value: new T.Vector3() }, ld: { value: new T.Vector3(0, -1, 0) }, lp0: { value: new T.Vector3() }, level: { value: 1 }, burst: { value: 0 }, flashP: { value: new T.Vector3() }, flashI: { value: 0 } };
    this.wall = new T.ShaderMaterial({ uniforms: this.uni, toneMapped: false, vertexShader: 'varying vec3 wp; void main() { vec4 w = modelMatrix * vec4(position, 1.0); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `${SPOT} uniform sampler2D photo, marks; uniform vec2 size; uniform vec4 lens; uniform float eye, level, burst, flashI; uniform vec3 lp, ld, lp0, flashP; varying vec3 wp;
      void main() { float k = lens.z / max(lens.w - wp.z, 0.2); vec2 q = vec2(lens.x + wp.x * k, lens.y + (eye - wp.y) * k) / size; vec2 uv = vec2(q.x, 1.0 - q.y); vec3 c = texture2D(photo, clamp(uv, 0.002, 0.998)).rgb;
        vec2 off = max(max(-q, q - 1.0), 0.0); c *= exp(-off.x * 9.0) * exp(-off.y * 3.0) * smoothstep(-0.02, 0.09, min(q.x, 1.0 - q.x) + 0.02 + off.x * 0.0);
        vec4 m = texture2D(marks, clamp(uv, 0.0, 1.0)); float now = 0.16 + cone(wp, lp, ld), then = 0.16 + cone(wp, lp0, vec3(0.0, -1.0, 0.0)); if (off.x + off.y < 0.0001) c = mix(c, c * 0.12 + pow(m.rgb, vec3(2.2)) * clamp(then * 2.1, 0.2, 1.3), m.a);
        float f = clamp(now / then, 0.0, 1.9) * mix(1.0, 0.34, burst); c *= mix(0.012, 1.0, level) * f;
        vec3 fd = flashP - wp; c += (c * 5.0 + vec3(0.02, 0.012, 0.004)) * flashI / (0.35 + dot(fd, fd) * 5.0);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }` });
    this.shade = new T.ShadowMaterial({ color: '#0a0002', opacity: 0.62 }); this.shade.polygonOffset = true; this.shade.polygonOffsetFactor = this.shade.polygonOffsetUnits = -2; this.shade.depthWrite = false;
    this.photos = {}; for (const n of ['room-wide', 'room-tall']) { const t = new T.Texture(art[n]); t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.needsUpdate = true; this.photos[n] = t; }
    this.room = new T.Group(); this.scene.add(this.room); this.hits = [];
  }
  reflections() { this.env = shine(this.gl); this.scene.environment = this.env; this.scene.environmentIntensity = 0.5; }
  // Build the furniture for one of the two photos
  furnish(name) {
    const s = (this.s = L.SCENES[name]), c = s.cam, u = this.uni; for (const m of [...this.room.children]) { this.room.remove(m); m.traverse?.((o) => o.geometry?.dispose()); } this.hits = [];
    u.photo.value = this.photos[s.file]; u.size.value.set(s.w, s.h); u.lens.value.set(c.cx, c.cy, c.f, c.D); u.eye.value = c.eye;
    this.marks = canvas(s.w, s.h); this.marksTex?.dispose(); this.marksTex = texture(this.marks); this.marksTex.colorSpace = T.NoColorSpace; this.marksTex.generateMipmaps = false; this.marksTex.minFilter = T.LinearFilter; u.marks.value = this.marksTex;
    const add = (g, x, y, z, id, rx = 0, ry = 0) => { for (const [i, m] of [this.wall, this.shade].entries()) { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.renderOrder = i; if (i) o.receiveShadow = true; else { o.userData.surface = id; this.hits.push(o); } this.room.add(o); } };
    const top = L.toWorld(s, 0, s.ceiling, 0)[1], left = L.toWorld(s, s.side[0], 0, 0)[0], right = L.toWorld(s, s.side[1], 0, 0)[0], W = 14; this.edge = [left, right]; this.ceil = top;
    add(new T.PlaneGeometry(W, top), 0, top / 2, 0, 'wall'); add(new T.PlaneGeometry(W, 4), 0, 0, 2, 'floor', -Math.PI / 2); add(new T.PlaneGeometry(W, 4), 0, top, 2, 'ceiling', Math.PI / 2);
    for (const [x, r] of [[left, Math.PI / 2], [right, -Math.PI / 2]]) add(new T.PlaneGeometry(4, top), x, top / 2, 2, 'side', 0, r);
    for (const p of (s.solid ||= L.furniture(s))) add(new T.BoxGeometry(p.x1 - p.x0, p.y1 - p.y0, p.z1 - p.z0), (p.x0 + p.x1) / 2, (p.y0 + p.y1) / 2, (p.z0 + p.z1) / 2, p.id);
    this.hang(s); this.fill.position.set(0.2, c.eye + 0.35, 3.1);
  }
  hang(s) {
    const l = s.lamp, k = L.metres(s, l.z), R = l.half * k, [x, y] = L.toWorld(s, l.x, l.rim, l.z), H = (l.rim - l.top) * k, g = (this.lamp = new T.Group()), pivot = this.ceil + 0.5; g.position.set(x, pivot, l.z);
    const img = this.art[s.file + '-lamp'], tex = texture(img), box = s.w > s.h ? [650, 30, 888, 166] : [372, 84, 652, 266], drop = pivot - y;
    const prof = [[0.14, 1], [0.2, 0.985], [0.3, 0.95], [0.46, 0.86], [0.64, 0.7], [0.8, 0.48], [0.92, 0.22], [1, 0]].map(([a, b]) => new T.Vector2(a * R, b * H)), dome = new T.LatheGeometry(prof.reverse(), 56), pos = dome.attributes.position, uv = dome.attributes.uv;
    for (let i = 0; i < pos.count; i++) { const px = l.x + pos.getX(i) / k * 0.985, py = l.rim - pos.getY(i) / k * 0.97 - 1; uv.setXY(i, (px - box[0]) / (box[2] - box[0]), 1 - (py - box[1]) / (box[3] - box[1])); }
    const shell = new T.Mesh(dome, new T.MeshStandardMaterial({ map: tex, roughness: 0.45, side: T.FrontSide, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.85 })); this.shell = shell;
    this.inside = new T.Mesh(new T.LatheGeometry(prof.map((p) => new T.Vector2(p.x * 0.985, p.y * 0.97 + 0.001)), 40), new T.MeshBasicMaterial({ color: '#ffb861', side: T.BackSide, toneMapped: false }));
    this.bulb = new T.Mesh(new T.SphereGeometry(R * 0.23, 24, 16), new T.MeshBasicMaterial({ color: '#fff6df', toneMapped: false })); this.bulb.position.y = H * 0.12;
    const cap = new T.Mesh(new T.CylinderGeometry(R * 0.13, R * 0.17, H * 0.32, 20), new T.MeshStandardMaterial({ color: '#4a3524', roughness: 0.55, metalness: 0.5 })); cap.position.y = H * 1.1; const rod = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, drop, 8), new T.MeshStandardMaterial({ color: '#20140d', roughness: 0.7, metalness: 0.4 })); rod.position.y = drop / 2 + H;
    const c = canvas(128, 128), q = c.getContext('2d'), gr = q.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,205,130,.85)'); gr.addColorStop(0.25, 'rgba(255,160,70,.3)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); q.fillStyle = gr; q.fillRect(0, 0, 128, 128);
    this.halo = new T.Sprite(new T.SpriteMaterial({ map: texture(c), blending: T.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); this.halo.scale.set(R * 3.4, R * 2.6, 1); this.halo.position.set(0, 0, R * 0.5);
    const body = new T.Group(); body.position.y = -drop; body.add(shell, this.inside, this.bulb, cap, rod, this.halo, this.spot, this.spot.target); this.spot.position.set(0, H * 0.1, 0); this.spot.target.position.set(0, -2, -0.1); g.add(body); this.room.add(g); this.lampAt = body; this.lampPoint = new T.Vector3(x, y, l.z); this.uni.lp0.value.copy(this.lampPoint);
  }
  size(view, dpr) {
    this.view = view; if (!this.s || L.SCENES[view.layout] !== this.s) this.furnish(view.layout); this.dpr = dpr; this.gl.setPixelRatio(dpr); this.gl.setSize(view.w, view.h, false); this.aim(view);
  }
  // Use exactly the camera that took the photo, cropped to this screen
  aim(v) {
    const c = this.s.cam, A = 3000, B = 3000; this.cam.fov = (2 * Math.atan(B / c.f) * 180) / Math.PI; this.cam.aspect = A / B; this.cam.setViewOffset(2 * A, 2 * B, A + v.left - c.cx, B + v.top - c.cy, v.right - v.left, v.bottom - v.top); this.cam.updateProjectionMatrix();
  }
  mark(draw) { draw(this.marks.getContext('2d')); this.marksDirty = true; }
  jolt(n) { this.shake = Math.max(this.shake, this.calm ? 0 : Math.min(1.5, n)); }
  knock(x, z) { this.swing.vz += x; this.swing.vx += z; }
  spark(p, power) { this.flash.position.copy(p); this.flash.intensity = Math.max(this.flash.intensity, power); }
  step(dt) {
    this.t += dt; const w = this.swing; for (const a of ['x', 'z']) { w['v' + a] += (-11 * w[a] - 0.5 * w['v' + a]) * dt; w[a] = L.clamp(w[a] + w['v' + a] * dt, -0.42, 0.42); } if (this.lamp) this.lamp.rotation.set(this.calm ? 0 : w.x, 0, this.calm ? 0 : w.z);
    this.level += (this.levelTo - this.level) * Math.min(1, dt * 16); this.shake *= Math.exp(-dt * 8.5); this.flash.intensity *= Math.exp(-dt * 15); for (const i of [0, 1]) this.lean[i] += (this.leanTo[i] - this.lean[i]) * Math.min(1, dt * 3.5);
  }
  draw(still = false) {
    const u = this.uni, on = this.level * (this.burst ? 0.05 : 1), c = this.s.cam, n = still || this.calm ? 0 : this.shake + this.roar, r = () => (Math.random() - 0.5) * n;
    this.lampAt.updateWorldMatrix(true, false); u.lp.value.setFromMatrixPosition(this.lampAt.matrixWorld); u.ld.value.set(0, -1, 0).transformDirection(this.lampAt.matrixWorld); u.level.value = this.level; u.burst.value = this.burst ? 1 : 0; u.flashP.value.copy(this.flash.position); u.flashI.value = this.flash.intensity * 0.035;
    this.spot.intensity = 9.5 * on; this.fill.intensity = 4.6 * this.level * (this.burst ? 0.4 : 1); this.sky.intensity = 0.8 * this.level * (this.burst ? 0.5 : 1); this.scene.environmentIntensity = 0.5 * this.level * (this.burst ? 0.35 : 1);
    glassLight.value = on; this.bulb.material.color.set('#fff6df').multiplyScalar(0.03 + on * 1); this.inside.material.color.set('#ffb861').multiplyScalar(0.02 + on); this.halo.material.opacity = on; this.shell.material.emissiveIntensity = 0.85 * this.level * (this.burst ? 0.3 : 1);
    this.cam.position.set(this.lean[0] * 0.07 + r() * 0.05, c.eye + this.lean[1] * 0.04 + r() * 0.05, c.D + r() * 0.03); this.cam.rotation.set(r() * 0.012, -this.lean[0] * 0.012 + r() * 0.012, r() * 0.014);
    if (this.marksDirty) { this.marksDirty = false; this.marksTex.needsUpdate = true; } this.gl.render(this.scene, this.cam);
  }
  // A picture of the room at any size, for the share card
  shoot(w, h) {
    const s = this.s, k = Math.max(w / s.w, h / s.h), v = this.view, d = this.dpr; this.gl.setPixelRatio(1); this.gl.setSize(w, h, false); this.aim({ left: (s.w - w / k) / 2, right: (s.w + w / k) / 2, top: (s.h - h / k) / 2, bottom: (s.h + h / k) / 2 }); const lv = this.level, b = this.burst; this.level = 1; this.burst = false; this.draw(true); const c = canvas(w, h); c.getContext('2d').drawImage(this.el, 0, 0); this.level = lv; this.burst = b; this.gl.setPixelRatio(d); this.gl.setSize(v.w, v.h, false); this.aim(v); this.draw(); return c;
  }
}
