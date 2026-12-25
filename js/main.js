import * as L from './logic.js';
import { OBJECTS, BUCKETS, OWN_REPLIES, LINES, WEAPONS, DEMO, LEVELS, IDEAS_TO, AGAIN } from './content.js';
import { Room } from './room.js';
import { prepare, wake, play, setMuted, buzz } from './sound.js';
import { makeCard } from './card.js';

const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms)), show = (id, on = true) => { $(id).hidden = !on; }, pick = (l) => l[Math.floor(Math.random() * l.length)];
const store = { get(k) { try { return localStorage.getItem('rage-room-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('rage-room-' + k, v); } catch { /* private window */ } } };
let room, rage = '', loud = null, checks = 0, asked = { n: 0, at: 0 }, shot, last = 0, slow = 0.016, told = {};
const stage = (s) => { document.body.dataset.stage = s; room?.resize(); };

// ---------- load ----------
// These load before the start screen. The rest load when you open a bucket (see fetchArt).
const FILES = ['clock', 'phone', 'laptop', 'printer', 'portrait', 'tshirt', 'note', 'report', 'bat', 'hammer', 'chappal', 'broom', 'room-wide', 'room-tall', 'room-wide-lamp', 'room-tall-lamp'];
async function load() {
  const art = {}; await Promise.all([...FILES.map(async (n) => { const i = new Image(); i.src = `art/${n}.webp`; await i.decode(); art[n] = i; }), ...['40px "Covered By Your Grace"', '90px "Protest Revolution"', '500 16px "Barlow Semi Condensed"', '600 16px "Barlow Semi Condensed"'].map((f) => document.fonts.load(f).catch(() => {}))]);
  room = new Room($('room'), art, { smash: smashed, ammo: (n) => { $('ammo').textContent = n; $('aim').classList.toggle('low', n <= 10); }, popup: (id) => { if (!told[id]) { told[id] = true; hint({ bomb: 'A sutli bomb. Hit it!', gullak: 'Someone’s savings. Hit it!', balloon: 'A paint balloon. Hit it!' }[id], 2600); } }, shirt: (on) => { document.body.classList.toggle('big-shirt', on); if (on) { told.rip = true; if (room.weapon === 'broom') broom(false); choose('hand'); hint(LINES.shirt, 9000); } else $('hint').classList.remove('show'); }, guest: (g) => { if (!g) { $('hint').classList.remove('show'); return; } if (room.weapon === 'broom') broom(false); if (room.weapon === 'gun') choose('hand'); hint(g.hint, 5000); }, says, hit: (e) => { pop(e.x, e.y, e.level, `+${e.pieces}`); score(e); }, poke: () => hint(LINES.poke, 3000), level: levelUp });
  $('tray').querySelector('[data-w=gun] span').append(room.icon('gun')); stage('start'); requestAnimationFrame(loop); prepare(); props(0);
}
function loop(t) {
  requestAnimationFrame(loop); const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; room.step(dt); room.draw(); sight();
  slow = slow * 0.96 + dt * 0.04; if (slow > 0.027 && t > 5000 && !room.press && room.stage.dpr > 0.9 && !document.hidden) { room.sharp = Math.max(0.85, room.stage.dpr - 0.35); if (room.sharp < 1.2) { room.most = 130; room.stage.spot.shadow.mapSize.set(512, 512); room.stage.spot.shadow.map?.dispose(); room.stage.spot.shadow.map = null; } room.resize(); slow = 0.016; } // stay smooth on a slow phone
}

// ---------- the crosshair and the rage dial ----------
let over = 0;
const FIST = '<svg viewBox="0 0 24 24"><path d="M7 11V8.4a1.5 1.5 0 0 1 3 0V7.5a1.5 1.5 0 0 1 3 0v.6a1.5 1.5 0 0 1 3 0v1a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-1.5c-2.4 0-3.9-1-5-2.800L4.700 14c-.9-1.600.8-2.900 2-1.700L7 12.600V11"/></svg>';
$('hands').innerHTML = FIST + FIST;
function sight() {
  bubble();
  const two = room.hands(), box = $('room').getBoundingClientRect(); [...$('hands').children].forEach((h, i) => { h.style.display = two[i] ? '' : 'none'; if (two[i]) h.style.transform = `translate(${box.left + two[i][0]}px, ${box.top + two[i][1]}px) scale(${two[0][0] < two[1]?.[0] === (i === 0) ? -1 : 1}, 1)`; });
  const a = $('aim'), p = room.press, playing = document.body.dataset.stage === 'play' && room.active, on = playing && room.aim && (p || room.kind === 'mouse') && room.weapon !== 'broom' && !two.length; a.classList.toggle('show', !!on);
  const gun = room.weapon === 'gun', c = playing ? room.hold() : 0; $('dial').classList.toggle('show', c > 0.01); if (c > 0) { const shake = room.calm ? 0 : c * c * 5; $('needle').style.transform = `rotate(${-82 + c * 164 + (Math.random() - 0.5) * shake}deg)`; const l = L.rageLevel(c); if ($('dialText').textContent !== l) { $('dialText').textContent = l; $('dial').dataset.level = l; play('tick', { gain: 0.3, rate: 0.8 + c }); buzz(8); } } if (!on) return;
  const r = $('room').getBoundingClientRect(); a.style.transform = `translate(${r.left + room.aim[0]}px, ${r.top + room.aim[1]}px)`; a.classList.toggle('wind', c > 0.01 && !gun); const q = gun ? room.loading() : 0; a.classList.toggle('load', q > 0); a.querySelector('.fill').style.strokeDasharray = `${(q || c) * 100} 100`; if (q) $('ammo').textContent = 'Reloading'; a.style.setProperty('--spread', gun ? 1 + (p ? 0.25 + c * 0.55 : 0) : 1.12 - c * 0.42); $('ammo').hidden = !gun; if (++over % 3 === 0) a.classList.toggle('on', !!(p?.mode === 'hold' || room.over(...room.aim)));
}

// ---------- choosing a reason ----------
const TILT = [-2.4, 1.8, 2.4, -1.6, -2, 1.4];
BUCKETS.forEach((b, i) => { const t = document.createElement('button'); t.type = 'button'; t.role = 'tab'; t.textContent = b.name; t.onclick = () => bucket(i); $('buckets').append(t); });
$('buckets').addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const l = [...$('buckets').children], i = (l.indexOf(document.activeElement) + d + l.length) % l.length; bucket(i); l[i].focus(); });
let own = '';
function bucket(i) {
  [...$('buckets').children].forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; }); $('notes').replaceChildren(...BUCKETS[i].reasons.map(([text, reply], k) => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.style.setProperty('--r', TILT[k] + 'deg'); b.onclick = () => begin(text, reply, b); li.append(b); return li; }), mine()); if (room) { props(i); wake(); play('tapSoft', { gain: 0.4 }); }
}
// The blank note, for your own reason
function mine() {
  const li = document.createElement('li'), form = document.createElement('form'), t = document.createElement('textarea'), go = document.createElement('button'); form.className = 'own'; t.id = 'ownReason'; t.maxLength = L.REASON_MAX; t.placeholder = 'Write your own'; t.setAttribute('aria-label', 'Write your own reason'); t.value = own; t.enterKeyHint = 'go'; go.className = 'go'; go.type = 'submit'; go.textContent = 'Smash it'; go.hidden = !L.tidyReason(own);
  const fit = () => form.classList.toggle('long', t.value.length > 26); fit(); t.oninput = () => { fit(); own = t.value; go.hidden = !L.tidyReason(own); }; t.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); form.requestSubmit(); } }; form.onsubmit = (e) => { e.preventDefault(); const r = L.tidyReason(t.value); if (r) { t.blur(); begin(r, pick(OWN_REPLIES), form); } else t.focus(); }; form.append(t, go); li.append(form); return li;
}
// Pictures load when they're needed. If one never arrives, that thing just doesn't turn up.
const coming = {}; function fetchArt(names) { return Promise.all(names.map((n) => room.art[n] || (coming[n] ||= (async () => { const i = new Image(); i.src = `art/${n}.webp`; try { await i.decode(); room.art[n] = i; } catch { coming[n] = null; } })()))); }
const props = (i) => fetchArt([...new Set(BUCKETS[i].reasons.flatMap((r) => r[2]))].filter(L.needsPicture));
// A guest's pictures only load when her reason is picked
function invite(text) { const g = L.guestFor(text); if (g) fetchArt([g.id, g.id + '-2']); prepare(L.soundsFor(text)); return fetchArt(L.pictures(text)); }
async function begin(text, reply, el) {
  if (rage || !room) return; rage = text; const art = invite(text); wake(); play('crumple', { gain: 0.9 }); buzz(12); if (el) { el.classList.add('picked'); await wait(420); $('start').classList.add('gone'); await wait(350); show('start', false); }
  $('why').textContent = rage; score({ total: 0 }); show('tray'); stage('play'); const first = !store.get('demo') && !shown; if (first) await demo(); show('hud'); show('quit'); show('broom'); stage('play'); await title(rage, reply, 2300); await Promise.race([art, wait(3000)]); room.light = 1; play('lights', { gain: 0.7 }); asked = { n: 0, at: room.time }; room.open(rage); hint(first ? LINES.yourTurn : LINES.hint, first ? 3600 : 8000);
}
// ---------- the demo, the first time only ----------
// The game plays itself for a few seconds, with a hand you can follow.
let showing = null, shown = false; const SKIP = {};
async function demo() {
  let stop; const skipped = new Promise((r) => (stop = r)), nap = (ms) => Promise.race([wait(ms), skipped.then(() => { throw SKIP; })]), g = $('ghost'), box = () => $('room').getBoundingClientRect(), mouse = !matchMedia('(pointer: coarse)').matches; let at = [room.view.w * 0.78, room.view.h * 1.02];
  const put = (p) => { at = p; const b = box(); g.style.transform = `translate(${b.left + p[0]}px, ${b.top + p[1]}px)`; }, go = async (to, ms, each) => { const from = at, t0 = performance.now(); for (;;) { const k = Math.min(1, (performance.now() - t0) / ms), e = k * k * (3 - 2 * k); put([from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e]); each?.(e); if (k >= 1) return; await nap(16); } }, press = (on) => g.classList.toggle('down', on);
  const button = async (id) => { const b = $('tray').querySelector(`[data-w=${id}]`).getBoundingClientRect(), o = box(); await go([b.left - o.left + b.width / 2, b.top - o.top + b.height * 0.4], 620); press(true); choose(id); await nap(200); press(false); };
  const DO = {
    async tap(t) { t.hp = 0.1; const s = room.spotOf(t); await go(s, 650); press(true); room.down(...s, 'mouse'); await nap(110); room.up(); press(false); await nap(1000); },
    async throw(t) { const s = room.spotOf(t); await go(s, 550); press(true); room.down(...s, 'mouse'); await nap(260); const to = [room.view.w * 0.2, room.view.h * 0.3]; await go([s[0] + 40, s[1] - 20], 380, () => room.move(...at)); await go(to, 230, () => room.move(...at)); room.up(); press(false); await nap(1100); },
    async tear(t) { const [x, y] = room.spotOf(t), w = Math.min(room.view.w * 0.1, 60); await go([x - w * 0.5, y], 500); g.classList.add('gone'); room.down(x - w * 0.5, y, 'mouse'); await nap(80); room.second(x + w * 0.5, y); await nap(260); const t0 = performance.now(); for (let k = 0; k < 1;) { k = Math.min(1, (performance.now() - t0) / 950); const d = w * (0.5 + k * 3.2); at = [x - d, y + k * 10]; room.move(...at); room.second(x + d, y + k * 10); await nap(16); } room.up(); put(at); g.classList.remove('gone'); await nap(700); },
    async hold(t) { t.hp = Math.min(t.hp, 3); await button('hammer'); const s = room.spotOf(t); await go(s, 520, () => room.move(...at)); press(true); room.down(...s, 'mouse'); await nap(1650); room.up(); press(false); await nap(1100); },
    async gun(t) { await button('gun'); const s = room.spotOf(t); await go(s, 480, () => room.move(...at)); press(true); room.down(...s, 'mouse'); const t0 = performance.now(); while (performance.now() - t0 < 1000) { const k = (performance.now() - t0) / 1000; put([s[0] + Math.sin(k * 14) * 46, s[1] + Math.cos(k * 9) * 26]); room.move(...at); await nap(16); } room.up(); press(false); await nap(900); },
  };
  showing = stop; shown = true; store.set('demo', '1'); document.body.classList.add('demo'); $('demoText').textContent = 'First, here’s what you can do.'; show('demo'); show('ghost'); $('skip').onclick = stop; put(at); room.light = 1; room.showing = room.active = true;
  try { await nap(1100); for (const d of DEMO) { for (const t of [...room.things]) room.remove(t); for (const b of [...room.shards]) room.drop(b); room.fx.clear(); $('demo').dataset.how = d.how; $('demoText').textContent = mouse ? d.say.replace('Tap', 'Click') : d.say; const t = room.spawn(L.SLOTS[room.view.layout].findIndex(([s, x]) => s === (OBJECTS[d.id].soft ? 'top' : 'bench') && x === 0), false, d.id); await nap(420); await DO[d.how](t); } } catch (e) { if (e !== SKIP) console.error(e); }
  room.cancel(); showing = null; document.body.classList.remove('demo'); show('demo', false); show('ghost', false); g.className = ''; press(false); choose('hand'); room.reset(); room.aim = room.kind = null; $('pops').replaceChildren(); told = { rip: true, gun: true };
}
async function title(head, line, ms) { room.light = 0; play('lights', { gain: 0.7 }); $('cardTitle').textContent = head; $('cardLine').textContent = line; show('card'); await wait(ms); show('card', false); }
let hintOff; function hint(text, ms = 5200) { if (showing) return; clearTimeout(hintOff); $('hint').textContent = text; $('hint').classList.add('show'); hintOff = setTimeout(() => $('hint').classList.remove('show'), ms); }

