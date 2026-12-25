// The result card: 1080 by 1920, sized for a story.
import * as L from './logic.js';
import { wrap } from './shapes.js';

export async function makeCard(room, { rage, smashed, points, best, loud }) {
  await Promise.all(['90px "Protest Revolution"', '40px "Covered By Your Grace"', '600 40px "Barlow Semi Condensed"', '500 40px "Barlow Semi Condensed"'].map((f) => document.fonts.load(f).catch(() => {})));
  const W = 1080, H = 1920, c = room.stage.shoot(W, H), g = c.getContext('2d');
  const shade = (y0, y1, a, b) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, `rgba(18,2,10,${a})`); q.addColorStop(1, `rgba(18,2,10,${b})`); g.fillStyle = q; g.fillRect(0, y0, W, y1 - y0); };
  shade(0, 1130, 0.93, 0.8); shade(1130, 1460, 0.8, 0);
  const cream = '#FFF1E2', soft = '#E8BDA6', gold = '#EAA221', paint = '"Protest Revolution", Impact, sans-serif', ui = '"Barlow Semi Condensed", sans-serif';
  g.textBaseline = 'alphabetic'; g.fillStyle = cream; g.font = `66px ${paint}`; g.fillText('The Rage Room', 84, 240); g.textAlign = 'right'; g.fillStyle = soft; g.font = `600 36px ${ui}`; g.fillText('@ctrl.alt_sana', W - 84, 236); g.textAlign = 'left';
  g.font = `500 40px ${ui}`; const v = L.verdict(points); g.fillText(`I let go of ${v.percent}% of this:`, 84, 350); g.fillStyle = cream; let size = 132, lines; do { g.font = `${size}px "Covered By Your Grace", cursive`; lines = wrap(g, rage, W - 168); size -= 6; } while ((lines.length > 3 || Math.max(...lines.map((l) => g.measureText(l).width)) > W - 168) && size > 60); lines.forEach((l, i) => g.fillText(l, 84, 356 + size * 1.04 * (i + 1) + 10));
  const stats = [[smashed, 'smashed'], [points, 'points'], loud != null ? [loud, 'decibels'] : ['×' + best, 'best combo']], y = 1010, num = (n) => n.toLocaleString('en-IN'), size0 = 158;
  const measure = (t, f) => { g.font = f; return g.measureText(t).width; }, { x, k } = L.columns(stats.map(([n, t]) => [measure(typeof n === 'number' ? num(n) : n, `${size0}px ${paint}`), measure(t, `500 37px ${ui}`)]), W - 168, 72);
  stats.forEach(([n, t], i) => { g.fillStyle = i === 2 ? gold : cream; g.font = `${size0 * k}px ${paint}`; g.fillText(typeof n === 'number' ? num(n) : n, 84 + x[i], y); g.fillStyle = soft; g.font = `500 37px ${ui}`; g.fillText(t, 84 + x[i], y + 56); });
  g.fillStyle = gold; g.font = `600 40px ${ui}`; g.fillText(`Level ${v.level} of 6`, 84, y + 142); g.fillStyle = cream; g.font = `68px ${paint}`; g.fillText(v.title + '.', 84, y + 214); return c;
}
