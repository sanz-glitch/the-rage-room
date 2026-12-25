import { make, NAMES, RATE } from './synth.js';
import { SOUND_FILES, OBJECTS, DEMO } from './content.js';

let ac, out, muted = false;
const bank = {};
const TAKES = 3;
const quiet = new Set(['tapSoft', 'lift', 'land', 'lights', 'tick', 'stretch', 'broom', 'whoosh', 'heave', 'boom', 'empty', 'shell', 'reload', 'splat', 'coins', 'fuse', 'shine', 'boing', 'squeak', 'deflate', 'breath', 'throw', 'note', 'tapKeys', 'tapHollow', 'tapBell']);

// Make the sounds bit by bit while the start screen is up, so nothing stutters.
// Things that belong to one reason get theirs when that reason is picked: pass their sound names.
const own = new Set(Object.values(OBJECTS).map((o) => o.sound)), first = new Set(DEMO.map((d) => OBJECTS[d.id].sound));
export async function prepare(names = NAMES.filter((n) => !own.has(n) || first.has(n))) {
  for (let t = 0; t < TAKES; t++) for (const n of names) {
    if ((bank[n]?.length || 0) > t || (quiet.has(n) && t > 0)) continue;
    (bank[n] ||= []).push({ raw: make(n) }); await new Promise((r) => setTimeout(r, 0));
  }
}
// Browsers only allow sound after a tap, so this runs on the first one.
export function wake() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    out = ac.createGain(); out.gain.value = muted ? 0 : 0.9;
    const squash = ac.createDynamicsCompressor();
    squash.threshold.value = -14; squash.ratio.value = 5; squash.attack.value = 0.002; squash.release.value = 0.18;
    const room = ac.createConvolver(), wet = ac.createGain();
    room.buffer = echo(); wet.gain.value = 0.2;
    out.connect(squash); out.connect(room); room.connect(wet); wet.connect(squash); squash.connect(ac.destination);
    loadFiles();
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
}
function echo() {
  const n = Math.floor(ac.sampleRate * 0.55), b = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { l += 0.5 * ((Math.random() * 2 - 1) - l); d[i] = l * Math.pow(1 - i / n, 3.2) * 0.5; } }
  return b;
}
async function loadFiles() {
  for (const [name, files] of Object.entries(SOUND_FILES)) {
    const got = [];
    for (const f of files) {
      try { got.push({ buffer: await ac.decodeAudioData(await (await fetch(f)).arrayBuffer()) }); } catch { /* keep the made-up one */ }
    }
    if (got.length) bank[name] = got;
  }
}
export function play(name, { gain = 1, rate = 1, pan = 0, delay = 0 } = {}) {
  if (!ac || muted) return; if (!bank[name]?.length) bank[name] = [{ raw: make(name) }];
  const s = bank[name][Math.floor(Math.random() * bank[name].length)];
  if (!s.buffer) { s.buffer = ac.createBuffer(1, s.raw.length, RATE); s.buffer.copyToChannel(s.raw, 0); }
  const src = ac.createBufferSource(), g = ac.createGain();
  src.buffer = s.buffer; src.playbackRate.value = rate * (0.94 + Math.random() * 0.12); g.gain.value = gain;
  src.connect(g);
  if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, pan)); g.connect(p); p.connect(out); } else g.connect(out);
  src.start(ac.currentTime + delay);
}
export function setMuted(m) { muted = m; if (out) out.gain.setTargetAtTime(m ? 0 : 0.9, ac.currentTime, 0.02); }
export const context = () => ac;

export function buzz(pattern) { try { navigator.vibrate?.(pattern); } catch { /* not on this phone */ } }
