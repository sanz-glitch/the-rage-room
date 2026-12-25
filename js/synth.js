// Stand-in smash sounds, built from noise, pings and thuds. No files needed.
// Each recipe returns a Float32Array at 44100 Hz.
export const RATE = 44100;
const R = Math.random, TAU = Math.PI * 2;
const rnd = (a, b) => a + (b - a) * R();
const buf = (s) => new Float32Array(Math.ceil(s * RATE));

// Filtered noise burst. type: 'bp' | 'hp' | 'lp'
function noise(out, at, dur, type, f0, f1, q, gain, shape = 6) {
  const n = Math.floor(dur * RATE), o = Math.floor(at * RATE);
  let low = 0, band = 0;
  for (let i = 0; i < n && o + i < out.length; i++) {
    const t = i / n, f = f0 * Math.pow(f1 / f0, t), g = 2 * Math.sin(Math.PI * Math.min(f, 10500) / RATE);
    const x = R() * 2 - 1;
    low += g * band; const high = x - low - q * band; band += g * high;
    const s = type === 'bp' ? band * q : type === 'hp' ? high : low;
    out[o + i] += s * gain * Math.exp(-shape * t) * Math.min(1, i / 24);
  }
}
// A struck ping that dies away
function ping(out, at, f, dec, gain) {
  const o = Math.floor(at * RATE), n = Math.min(out.length - o, Math.floor(dec * 7 * RATE)), w = (TAU * f) / RATE, p = R() * TAU, k = 1 / (dec * RATE);
  for (let i = 0; i < n; i++) out[o + i] += Math.sin(w * i + p) * gain * Math.exp(-i * k) * Math.min(1, i / 12);
}
// A low body hit that drops in pitch
function thud(out, at, f, dec, gain) {
  const o = Math.floor(at * RATE), n = Math.min(out.length - o, Math.floor(dec * 6 * RATE));
  let p = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE; p += (TAU * f * (1 + 1.4 * Math.exp(-t * 60))) / RATE;
    out[o + i] += Math.sin(p) * gain * Math.exp(-t / dec) * Math.min(1, i / 30);
  }
}
const click = (o, at, g, f = 3200) => noise(o, at, rnd(0.004, 0.012), 'bp', f, f * 0.7, 0.9, g, 4);
// Lots of little bits landing
function tinkle(o, at, n, spread, lo, hi, dec, gain) {
  for (let i = 0; i < n; i++) {
    const t = at - Math.log(1 - R() * 0.98) * spread * 0.32, f = lo * Math.pow(hi / lo, R()), g = gain * rnd(0.25, 1) * Math.exp(-(t - at) / spread);
    ping(o, t, f, rnd(dec * 0.4, dec), g); ping(o, t, f * rnd(1.45, 1.62), dec * 0.4, g * 0.6); if (R() < 0.5) click(o, t, g * 1.3, Math.min(f * 1.2, 8000));
  }
}
// Paper and cloth are many tiny grains
function grains(o, at, dur, rate0, rate1, lo, hi, gain, len = 0.006) {
  let t = 0;
  while (t < dur) {
    const u = t / dur, f = lo * Math.pow(hi / lo, R());
    noise(o, at + t, len * rnd(0.6, 1.8), 'bp', f, f * 0.8, 1.1, gain * rnd(0.3, 1) * (0.5 + u) * Math.min(1, (1 - u) * 6), 3);
    t += rnd(0.4, 1.6) / (rate0 + (rate1 - rate0) * u);
  }
}

// Put one sound inside another
function mix(o, s, at = 0, gain = 1) { const n = Math.floor(at * RATE); for (let i = 0; i < s.length && n + i < o.length; i++) o[n + i] += s[i] * gain; }
// A tone. f: pitch over time, amp: loudness over time, wave: its colour
function tone(o, at, dur, f, amp, wave = Math.sin) { const n = Math.floor(at * RATE); let a = 0; for (let i = 0; i < dur * RATE && n + i < o.length; i++) { const t = i / RATE; a += (f(t) / RATE) * TAU; o[n + i] += wave(a) * amp(t) * Math.min(1, t * 120) * Math.min(1, (dur - t) * 60); } }
const reed = (a) => Math.tanh((Math.sin(a) + 0.7 * Math.sin(a * 2) + 0.55 * Math.sin(a * 3) + 0.3 * Math.sin(a * 4)) * 1.3), brass = (a) => Math.tanh((Math.sin(a) + 0.5 * Math.sin(a * 2) + 0.35 * Math.sin(a * 3)) * 1.1), square = (a) => Math.sign(Math.sin(a));
// Something round and metal, spinning down on the bench: faster and faster, then still
function spin(o, at, f, dur, gain) { let t = 0; while (t < dur) { const k = t / dur; for (const m of [1, 2.32, 3.9]) ping(o, at + t, f * m * rnd(0.99, 1.01), 0.035, (gain * (1 - k * 0.75)) / m); t += 0.115 * (1 - k) + 0.014; } }