// ---------- smashing ----------
// The rage meter: how far you are through this level
const best = () => +(store.get('points') || 0), many = (n) => `${n} ${n === 1 ? 'point' : 'points'}`;
function score({ total }) { const l = L.levelAt(total), b = best(); $('levelNow').textContent = `Level ${l.n}`; $('satText').textContent = many(total); $('satBar').style.translate = `${l.fill * 100 - 100}% 0`; $('bestNow').textContent = b ? `Best: ${Math.max(b, total)}` : ''; if (b && total > b && !told.best) { told.best = true; hint(LINES.best, 2600); } }
let upOff; function levelUp(n) { const l = LEVELS[n - 1]; $('upLevel').textContent = `Level ${n}`; $('upName').textContent = l.name; $('upNews').textContent = (n === 3 && room.guest?.news) || l.news; const u = $('up'); u.hidden = false; u.classList.remove('go'); void u.offsetWidth; u.classList.add('go'); $('hint').classList.remove('show'); clearTimeout(upOff); upOff = setTimeout(() => show('up', false), 2900); play('shine', { gain: 0.55 }); room.stage.jolt(0.25); buzz([30, 40, 60]); }
function bestLine() { const b = best(); $('best').textContent = b ? `Best score: ${b}. You reached level ${L.levelAt(b).n}.` : ''; show('best', !!b); }
// Points and a remark, where the hit landed
function pop(x, y, level, head, small, times) { const d = document.createElement('div'), r = $('room').getBoundingClientRect(); d.className = 'pop'; d.dataset.l = level; d.textContent = head; if (times > 1) { const m = document.createElement('em'); m.textContent = `×${times}`; d.append(m); } if (small) { const s = document.createElement('small'); s.textContent = small; d.append(s); } $('pops').append(d); const half = d.offsetWidth / 2 + 14; d.style.left = L.clamp(r.left + x, Math.min(half, innerWidth / 2), Math.max(innerWidth - half, innerWidth / 2)) + 'px'; d.style.top = L.clamp(r.top + y - 40, 130, innerHeight - 190) + 'px'; while ($('pops').children.length > 5) $('pops').firstChild.remove(); setTimeout(() => d.remove(), 1300); }
// What the guest says, in a bubble over her head
let hushed; function says(text, last) { const b = $('says'); b.textContent = text; b.hidden = false; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); clearTimeout(hushed); hushed = setTimeout(() => (b.hidden = true), last ? 1900 : 2900); }
function bubble() { const b = $('says'); if (b.hidden) return; const at = room.headAt(); if (!at) { b.hidden = true; return; } const r = $('room').getBoundingClientRect(), half = b.offsetWidth / 2, x = L.clamp(r.left + at[0], half + 10, innerWidth - half - 10); b.style.transform = `translate(${x - half}px, ${Math.max(innerWidth < 700 ? 132 : 60, r.top + at[1] - b.offsetHeight - 16)}px)`; b.style.setProperty('--tail', `${L.clamp(r.left + at[0] - x + half, 24, half * 2 - 24)}px`); }
function smashed(e) {
  if (!showing) score(e); pop(e.x, e.y, e.remark.level, `+${e.pieces}`, e.remark.text, e.times);
  $('live').textContent = `Plus ${e.pieces} points. ${e.remark.text}`; $('aim').classList.remove('hit'); void $('aim').offsetWidth; $('aim').classList.add('hit');
  if (showing) return; if (L.checkDue(e.count, asked.n, room.time - asked.at) && !told.asking && !room.big && room.time - (room.upAt || -9) > 5) { told.asking = true; setTimeout(ask, 1100); } else if (!told.broom && room.shards.length > 95) { told.broom = true; hint(LINES.messy, 4600); } else if (!told.combo && e.count === 2) { told.combo = true; hint(LINES.combo, 5200); } else if (!told.rip && room.things.some((t) => t.cloth && t.id !== 'todo')) { told.rip = true; hint(LINES.hintRip, 4600); }
}
function ask() { if (room.big || room.called && !room.shirted) { told.asking = false; return; } const c = L.checkIn(checks, room.smashed, room.tally); room.pause(true); $('checkText').textContent = c.head; $('checkJoke').textContent = c.joke; show('check'); play('tick', { gain: 0.5 }); $('checkMore').focus({ preventScroll: true }); }
$('checkMore').onclick = () => { show('check', false); checks++; asked = { n: room.smashed, at: room.time }; told.asking = false; room.pause(false); room.reload(); hint('Good. Keep going.', 2200); };
$('checkDone').onclick = () => { show('check', false); finale(); };
$('quit').onclick = () => { if (!room.smashed) return hint('You haven’t broken anything yet. Go on.', 2600); if (told.asking) return; told.asking = true; finale(); };

// ---------- tools ----------
const HAND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 13V5.8a1.5 1.5 0 0 1 3 0V11V4.3a1.5 1.5 0 0 1 3 0V11V6a1.5 1.5 0 0 1 3 0v6V9.2a1.5 1.5 0 0 1 3 0V15a6.5 6.5 0 0 1-6.5 6.5c-3 0-4.5-1.3-5.8-3.4L4.3 14.5c-1-1.7.9-3.2 2.3-1.8L8 14.2"/></svg>', SHORT = { gun: 'Gun' };
for (const [id, w] of Object.entries(WEAPONS)) { const b = document.createElement('button'), s = document.createElement('span'); b.type = 'button'; b.dataset.w = id; b.setAttribute('aria-label', w.name); if (id === 'hand') s.innerHTML = HAND; else if (id !== 'gun') { const i = new Image(); i.src = `art/${id}.webp`; i.alt = ''; s.append(i); } b.append(s, SHORT[id] || w.name); b.onclick = () => choose(id); b.setAttribute('aria-pressed', id === 'hand'); $('tray').append(b); }
function choose(id) { if (!room || room.press) return; if (room.big?.toy ? id === 'gun' : room.big && id !== 'hand') return hint(room.big.guest?.noGun || LINES.shirt, 3200); if (room.weapon === 'broom') broom(false); before = room.weapon = id; for (const b of $('tray').children) b.setAttribute('aria-pressed', b.dataset.w === id); wake(); play(id === 'gun' ? 'reload' : 'lift', { gain: 0.5 }); if (id === 'gun') { $('ammo').textContent = room.gun.left; if (!told.gun) { told.gun = true; hint(`${LINES.hintGun} You have ${room.gun.left} bullets.`, 3200); } } }
// The broom: tap it, then you sweep. It goes away when everything is clean, or when you tap again.
let before = 'hand'; function broom(on) { if (!room || room.press || on && room.big) return; if (on && !room.pieces()) return hint(LINES.noMess, 2400); if (on) before = room.weapon; room.weapon = on ? 'broom' : before; room.auto = room.byHand = null; $('broom').setAttribute('aria-pressed', on); $('broom').lastElementChild.textContent = on ? 'Stop sweeping' : 'Sweep up'; for (const b of $('tray').children) b.setAttribute('aria-pressed', !on && b.dataset.w === before); nudge(0); if (on) { play('lift', { gain: 0.5 }); room.sweep(() => { broom(false); play('shine', { gain: 0.45 }); room.sparkle(); hint(LINES.swept, 2600); }); hint(LINES.cleaning, 3600); nudge(500); } }
// A hand that shows the stroke, until you do it yourself
let nudging = 0; function nudge(after) {
  const me = ++nudging, g = $('ghost'); if (!showing) { show('ghost', false); g.className = ''; } if (!after) return;
  setTimeout(async () => { const live = () => me === nudging && room.byHand && !room.press && !showing; if (!live()) return; const path = room.pathOnScreen(); if (!path) return; const [[x0, y0], [x1, y1]] = path, b = $('room').getBoundingClientRect(), t0 = performance.now(); show('ghost'); g.classList.add('down'); while (live()) { const k = Math.min(1, (performance.now() - t0) / 1500), e = k * k * (3 - 2 * k); g.style.transform = `translate(${b.left + x0 + (x1 - x0) * e}px, ${b.top + y0 + (y1 - y0) * e}px)`; if (k >= 1) break; await wait(16); } if (me === nudging) { show('ghost', false); g.className = ''; nudge(2600); } }, after);
}
$('broom').onclick = () => { wake(); broom(room.weapon !== 'broom'); };