const RECIPES = {
  glass() { const o = buf(1.3); click(o, 0, 1.1, 5200); noise(o, 0, 0.09, 'hp', 3400, 3000, 0.7, 0.5, 5); noise(o, 0.004, 0.16, 'bp', 6200, 4200, 0.6, 0.8, 5); tinkle(o, 0.01, 46, 0.42, 2300, 8800, 0.07, 0.11); thud(o, 0, 190, 0.03, 0.3); return o; },
  vase() { const o = buf(1.9); click(o, 0, 1.2, 4200); for (let i = 0; i < 4; i++) click(o, 0.02 + i * 0.022, 0.7, 3800); noise(o, 0.09, 0.2, 'hp', 2600, 2400, 0.7, 0.55, 4); noise(o, 0.09, 0.3, 'bp', 5200, 3200, 0.6, 0.9, 4.5); tinkle(o, 0.1, 74, 0.62, 1700, 8200, 0.1, 0.1); thud(o, 0.09, 150, 0.05, 0.45); return o; },
  plate() { const o = buf(1.3); click(o, 0, 1.2, 3000); noise(o, 0, 0.11, 'bp', 3600, 2200, 0.7, 1.0, 5); for (const f of [980, 1510, 2230, 3170]) ping(o, 0, f * rnd(0.96, 1.05), 0.05, 0.2); tinkle(o, 0.03, 24, 0.42, 1100, 5200, 0.045, 0.16); thud(o, 0, 170, 0.045, 0.5); return o; },
  mug() { const o = buf(1.1); click(o, 0, 1.3, 1900); noise(o, 0, 0.1, 'bp', 2100, 1300, 0.7, 1.1, 5); for (const f of [620, 940, 1420]) ping(o, 0, f * rnd(0.96, 1.05), 0.032, 0.3); tinkle(o, 0.04, 13, 0.36, 700, 3000, 0.03, 0.2); thud(o, 0, 130, 0.06, 0.7); return o; },
  clock() { const o = buf(2.3); click(o, 0, 1, 2600); thud(o, 0, 150, 0.05, 0.6); for (let k = 0; k < 13; k++) { const t = 0.02 + k * 0.047, g = 0.2 * Math.exp(-k * 0.22); for (const m of [1, 1.51, 2.09, 2.76, 3.7]) ping(o, t, 1240 * m, 0.24 / m, g / m); } for (const m of [1, 1.49, 2.2]) ping(o, 0.62, 905 * m, 0.42 / m, 0.13 / m); tinkle(o, 0.08, 20, 0.6, 1500, 5200, 0.05, 0.09); for (let i = 0; i < 6; i++) { const t = 0.1 + i * 0.09; for (let j = 0; j < 4; j++) ping(o, t + j * 0.011, 700 + j * 260 + i * 60, 0.02, 0.09); } return o; },
  router() { const o = buf(1); for (let i = 0; i < 5; i++) click(o, i * rnd(0.012, 0.03), 1.1, rnd(1500, 3200)); thud(o, 0, 170, 0.04, 0.6); noise(o, 0.01, 0.09, 'bp', 1800, 1100, 0.7, 0.9, 5); tinkle(o, 0.08, 9, 0.4, 700, 2400, 0.018, 0.2); zap(o, 0.12, 0.38, 0.26); return o; },
  phone() { const o = buf(1.1); click(o, 0, 1.4, 5200); for (let i = 0; i < 7; i++) click(o, 0.012 + i * 0.014, 0.6, rnd(3800, 7200)); noise(o, 0.01, 0.07, 'hp', 4200, 4000, 0.8, 0.45, 5); tinkle(o, 0.04, 18, 0.26, 3200, 9000, 0.03, 0.09); thud(o, 0, 210, 0.03, 0.45); for (let i = 0; i < 3; i++) thud(o, 0.42 + i * 0.15, 158, 0.035, 0.22 - i * 0.06); return o; },
  laptop() { const o = buf(1.5); thud(o, 0, 120, 0.07, 0.8); for (let i = 0; i < 8; i++) click(o, i * rnd(0.008, 0.028), 1.1, rnd(1300, 3600)); noise(o, 0, 0.16, 'bp', 2300, 1200, 0.7, 1.0, 4); noise(o, 0.03, 0.1, 'hp', 4200, 3600, 0.8, 0.35, 5); tinkle(o, 0.12, 36, 0.55, 1100, 3600, 0.012, 0.24); zap(o, 0.25, 0.3, 0.16); return o; },
  printer() { const o = buf(2.2); thud(o, 0, 72, 0.17, 1.1); thud(o, 0.05, 108, 0.1, 0.7); for (const f of [212, 334, 471, 706, 1010]) ping(o, 0, f * rnd(0.97, 1.04), 0.09, 0.22); for (let i = 0; i < 10; i++) click(o, i * rnd(0.01, 0.035), 1.1, rnd(900, 2800)); noise(o, 0, 0.3, 'bp', 1500, 700, 0.7, 1.1, 4); const a = Math.floor(0.3 * RATE), n = Math.floor(0.62 * RATE); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n, x = (R() * 2 - 1) * (Math.sin((TAU * (27 - 15 * t) * i) / RATE) > 0.1 ? 1 : 0.12); lp += 0.16 * (x - lp); o[a + i] += lp * 0.85 * (1 - t); } grains(o, 0.45, 1.1, 150, 45, 2200, 6200, 0.34); tinkle(o, 0.2, 14, 0.6, 500, 1900, 0.025, 0.2); return o; },
  portrait() { const o = buf(1.6); thud(o, 0, 185, 0.05, 0.9); for (const f of [270, 432, 690]) ping(o, 0, f, 0.035, 0.4); for (let i = 0; i < 4; i++) click(o, 0.008 + i * 0.02, 1, rnd(900, 1900)); noise(o, 0.03, 0.18, 'bp', 5400, 3400, 0.6, 0.7, 5); tinkle(o, 0.05, 40, 0.5, 2100, 8200, 0.07, 0.09); thud(o, 0.36, 150, 0.04, 0.4); return o; },
  paper() { const o = buf(0.5); grains(o, 0, 0.4, 420, 900, 2400, 7600, 0.62, 0.005); noise(o, 0, 0.42, 'bp', 3600, 5600, 1.1, 0.3, 1.2); return o; },
  cloth() { const o = buf(0.75); grains(o, 0, 0.62, 95, 260, 900, 3300, 1.0, 0.007); noise(o, 0, 0.64, 'bp', 1300, 2300, 1.0, 0.36, 1.1); return o; },
  stretch() { const o = buf(0.35); grains(o, 0, 0.3, 40, 70, 500, 1500, 0.34, 0.01); return o; },
  crumple() { const o = buf(0.4); grains(o, 0, 0.32, 120, 50, 2200, 7000, 0.5, 0.004); return o; },

  // hits that don't break it yet
  tapGlass() { const o = buf(0.4); click(o, 0, 0.6, 5000); ping(o, 0, 2350, 0.07, 0.25); ping(o, 0, 3900, 0.04, 0.15); return o; },
  tapCeramic() { const o = buf(0.3); click(o, 0, 0.8, 2200); ping(o, 0, 1180, 0.03, 0.3); thud(o, 0, 220, 0.03, 0.4); for (let i = 0; i < 3; i++) click(o, 0.03 + i * 0.02, 0.4, 3200); return o; },
  tapPlastic() { const o = buf(0.35); thud(o, 0, 175, 0.04, 0.8); click(o, 0, 0.9, 1700); for (let i = 0; i < 3; i++) click(o, 0.015 + i * 0.022, 0.55, rnd(1500, 2900)); return o; },
  tapMetal() { const o = buf(0.9); click(o, 0, 0.8, 2600); thud(o, 0, 190, 0.035, 0.5); for (const m of [1, 1.51, 2.09, 2.76]) ping(o, 0, 1240 * m, 0.18 / m, 0.2 / m); return o; },
  tapHeavy() { const o = buf(0.6); thud(o, 0, 82, 0.11, 1.1); for (const f of [212, 334, 471]) ping(o, 0, f, 0.05, 0.22); for (let i = 0; i < 4; i++) click(o, 0.01 + i * 0.02, 0.7, rnd(900, 2300)); return o; },
  tapFrame() { const o = buf(0.5); thud(o, 0, 205, 0.04, 0.8); ping(o, 0, 430, 0.03, 0.4); for (let i = 0; i < 5; i++) click(o, 0.02 + i * 0.018, 0.5, rnd(4200, 7000)); return o; },
  tapSoft() { const o = buf(0.25); noise(o, 0, 0.09, 'lp', 700, 300, 0.9, 0.9, 5); grains(o, 0, 0.08, 150, 60, 1500, 4200, 0.25); return o; },
  wall() { const o = buf(0.5); thud(o, 0, 92, 0.08, 1); noise(o, 0, 0.07, 'lp', 1400, 500, 0.9, 0.8, 5); tinkle(o, 0.06, 8, 0.3, 500, 1500, 0.01, 0.12); return o; },

  // moving about
  throw() { const o = buf(0.55); noise(o, 0, 0.5, 'bp', 420, 1900, 0.9, 1, 1.4); noise(o, 0.02, 0.4, 'bp', 900, 3000, 1.2, 0.5, 2); for (let i = 0; i < o.length; i++) o[i] *= Math.sin((Math.PI * i) / o.length) ** 0.7; return o; },
  whoosh() { const o = buf(0.26); const n = o.length; let lo = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / n, g = 2 * Math.sin((Math.PI * (350 + 1500 * Math.sin(Math.PI * t))) / RATE), x = R() * 2 - 1; lo += g * b; b += g * (x - lo - 0.9 * b); o[i] = b * 0.5 * Math.sin(Math.PI * t) ** 2; } return o; },
  lift() { const o = buf(0.12); click(o, 0, 0.4, 1800); noise(o, 0, 0.06, 'bp', 1200, 900, 0.9, 0.25, 4); return o; },
  heave() { const o = buf(0.4); thud(o, 0, 95, 0.06, 0.5); noise(o, 0.02, 0.32, 'bp', 520, 380, 1.1, 0.7, 2.5); return o; },
  land() { const o = buf(0.3); thud(o, 0, 118, 0.06, 0.8); noise(o, 0, 0.05, 'lp', 900, 400, 0.9, 0.5, 5); return o; },
  bits() { const o = buf(0.5); tinkle(o, 0, 7, 0.24, 1400, 5400, 0.03, 0.16); return o; },
  lights() { const o = buf(0.16); click(o, 0, 0.9, 1500); click(o, 0.035, 0.6, 2300); thud(o, 0, 240, 0.015, 0.4); return o; },
  bulb() { const o = buf(1.3); thud(o, 0, 240, 0.03, 1.1); noise(o, 0, 0.05, 'hp', 2500, 2500, 0.8, 0.9, 5); tinkle(o, 0.03, 34, 0.5, 3200, 9200, 0.05, 0.09); zap(o, 0.05, 0.3, 0.4); return o; },
  broom() { const o = buf(0.42); const n = o.length; let lo = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / n, g = 2 * Math.sin((Math.PI * (2400 + 900 * t)) / RATE), x = R() * 2 - 1; lo += g * b; b += g * (x - lo - 0.8 * b); o[i] = b * 0.3 * Math.sin(Math.PI * t) ** 1.5; } tinkle(o, 0.08, 6, 0.16, 1200, 4200, 0.02, 0.07); return o; },
  boom() { const o = buf(0.7); thud(o, 0, 62, 0.16, 1.2); thud(o, 0.012, 118, 0.07, 0.7); noise(o, 0, 0.12, 'lp', 900, 200, 0.8, 0.7, 5); for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * 1.8); return o; },
  blast() { const o = buf(2.4); thud(o, 0, 46, 0.34, 1.6); thud(o, 0.02, 84, 0.18, 1.1); noise(o, 0, 0.1, 'hp', 1400, 900, 0.7, 1.2, 4); noise(o, 0, 0.9, 'bp', 700, 130, 0.6, 2.2, 5); noise(o, 0.05, 1.7, 'lp', 520, 90, 0.8, 1.3, 4); tinkle(o, 0.2, 26, 0.9, 700, 3600, 0.03, 0.12); for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * 1.9); return o; },
  splat() { const o = buf(0.6); click(o, 0, 1.2, 1300); noise(o, 0, 0.14, 'bp', 1500, 380, 0.6, 1.3, 5); for (let i = 0; i < 12; i++) noise(o, 0.03 + i * rnd(0.015, 0.04), 0.03, 'bp', rnd(500, 1500), 300, 1.4, 0.5, 4); thud(o, 0, 130, 0.04, 0.6); return o; },
  coins() { const o = buf(1.5); for (let i = 0; i < 30; i++) { const t = 0.02 + Math.random() ** 1.6 * 1.1, f = rnd(2300, 5200), g = 0.32 * Math.exp(-t * 1.4); ping(o, t, f, 0.09, g); ping(o, t, f * 1.52, 0.06, g * 0.6); click(o, t, g, 4200); } return o; },
  fuse() { const o = buf(0.5); let h = 0; for (let i = 0; i < o.length; i++) { const x = R() * 2 - 1; h += 0.4 * (x - h); o[i] = (x - h) * 0.4 * (R() < 0.6 ? 1 : 0.2) * Math.sin((Math.PI * i) / o.length); } return o; },
  pot() { const o = buf(1); click(o, 0, 1.2, 1300); thud(o, 0, 165, 0.04, 0.8); noise(o, 0, 0.1, 'bp', 1700, 900, 0.7, 1.1, 5); for (const f of [480, 760, 1130]) ping(o, 0, f, 0.03, 0.3); tinkle(o, 0.03, 15, 0.34, 600, 2300, 0.02, 0.14); return o; },
  slap() { const o = buf(0.4); click(o, 0, 1.1, 1500); noise(o, 0, 0.06, 'bp', 1100, 380, 0.7, 1.3, 5); thud(o, 0, 150, 0.06, 1); thud(o, 0.01, 88, 0.12, 0.7); return o; },
  boing() { const o = buf(0.8); let a = 0, b = 0; for (let i = 0; i < o.length; i++) { const t = i / RATE, f = 150 + 95 * Math.sin(t * 46) * Math.exp(-t * 5) + 60 * Math.exp(-t * 9); a += (f / RATE) * Math.PI * 2; b += ((f * 2.02) / RATE) * Math.PI * 2; o[i] = (Math.sin(a) + 0.35 * Math.sin(b)) * 0.5 * Math.exp(-t * 5.2) * Math.min(1, t * 200); } return o; },
  squeak() { const o = buf(0.3); let a = 0; for (let i = 0; i < o.length; i++) { const t = i / RATE; a += ((820 + 900 * t + 60 * Math.sin(t * 210)) / RATE) * Math.PI * 2; o[i] = Math.tanh(Math.sin(a) * 1.6) * 0.3 * Math.sin((Math.PI * i) / o.length); } return o; },
  deflate() { const o = buf(1.9); let a = 0, h = 0; for (let i = 0; i < o.length; i++) { const t = i / RATE, f = 215 - 70 * t + 34 * Math.sin(t * 31) + 90 * Math.max(0, t - 1.3); a += f / RATE; const saw = (a % 1) * 2 - 1, x = R() * 2 - 1; h += 0.3 * (x - h); o[i] = Math.tanh(saw * 2.4 + h * 1.4) * 0.5 * Math.min(1, t * 30) * Math.max(0, 1 - (t / 1.9) ** 3); } return o; },
  breath() { const o = buf(3.4); let l = 0, m = 0; for (let i = 0; i < o.length; i++) { const k = i / o.length, x = R() * 2 - 1; l += (0.05 + 0.09 * Math.sin(k * Math.PI)) * (x - l); m += 0.012 * (l - m); o[i] = (l - m) * 1.5 * Math.sin(k * Math.PI) ** 1.4; } return o; },
  // The things that belong to one reason. Each one has a sound of its own.
  report() { const o = buf(0.6); grains(o, 0, 0.44, 300, 700, 900, 3600, 0.75, 0.008); noise(o, 0, 0.46, 'bp', 1900, 3300, 1, 0.42, 1.2); return o; },
  keyboard() { const o = buf(1.3); thud(o, 0, 135, 0.05, 0.9); noise(o, 0, 0.08, 'bp', 2000, 1200, 0.7, 0.9, 5); let t = 0.02; for (let i = 0; i < 30; i++) { click(o, t, rnd(0.35, 0.9) * Math.exp(-t * 1.5), rnd(1700, 4600)); if (i % 4 === 0) thud(o, t, rnd(260, 460), 0.012, 0.3 * Math.exp(-t)); t += rnd(0.012, 0.05); } ping(o, 0.02, 740, 0.05, 0.12); return o; },
  monitor() { const o = buf(1.5); click(o, 0, 1.4, 4600); for (let i = 0; i < 6; i++) click(o, 0.01 + i * 0.016, 0.7, rnd(3600, 6800)); thud(o, 0, 130, 0.06, 0.8); tinkle(o, 0.03, 16, 0.3, 2800, 8000, 0.03, 0.1); tone(o, 0.24, 0.24, () => 880, (t) => 0.22 * Math.exp(-t * 7)); tone(o, 0.42, 0.9, (t) => 660 * (1 - t * 0.55), (t) => 0.26 * Math.exp(-t * 3)); return o; },
  whiteboard() { const o = buf(1.4); thud(o, 0, 175, 0.05, 0.9); click(o, 0, 1, 2300); for (const f of [330, 515, 890, 1340]) ping(o, 0, f, 0.05, 0.28); tone(o, 0.12, 0.34, (t) => 2050 + 900 * Math.sin(t * 9) + 130 * Math.sin(t * 260), (t) => 0.2 * (1 - t * 2), (a) => Math.tanh(Math.sin(a) * 2)); for (let i = 0; i < 4; i++) { const t = 0.42 + i * 0.13 * (1 - i * 0.12); thud(o, t, 240, 0.02, 0.4 / (i + 1)); ping(o, t, 1100, 0.03, 0.2 / (i + 1)); } return o; },
  trophy() { const o = buf(2.3); mix(o, RECIPES.clang(), 0, 0.42); [[0.24, 311], [0.5, 294], [0.76, 277], [1.02, 262]].forEach(([at, f], i) => tone(o, at, i === 3 ? 1 : 0.23, (t) => f * (1 + (i === 3 ? 0.022 * Math.sin(t * 34) - t * 0.05 : 0)), (t) => 0.27 * (i === 3 ? Math.exp(-t * 1.7) : 1), brass)); return o; },
  cards() { const o = buf(2); mix(o, RECIPES.wood(), 0, 0.85); [[0.16, 0.15, 587], [0.31, 0.15, 698], [0.46, 0.16, 784], [0.62, 1.15, 698]].forEach(([at, d, f], i) => tone(o, at, d, (t) => f * (1 + 0.012 * Math.sin(t * 38) - (i === 3 ? Math.max(0, t - 0.2) * 0.42 : 0)), (t) => 0.2 * (i === 3 ? Math.exp(-t * 1.9) : 1), reed)); return o; },
  tray() { const o = buf(1.9); thud(o, 0, 190, 0.05, 0.8); click(o, 0, 1.2, 2600); for (const m of [1, 1.6, 2.4, 3.3]) ping(o, 0, 470 * m, 0.22 / m, 0.4 / m); for (let i = 0; i < 9; i++) { const t = 0.05 + i * rnd(0.05, 0.11), f = rnd(1150, 1900); ping(o, t, f, 0.05, 0.3 * Math.exp(-t * 1.6)); ping(o, t, f * 2.7, 0.02, 0.14 * Math.exp(-t * 1.6)); click(o, t, 0.4, 3300); } noise(o, 0.05, 0.3, 'bp', 1300, 420, 0.7, 0.9, 4); return o; },
  sharma() { const o = buf(1.7); mix(o, RECIPES.portrait(), 0, 0.85); for (let i = 0; i < 60; i++) { const t = 0.12 + Math.random() * 0.95; noise(o, t, 0.022, 'bp', rnd(1000, 1900), 900, 1, 0.75 * Math.exp(-(t - 0.12) * 2.6), 4); } return o; },
  bottle() { const o = buf(0.8); mix(o, RECIPES.crunch(), 0, 0.9); tone(o, 0, 0.16, (t) => 260 + t * 1900, (t) => 0.5 * Math.exp(-t * 16)); for (let i = 0; i < 3; i++) ping(o, 0.32 + i * 0.12, 520 + i * 40, 0.02, 0.3 / (i + 1)); return o; },
  remote() { const o = buf(0.95); for (let i = 0; i < 5; i++) click(o, i * rnd(0.012, 0.028), 1.1, rnd(1700, 3400)); thud(o, 0, 210, 0.03, 0.6); noise(o, 0.07, 0.34, 'hp', 2600, 3400, 0.8, 0.5, 0.9); tone(o, 0.41, 0.28, (t) => 3200 * Math.exp(-t * 15) + 60, (t) => 0.4 * Math.exp(-t * 11)); return o; },
  tiffin() { const o = buf(2.4); click(o, 0, 1.1, 2100); thud(o, 0, 150, 0.06, 0.9); for (const m of [1, 1.52, 2.4]) ping(o, 0, 610 * m, 0.2 / m, 0.4 / m); spin(o, 0.18, 640, 1.15, 0.3); spin(o, 0.42, 860, 1.05, 0.22); spin(o, 0.7, 540, 1.3, 0.22); return o; },
  ink() { const o = buf(1.1); click(o, 0, 1.1, 1700); mix(o, RECIPES.splat(), 0, 0.7); for (let i = 0; i < 4; i++) tone(o, 0.1 + i * 0.15, 0.12, (t) => 300 + i * 90 + t * (i % 2 ? -1200 : 2600), (t) => 0.34 * Math.exp(-t * 14)); for (let i = 0; i < 4; i++) noise(o, 0.1 + i * 0.15, 0.08, 'bp', 2200, 700, 0.8, 0.6, 4); return o; },
  tower() { const o = buf(2.5); mix(o, RECIPES.printer(), 0, 0.8); tone(o, 0.1, 2.2, (t) => 46 + 190 * Math.exp(-t * 1.5), (t) => 0.32 * Math.exp(-t * 1.1), (a) => Math.tanh((Math.sin(a) + 0.6 * Math.sin(a * 3.02)) * 1.2)); for (let i = 0; i < 16; i++) click(o, 0.12 + (i * i) * 0.0075 + i * 0.02, 0.4 * Math.exp(-i * 0.12), 1300); return o; },
  tv() { const o = buf(1.8); mix(o, RECIPES.screen(), 0, 0.85); tone(o, 0.05, 1.3, (t) => 5200 * Math.exp(-t * 2.6) + 90, (t) => 0.12 * Math.exp(-t * 1.6)); noise(o, 0.1, 0.7, 'hp', 3000, 1200, 0.8, 0.3, 2.4); return o; },
  planets() { const o = buf(1.5); mix(o, RECIPES.foam(), 0, 0.85); for (const [f, g] of [[320, 0.09], [430, 0.12], [560, 0.075]]) { let t = rnd(0.2, 0.32), d = g * 2; for (let i = 0; i < 7; i++) { thud(o, t, f, 0.013, 0.5 * Math.exp(-i * 0.35)); ping(o, t, f * 2.4, 0.012, 0.16 * Math.exp(-i * 0.35)); t += d; d *= 0.76; } } return o; },
  register() { const o = buf(1.1); thud(o, 0, 74, 0.13, 1.3); thud(o, 0.012, 150, 0.04, 0.8); noise(o, 0, 0.13, 'lp', 1500, 300, 0.8, 1, 5); for (let i = 0; i < 12; i++) { const t = 0.12 + i * 0.045; noise(o, t, 0.034, 'bp', rnd(900, 2100), 800, 1, 0.42 * Math.exp(-t * 2), 4); } for (const t of [0.5, 0.64]) { thud(o, t, 190, 0.02, 0.4); click(o, t, 0.4, 1200); } return o; },
  answers() { const o = buf(1.3); tone(o, 0, 0.5, (t) => 196 * (1 + 0.6 * Math.exp(-t * 26)), (t) => 0.55 * Math.exp(-t * 8), (a) => Math.sin(a) + 0.4 * Math.sin(a * 2) + 0.2 * Math.sin(a * 5)); click(o, 0, 0.9, 2600); mix(o, RECIPES.flutter(), 0.05, 0.8); return o; },
  lab() { const o = buf(1.9); mix(o, RECIPES.screen(), 0, 0.75); for (const [at, d, k] of [[0.2, 0.2, 1], [0.42, 0.09, 1], [0.52, 0.09, 1], [0.62, 0.8, 0.7]]) for (const f of [523, 659, 392]) tone(o, at, d, (t) => f * k * (1 - (d > 0.5 ? t * 0.3 : 0)), (t) => 0.13 * Math.exp(-t * 2.4)); return o; },
  kettle() { const o = buf(2); click(o, 0, 1.2, 1700); thud(o, 0, 125, 0.07, 1); for (const m of [1, 1.41, 2.13, 3.1]) ping(o, 0, 340 * m, 0.3 / m, 0.42 / m); for (let i = 0; i < 4; i++) ping(o, 0.18 + i * 0.13, rnd(330, 420), 0.05, 0.25 / (i + 1)); tone(o, 0.1, 1.5, (t) => 1950 * (1 - t * 0.42) + 26 * Math.sin(t * 70), (t) => 0.17 * Math.exp(-t * 1.9)); noise(o, 0.1, 1.2, 'bp', 3600, 1400, 0.9, 0.3, 2.4); return o; },
  calculator() { const o = buf(1); for (let i = 0; i < 6; i++) click(o, i * rnd(0.01, 0.026), 1, rnd(2200, 4400)); thud(o, 0, 235, 0.025, 0.6); [1320, 1560, 1760].forEach((f, i) => tone(o, 0.12 + i * 0.085, 0.06, () => f, () => 0.13, square)); tone(o, 0.42, 0.36, () => 294, (t) => 0.15 * (1 - t * 2), square); return o; },
  candle() { const o = buf(1.9); mix(o, RECIPES.glass(), 0, 0.75); noise(o, 0.12, 0.6, 'bp', 700, 380, 0.8, 0.7, 3); [1568, 2093, 1760, 2637].forEach((f, i) => { ping(o, 0.42 + i * 0.16, f, 0.2, 0.16); ping(o, 0.42 + i * 0.16, f * 2.76, 0.07, 0.05); }); return o; },
  teddy() { const o = buf(0.95); mix(o, RECIPES.cloth(), 0.04, 0.7); thud(o, 0, 115, 0.05, 0.7); tone(o, 0.02, 0.17, (t) => 760 + 2500 * t, (t) => 0.4 * Math.sin((t / 0.17) * Math.PI), (a) => Math.tanh(Math.sin(a) * 1.7)); tone(o, 0.24, 0.42, (t) => 1080 - 1350 * t + 40 * Math.sin(t * 120), (t) => 0.34 * Math.exp(-t * 4), (a) => Math.tanh(Math.sin(a) * 1.7)); return o; },
  cone() { const o = buf(1.1); tone(o, 0, 0.5, (t) => 118 + 150 * Math.exp(-t * 20) + 22 * Math.sin(t * 60) * Math.exp(-t * 6), (t) => 0.8 * Math.exp(-t * 8), (a) => Math.sin(a) + 0.35 * Math.sin(a * 2)); click(o, 0, 0.9, 1100); grains(o, 0.02, 0.2, 70, 30, 500, 1900, 0.8, 0.009); for (let i = 0; i < 3; i++) thud(o, 0.36 + i * 0.16, 175 - i * 12, 0.03, 0.5 / (i + 1)); return o; },
  plant() { const o = buf(1.3); thud(o, 0, 135, 0.06, 1); click(o, 0, 1.1, 1500); noise(o, 0, 0.12, 'bp', 1500, 800, 0.7, 1, 5); for (const f of [410, 650, 980]) ping(o, 0, f, 0.028, 0.28); tinkle(o, 0.04, 9, 0.3, 500, 1700, 0.015, 0.14); grains(o, 0.1, 0.75, 130, 26, 2600, 8200, 0.42, 0.004); noise(o, 0.1, 0.5, 'lp', 900, 300, 0.8, 0.4, 3); return o; },
  tapKeys() { const o = buf(0.35); thud(o, 0, 170, 0.03, 0.6); for (let i = 0; i < 7; i++) click(o, i * rnd(0.012, 0.03), 0.8, rnd(1800, 4300)); return o; },
  tapHollow() { const o = buf(0.4); tone(o, 0, 0.22, (t) => 165 + 90 * Math.exp(-t * 30), (t) => 0.8 * Math.exp(-t * 15)); click(o, 0, 0.6, 1200); return o; },
  tapBell() { const o = buf(0.9); click(o, 0, 0.7, 2600); for (const m of [1, 1.51, 2.76]) ping(o, 0, 1560 * m, 0.2 / m, 0.3 / m); thud(o, 0, 190, 0.03, 0.4); return o; },
  note() { const o = buf(0.9); ping(o, 0, 659, 0.16, 0.4); ping(o, 0, 1318, 0.08, 0.16); ping(o, 0, 1977, 0.04, 0.06); return o; },
  wood() { const o = buf(0.9); thud(o, 0, 165, 0.06, 1); for (let i = 0; i < 7; i++) click(o, i * rnd(0.01, 0.03), 1.1, rnd(700, 1700)); noise(o, 0.01, 0.14, 'bp', 1100, 600, 0.8, 0.9, 5); for (const f of [240, 385, 610]) ping(o, 0, f * rnd(0.95, 1.05), 0.04, 0.35); tinkle(o, 0.1, 7, 0.3, 500, 1500, 0.01, 0.12); return o; },
  clang() { const o = buf(2); click(o, 0, 1.2, 2400); thud(o, 0, 170, 0.05, 0.7); for (let k = 0; k < 4; k++) { const t = k * rnd(0.09, 0.15), g = 0.42 * Math.exp(-k * 0.7); for (const m of [1, 1.48, 2.21, 2.94, 4.1]) ping(o, t, rnd(560, 760) * m, 0.24 / m, g / m); click(o, t, g * 1.6, 2800); } for (let i = 0; i < 9; i++) ping(o, 0.5 + i * 0.075 * (1 - i * 0.05), rnd(900, 1300), 0.035, 0.12 * (1 - i / 10)); return o; },
  crunch() { const o = buf(0.7); grains(o, 0, 0.34, 90, 40, 700, 3400, 1.2, 0.009); for (let i = 0; i < 6; i++) click(o, i * rnd(0.02, 0.05), 0.9, rnd(900, 2600)); thud(o, 0, 150, 0.03, 0.5); return o; },
  flutter() { const o = buf(1.1); thud(o, 0, 120, 0.05, 0.9); noise(o, 0, 0.1, 'lp', 1100, 500, 0.8, 0.9, 5); for (let i = 0; i < 26; i++) { const t = 0.03 + i * rnd(0.018, 0.036); noise(o, t, 0.03, 'bp', rnd(1600, 4200), 1500, 1, 0.42 * Math.exp(-t * 1.8), 4); } return o; },
  screen() { const o = buf(1.6); thud(o, 0, 78, 0.16, 1.4); noise(o, 0, 0.2, 'lp', 1500, 240, 0.8, 1.3, 5); click(o, 0, 1.2, 3600); tinkle(o, 0.03, 34, 0.5, 1900, 7600, 0.05, 0.12); zap(o, 0.09, 0.26, 0.4); return o; },
  ring() { const o = buf(1.7); for (let i = 0; i < 5; i++) click(o, i * rnd(0.012, 0.03), 1.1, rnd(1300, 3000)); thud(o, 0, 165, 0.05, 0.8); for (let k = 0; k < 16; k++) { const t = 0.03 + k * 0.05, g = 0.26 * Math.exp(-k * 0.17); ping(o, t, 1480 - k * 14, 0.05, g); ping(o, t, 1870 - k * 18, 0.045, g * 0.8); } return o; },
  zapped() { const o = buf(1.1); click(o, 0, 1.2, 2200); thud(o, 0, 118, 0.07, 0.8); zap(o, 0, 0.16, 0.8); zap(o, 0.22, 0.1, 0.6); zap(o, 0.42, 0.28, 0.45); for (let i = 0; i < 4; i++) click(o, 0.05 + i * 0.05, 0.7, rnd(1500, 3800)); return o; },
  beeps() { const o = buf(1.3); click(o, 0, 1.1, 2100); thud(o, 0, 180, 0.05, 0.8); for (const f of [420, 760, 1130]) ping(o, 0, f, 0.07, 0.3); let a = 0; for (let i = 0; i < o.length; i++) { const t = i / RATE; if (t > 0.12) { const n = Math.floor((t - 0.12) / 0.13), f = 1250 * Math.pow(0.84, n); a += (f / RATE) * TAU; if ((t - 0.12) % 0.13 < 0.085 && n < 7) o[i] += Math.sign(Math.sin(a)) * 0.13 * (1 - n / 8); } } return o; },
  powerdown() { const o = buf(1.2); thud(o, 0, 130, 0.06, 0.9); for (let i = 0; i < 4; i++) click(o, i * 0.02, 0.9, rnd(1200, 2600)); let a = 0; for (let i = 0; i < o.length; i++) { const t = i / RATE; a += ((620 * Math.exp(-t * 3.1) + 46) / RATE) * TAU; o[i] += (Math.sin(a) + 0.3 * Math.sin(a * 2)) * 0.36 * Math.exp(-t * 2.2) * Math.min(1, t * 60); } return o; },
  foam() { const o = buf(0.8); grains(o, 0, 0.42, 210, 60, 1500, 5200, 0.6, 0.006); for (let i = 0; i < 5; i++) { const t = i * rnd(0.03, 0.07); ping(o, t, rnd(1500, 2600), 0.02, 0.16); click(o, t, 0.6, 1500); } for (let i = 0; i < 7; i++) thud(o, 0.16 + i * rnd(0.04, 0.08), rnd(260, 420), 0.014, 0.3); return o; },
  cuckoo() { const o = buf(1.7); for (let i = 0; i < 5; i++) click(o, i * rnd(0.012, 0.03), 1, rnd(700, 1800)); thud(o, 0, 170, 0.06, 0.9); noise(o, 0, 0.12, 'bp', 1200, 700, 0.8, 0.8, 5); let a = 0; for (let i = 0; i < o.length; i++) { const t = i / RATE - 0.2, one = t > 0 && t < 0.2, two = t > 0.3 && t < 1.2, u = two ? t - 0.3 : t; if (!one && !two) continue; const f = one ? 660 : 523 * (1 - Math.max(0, u - 0.22) * 0.62); a += (f / RATE) * TAU; o[i] += (Math.sin(a) + 0.18 * Math.sin(a * 2)) * 0.34 * Math.min(1, u * 60) * (one ? Math.min(1, (0.2 - t) * 40) : Math.exp(-u * 3)); } return o; },
  honk() { const o = buf(1.3); thud(o, 0, 128, 0.07, 1); for (let i = 0; i < 6; i++) click(o, i * rnd(0.01, 0.03), 1, rnd(1000, 2600)); noise(o, 0, 0.12, 'bp', 1700, 900, 0.8, 0.9, 5); let a = 0; for (let i = 0; i < o.length; i++) { const t = i / RATE - 0.14; if (t < 0 || t > 0.8 || (t > 0.16 && t < 0.24)) continue; const u = t < 0.2 ? t : t - 0.24, f = 392 * (1 - Math.max(0, u - 0.2) * 0.75); a += (f / RATE) * TAU; o[i] += Math.tanh((Math.sin(a) + 0.6 * Math.sin(a * 2.01) + 0.4 * Math.sin(a * 3)) * 1.5) * 0.24 * Math.min(1, u * 90) * Math.exp(-u * 2.1); } return o; },
  shine() { const o = buf(1.5); [1046, 1318, 1568, 2093].forEach((f, i) => { ping(o, i * 0.085, f, 0.34, 0.3); ping(o, i * 0.085, f * 2.01, 0.16, 0.08); }); return o; },
  shot() { const o = buf(0.42); noise(o, 0, 0.05, 'hp', 1800, 1200, 0.7, 1.1, 5); noise(o, 0, 0.2, 'bp', 900, 320, 0.7, 1.4, 6); thud(o, 0, 96, 0.05, 1.3); click(o, 0.045, 0.35, 2600); for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * 1.6); return o; },
  empty() { const o = buf(0.12); click(o, 0, 0.9, 2300); click(o, 0.03, 0.5, 3300); ping(o, 0, 1900, 0.012, 0.3); return o; },
  shell() { const o = buf(0.5); for (let i = 0; i < 4; i++) { const t = i * rnd(0.05, 0.11); ping(o, t, rnd(3100, 4300), 0.05, 0.4 * Math.exp(-i * 0.6)); ping(o, t, rnd(5200, 7200), 0.03, 0.2 * Math.exp(-i * 0.6)); } return o; },
  reload() { const o = buf(0.5); click(o, 0, 0.9, 1500); thud(o, 0, 210, 0.02, 0.5); click(o, 0.2, 1, 2200); click(o, 0.24, 0.8, 1300); thud(o, 0.24, 160, 0.03, 0.7); return o; },
  tick() { const o = buf(0.1); ping(o, 0, 860, 0.02, 0.4); return o; },
};
function zap(o, at, dur, gain) {
  const a = Math.floor(at * RATE), n = Math.min(o.length - a, Math.floor(dur * RATE)); let hp = 0, on = 1, left = 0;
  for (let i = 0; i < n; i++) { if (left-- < 0) { on = R() < 0.55 ? rnd(0.3, 1) : 0; left = rnd(120, 900); } const x = (R() * 2 - 1) * (Math.sin((TAU * 100 * i) / RATE) > 0 ? 1 : 0.3); hp += 0.35 * (x - hp); o[a + i] += (x - hp) * gain * on * (1 - i / n); }
}
export const NAMES = Object.keys(RECIPES);
export function make(name) {
  const o = RECIPES[name]();
  let peak = 0;
  for (let i = 0; i < o.length; i++) peak = Math.max(peak, Math.abs(o[i]));
  const g = 0.92 / (peak || 1), fade = Math.min(o.length, 900);
  for (let i = 0; i < o.length; i++) o[i] *= g;
  for (let i = 0; i < fade; i++) o[o.length - 1 - i] *= i / fade;
  return o;
}