// ---------- touch, mouse and keys ----------
const cv = $('room'); let finger = null, extra = null; const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', (e) => { if (showing) return; if (finger !== null && extra === null && e.pointerId !== finger && room) { extra = e.pointerId; room.second(...pos(e)); return; } if (finger !== null || !room || e.button > 0) return; e.preventDefault(); wake(); finger = e.pointerId; try { cv.setPointerCapture(finger); } catch { /* fine */ } if (room.byHand) nudge(0); room.down(...pos(e), e.pointerType === 'mouse' ? 'mouse' : 'touch'); });
cv.addEventListener('pointermove', (e) => { if (!room || showing) return; if (finger === null) { if (e.pointerType === 'mouse') { room.kind = 'mouse'; room.move(...pos(e)); } } else if (e.pointerId === finger) room.move(...pos(e)); else if (e.pointerId === extra) room.second(...pos(e)); });
const lift = (e) => { if (e.pointerId === extra) { extra = null; room.second(null); return; } if (e.pointerId !== finger) return; finger = extra = null; room.up(); if (room.byHand) nudge(3200); }; cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', () => { finger = extra = null; room?.cancel(); }); cv.addEventListener('pointerleave', () => { if (finger === null && room?.kind === 'mouse') room.aim = null; }); cv.addEventListener('contextmenu', (e) => e.preventDefault());
let key = null;
addEventListener('keydown', (e) => {
  if (showing) { if (e.key === 'Escape') showing(); return; } if (!room?.active || document.body.dataset.stage !== 'play' || e.target.closest?.('button,a,input,textarea') && e.key === ' ') return; const w = Object.keys(WEAPONS); if (/^[1-5]$/.test(e.key)) return choose(w[e.key - 1]); const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], v = room.view;
  if (d) { e.preventDefault(); const a = room.aim || [v.w / 2, v.h * 0.45], n = [L.clamp(a[0] + d[0] * 26, 10, v.w - 10), L.clamp(a[1] + d[1] * 26, 10, v.h - 10)]; room.kind = 'mouse'; room.aim = n; room.move(...n); } if (e.key === ' ' && !e.repeat) { e.preventDefault(); wake(); key = true; room.down(...(room.aim || [v.w / 2, v.h * 0.45]), 'mouse'); }
});
addEventListener('keyup', (e) => { if (e.key === ' ' && key) { key = null; room.up(); } }); addEventListener('resize', () => room?.resize()); addEventListener('blur', () => { if (room?.press && !showing) { finger = null; room.cancel(); } });
$('sound').onclick = () => { const m = $('sound').getAttribute('aria-pressed') !== 'true'; quietly(m); wake(); store.set('muted', m ? 1 : ''); }; function quietly(m) { $('sound').setAttribute('aria-pressed', m); $('sound').setAttribute('aria-label', m ? 'Turn the sound on' : 'Turn the sound off'); setMuted(m); } if (store.get('muted')) quietly(true);

// ---------- letting it out ----------
function finale() { room.fixed = true; room.pause(true); room.dropShirt(); document.body.classList.remove('big-shirt'); $('says').hidden = true; room.waiting = []; for (const id of ['hud', 'tray', 'quit', 'broom']) show(id, false); broom(false); $('hint').classList.remove('show'); stage('scream'); show('screamEnd', false); show('scream'); holdIt(); }
const feel = (v) => { room.stage.roar = v * v * 0.85; room.stage.knock((Math.random() - 0.5) * v * 0.5, (Math.random() - 0.5) * v * 0.3); room.light = v > 0.45 && Math.random() < v * 0.26 ? 0.35 : 1; };
// Press and hold. It runs for as long as you do, and only letting go stops it.
function holdIt() {
  const b = $('boom'), bar = $('meter').firstElementChild; let t0 = 0, kept = 0, ms = 0, next = 0, raf, beats = 0, over = false;
  const face = () => { const left = L.angerLeft(ms); bar.style.clipPath = `inset(0 ${100 - left}% 0 0)`; $('left').textContent = left ? `Anger left: ${left}%` : LINES.allOut; };
  $('holdTitle').textContent = LINES.hold; $('db').textContent = 'Hold'; $('unit').textContent = 'and don’t let go'; b.style.setProperty('--v', 0); show('enough', false); face(); show('holdBox'); b.focus({ preventScroll: true });
  const tick = (t) => {
    ms = kept + Math.max(0, t - t0); const extra = Math.max(0, ms - L.HOLD_FULL) / 1000, level = L.holdLevel(ms), db = L.decibels(ms), say = L.loudLine(db); b.style.setProperty('--v', level + Math.min(0.7, extra * 0.06)); $('db').textContent = db; if ($('holdTitle').textContent !== say) $('holdTitle').textContent = say; face(); feel(level + Math.min(0.35, extra * 0.04));
    if (t >= next) { next = t + L.boomGap(level) * 1000; beats++; play('boom', { gain: 0.3 + level * 0.7 + Math.min(0.5, extra * 0.05), rate: 0.85 + level * 0.6 + Math.min(0.25, extra * 0.02) }); if (extra > 1 && beats % 4 === 0) play('blast', { gain: Math.min(0.5, 0.15 + extra * 0.03) }); room.stage.jolt(0.12 + level * 0.7); buzz(Math.round(12 + level * 26)); b.classList.remove('beat'); void b.offsetWidth; b.classList.add('beat'); } raf = requestAnimationFrame(tick);
  };
  const go = (e) => { if (t0 || over || (e.type === 'keydown' && (e.key !== ' ' && e.key !== 'Enter' || e.repeat))) return; e.preventDefault(); wake(); if (e.pointerId !== undefined) try { b.setPointerCapture(e.pointerId); } catch { /* fine */ } t0 = performance.now(); next = 0; show('enough', false); $('unit').textContent = 'decibels'; b.classList.add('held'); raf = requestAnimationFrame(tick); };
  const end = () => { over = true; for (const k of ['onpointerdown', 'onpointerup', 'onpointercancel', 'onkeydown', 'onkeyup', 'ontouchstart', 'ontouchend', 'ontouchcancel']) b[k] = null; document.removeEventListener('visibilitychange', away); show('holdBox', false); ended(L.decibels(ms), !L.angerLeft(ms)); };
  // Let go too early and the rest of the anger waits for you
  const stop = () => { if (!t0 || over) return; cancelAnimationFrame(raf); t0 = 0; kept = ms; b.classList.remove('held'); room.stage.roar = 0; room.light = 1; if (!L.angerLeft(ms)) return end(); $('holdTitle').textContent = LINES.notYet; show('enough'); }, away = () => { if (document.hidden) stop(); };
  // On a phone, trust the finger itself, so a long press can't be mistaken for letting go
  b.onpointerdown = go; b.onkeydown = go; b.onkeyup = b.onpointerup = stop; b.onpointercancel = (e) => { if (e.pointerType !== 'touch') stop(); }; b.ontouchstart = (e) => { if (e.cancelable) e.preventDefault(); }; b.ontouchend = b.ontouchcancel = stop; b.oncontextmenu = (e) => e.preventDefault(); document.addEventListener('visibilitychange', away); $('enough').onclick = end;
}
function ended(db, all) {
  loud = db; room.stage.roar = 0; room.light = 1; const old = +(store.get('loudest') || 0); if (all) { const p = room.stage.lampPoint; room.burst = true; play('bulb'); room.stage.jolt(1.2); room.stage.knock(1.2, 0.6); room.fx.sparks(p, 34, 3.4); room.fx.burst('glint', p, 50, 2.4, [0.004, 0.013]); buzz([40, 30, 60]); }
  show('screamEnd'); $('scoreLabel').textContent = L.heard(db) + '.'; $('bestLine').textContent = [all && 'You broke the light bulb.', old && (db > old ? 'That’s your loudest yet.' : `Your loudest is ${old}.`)].filter(Boolean).join(' '); if (db > old) store.set('loudest', db); const t0 = performance.now(); (function up() { const t = Math.min(1, (performance.now() - t0) / 900); $('score').textContent = Math.round(db * (1 - (1 - t) ** 3)); if (t < 1) requestAnimationFrame(up); })(); setTimeout(breathe, 3000);
}

// ---------- the mess, clean-up, result ----------
const stats = () => ({ rage, smashed: room.smashed, points: room.points, best: room.combo.best, loud });
// Everything goes white and quiet. A bubble grows as you breathe in and shrinks as you breathe out, once. Then it moves on by itself.
async function breathe() {
  const b = $('breathe'), o = $('bubble'); b.classList.remove('out'); o.style.scale = 0.6; $('breatheText').textContent = 'Breathe'; show('breathe');
  const turn = (text, from, to, ms) => new Promise((done) => { $('breatheText').textContent = text; play('breath', { gain: 0.5, rate: to > from ? 1.2 : 0.82 }); const at = performance.now(); (function grow() { const k = Math.min(1, (performance.now() - at) / ms); o.style.scale = from + (to - from) * (0.5 - Math.cos(k * Math.PI) / 2); if (k >= 1) done(); else requestAnimationFrame(grow); })(); });
  await wait(1100); show('scream', false); room.light = 0; room.burst = false; room.stage.roar = 0; await turn('Breathe in', 0.6, 1, 3400); await turn('Breathe out', 1, 0.6, 4000); b.classList.add('out'); setTimeout(() => show('breathe', false), 800); reveal();
}
// The lights come back on and you see what you did. The question sits under the room, never on top of the mess.
async function reveal() {
  room.light = 0; room.burst = false; $('cleanTitle').textContent = $('cleanLine').textContent = ''; show('cleanRow', false); stage('mess'); show('clean'); await wait(650);
  room.light = 1.3; play('lights'); room.trim(); const n = room.pieces(); if (n < 3) { shot = await makeCard(room, stats()); return spotless(LINES.already); }
  $('cleanTitle').textContent = LINES.mess; $('cleanLine').textContent = `${L.pieces(n)}. One of a kind.`; $('room').classList.add('close'); await wait(700); shot = await makeCard(room, stats()); await wait(1900);
  $('cleanTitle').textContent = LINES.clean; show('cleanRow'); $('cleanYes').focus({ preventScroll: true });
}
async function spotless(line) { $('cleanTitle').textContent = 'Spotless.'; $('cleanLine').textContent = line; room.sparkle(); play('shine', { gain: 0.6 }); await wait(2600); show('clean', false); finish(); }
$('cleanNo').onclick = async () => { show('clean', false); $('room').classList.remove('close'); await title('No.', LINES.cleanNo, 2400); finish(); };
$('cleanYes').onclick = () => {
  show('cleanRow', false); $('room').classList.remove('close'); stage('sweep'); $('cleanLine').textContent = LINES.cleaning; show('cleanBar'); show('doIt'); let all = 1;
  const count = () => { const n = room.pieces(); $('cleanTitle').textContent = `${L.pieces(n)} left`; $('cleanBar').firstElementChild.style.clipPath = `inset(0 ${Math.min(100, (100 * n) / all)}% 0 0)`; };
  const done = async () => { clearInterval(tick); nudge(0); count(); show('doIt', false); await wait(350); show('cleanBar', false); spotless(LINES.cleanYes); }, tick = setInterval(count, 90);
  room.startSweep(done); all = room.byHand.all; count(); nudge(700); $('doIt').onclick = () => { nudge(0); room.cancel(); room.byHand = null; show('doIt', false); $('cleanLine').textContent = 'Fine. Watch and learn.'; room.tidy(done); };
};
// One title, one score, what's next. The picture carries the rest.
async function finish() {
  room.light = 0.5; const blob = await new Promise((r) => { try { (shot || room.stage.shoot(1080, 1920)).toBlob(r, 'image/jpeg', 0.92); } catch { r(null); } }), url = blob ? URL.createObjectURL(blob) : ''; $('resultImg').src = url; $('save').href = url || '#';
  const v = L.verdict(room.points), b = best(), text = L.resultText({ ...stats(), url: /^https?:/.test(location.href) ? location.origin + location.pathname : '' }); $('resultImg').alt = text; if (room.points > b) store.set('points', room.points);
  $('resultTitle').textContent = v.title + '.'; $('resultScore').textContent = `${many(room.points)}. ${room.points > b ? (b ? 'New best!' : 'Your first score.') : `Best: ${b}.`}`; $('target').textContent = v.next ? `${v.next.points} more to reach level ${v.level + 1}` : 'You finished every level';
  const file = blob && new File([blob], 'the-rage-room.jpg', { type: 'image/jpeg' }), can = !!file && !!navigator.canShare?.({ files: [file] }); show('share', can); show('save', !!url && !can); show('holdTip', false); $('share').onclick = () => navigator.share({ files: [file], text }).catch((e) => { if (e.name !== 'AbortError') show('holdTip'); });
  stage('result'); show('result'); $('result').scrollTop = 0;
}
// Suggest an object: a small pop-up. Send opens an email that's already written.
$('suggestOpen').onclick = () => { $('ideaNote').textContent = LINES.idea; $('ideaText').value = ''; $('suggest').showModal(); $('ideaText').focus(); };
$('suggestClose').onclick = () => $('suggest').close(); $('suggest').onclick = (e) => { if (e.target === $('suggest')) $('suggest').close(); };
$('idea').onsubmit = (e) => { e.preventDefault(); const t = L.tidyReason($('ideaText').value).slice(0, L.IDEA_MAX); if (!t) { $('ideaNote').textContent = 'Write the thing you want to break first.'; return $('ideaText').focus(); } location.href = L.ideaMail(IDEAS_TO, t, rage); $('ideaNote').textContent = `${LINES.ideaSent} If nothing opened, write to ${IDEAS_TO}.`; };
const clear = () => { URL.revokeObjectURL($('resultImg').src); room.reset(); rage = own = ''; loud = shot = null; checks = 0; asked = { n: 0, at: 0 }; told = {}; choose('hand'); show('result', false); bestLine(); };
// Straight back in with the same reason
$('again').onclick = () => { const same = rage; clear(); begin(same, pick(AGAIN)); };
$('other').onclick = () => { clear(); stage('start'); bucket(0); $('start').classList.remove('gone'); show('start'); $('start').scrollTop = 0; };

bucket(0); bestLine();
load().catch((e) => { console.error(e); $('title').textContent = 'The room didn’t load'; $('ask').textContent = 'It needs a browser with 3D graphics. Refresh the page, or try another one.'; show('notes', false); show('buckets', false); });
// Open the page with ?test to drive it from the browser console
if (/[?&]test\b/.test(location.search)) window.__rage = { get room() { return room; }, demo, begin, finale, ended, choose, ask, holdIt, L };
