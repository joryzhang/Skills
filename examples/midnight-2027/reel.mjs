// Vertical greeting, composited from the actual 60 Hz film negatives.
// No movie decoder or external service is used in the image loop.
import fs from 'node:fs';
import * as path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { TAU, bell, sm, lim, grad, disc, sparkle, range, rng, scenes, mod, mix } from './src/common.mjs';
const here = fileURLToPath(new URL('.', import.meta.url));
const args = process.argv.slice(2);
const option = (flag, defaultValue) =>
  args.includes(flag) ? args[args.indexOf(flag) + 1] : defaultValue;
const output = path.resolve(option('--out', path.join(here, 'build/delivery')));
const cache = path.resolve(option('--cache', path.join(here, 'build/frames')));
const film = option('--scene', 'quartet');
const proof = args.includes('--samples');
const stationery = args.includes('--cards');
const names = Object.keys(scenes);
if (![...names, 'quartet'].includes(film)) throw Error('Unknown scene');
const vertical = path.join(output, 'vertical');
const duration = film === 'quartet' ? 24 : 18;
const fps = 30;
fs.mkdirSync(vertical, { recursive: true });
const scratch = path.join(cache, 'reel-' + film);
if (proof) fs.mkdirSync(scratch, { recursive: true });
const folder = {},
  plates = {};
for (const name of stationery ? [] : names) {
  const candidates = fs.readdirSync(cache).filter((fn) => fn.startsWith(name + '-') || fn === name);
  if (candidates.length !== 1 && !proof && (name === film || film === 'quartet'))
    throw Error('Expected one frame set for ' + name);
  folder[name] = path.join(cache, candidates[0] || name);
  if (proof) plates[name] = await loadImage(path.join(here, 'art', name + '.png'));
}
GlobalFonts.register(fs.readFileSync(path.join(here, 'art/letter.woff')), 'Letter');
const { sin, cos, PI, abs, sqrt, max, min, round } = Math;
const W = 1080,
  H = 1920;
const canvas = createCanvas(W, H),
  c = canvas.getContext('2d');
const viewport = [60, 263, 960, 1280];
const center = 540,
  top = 263;
const colours = {
  rabbit: ['#200a16', '#511424', '#8e2e24'],
  lion: ['#33060b', '#831108', '#cc3b0d'],
  whale: ['#030c24', '#0a2a45', '#13686b'],
  train: ['#100c26', '#28204a', '#8a3546'],
  quartet: ['#210712', '#681520', '#a53116'],
};
async function negative(scene, t) {
  const frame = String(lim(round(t * 60), 0, 1079)).padStart(4, '0');
  const file = path.join(folder[scene], frame + '.jpg');
  if (proof && !fs.existsSync(file)) return plates[scene];
  const img = await loadImage(file);
  if (!proof && (img.width !== 1080 || img.height !== 1440))
    throw Error('Expected 1080 × 1440 negative');
  return img;
}
const palette = ['#ffecb2', '#ffd88a', '#fffad0', '#ffedab', '#d29446'];
function metallic(c, y, s) {
  return grad(c, 0, y - s * 0.68, 0, y + s * 0.54, palette);
}
function ring(x, y, r, col, width = 1, from = 0, to = TAU) {
  c.strokeStyle = col;
  c.lineWidth = width;
  c.beginPath();
  c.arc(x, y, r, from, to);
  c.stroke();
}
function title(text, x, y, size, spacing, ink, font = 'Letter') {
  c.save();
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.font = size + 'px "' + font + '"';
  const chars = Array.from(text);
  const widths = chars.map((k) => c.measureText(k).width * (k === '，' ? 0.43 : 1));
  const width = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let dx = x - width * 0.5;
  c.shadowColor = '#29051072';
  c.shadowBlur = 6;
  c.shadowOffsetY = 4;
  c.fillStyle = ink;
  for (const [i, s] of chars.entries()) {
    const m = c.measureText(s);
    const dy = s === '，' ? size * 0.28 : s === '：' || s === ':' ? 0 : size * 0.016;
    c.fillText(
      s,
      dx + widths[i] * 0.5,
      y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * 0.5 + dy,
    );
    dx += widths[i] + spacing;
  }
  c.restore();
}
const bursts = new Map();
function light(x, y, r, col, k) {
  if (r < 0.1 || k < 0.001) return;
  if (!bursts.has(col)) {
    const source = createCanvas(164, 164),
      p = source.getContext('2d'),
      g = p.createRadialGradient(82, 82, 0, 82, 82, 82);
    for (const [a, b] of [
      [0, 'ff'],
      [0.113, '92'],
      [0.273, '46'],
      [0.58, '17'],
      [1, '00'],
    ])
      g.addColorStop(a, col + b);
    p.fillStyle = g;
    p.fillRect(0, 0, 164, 164);
    bursts.set(col, source);
  }
  c.save();
  c.globalAlpha *= lim(k);
  c.drawImage(bursts.get(col), x - r, y - r, 2 * r, 2 * r);
  c.restore();
}
function flare(x, y, k, t) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  light(x, y, k * 4.64, '#ffb63b', 0.58);
  sparkle(c, x, y, k, '#fff9c5', t);
  c.restore();
}
function paper(key) {
  const canvas = createCanvas(W, H),
    q = canvas.getContext('2d'),
    r = rng(2167);
  const g = q.createRadialGradient(550, 850, 380, 523, 1011, 1347);
  for (const [i, a] of colours[key].entries()) g.addColorStop([1, 0.543, 0][i], a);
  q.fillStyle = g;
  q.fillRect(0, 0, W, H);
  const ink = q.getImageData(0, 0, W, H);
  for (let i = 0; i < ink.data.length; i += 4) {
    const v = i / 4,
      x = v % W,
      y = Math.floor(v / W);
    const grain = (r() - 0.5) * 10 + sin((x + y) * 1.4) * 1.1 + 1.4 * sin(0.013 * y + 0.004 * x);
    for (let j = 0; j < 3; j++) ink.data[i + j] += grain;
  }
  q.putImageData(ink, 0, 0);
  for (let i = 0; i < 10203; i++) {
    const x = r() * W,
      y = r() * H,
      a = TAU * r(),
      d = r() ** 3 * 28;
    q.strokeStyle = i % 2 ? '#ffd28a0c' : '#10031a0e';
    q.lineWidth = r() * 1.59;
    q.beginPath();
    q.moveTo(x, y);
    q.lineTo(x + cos(a) * d, y + sin(a) * d);
    q.stroke();
  }
  return canvas;
}
const fibers = {};
const grain = rng(7092);
const stars = range(235, () => [grain() * W, grain() * H, grain(), grain() * TAU, grain()]);
function ornament(x, y, side, t) {
  c.save();
  c.translate(x, y);
  c.scale(side, 1);
  const g = grad(c, -11, 0, 214, 0, ['#e09a3d00', '#ecb852ad', '#e9b05d']);
  c.strokeStyle = g;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(155, 0);
  c.bezierCurveTo(185, 0, 188, -31, 168, -32);
  c.bezierCurveTo(150, -33, 153, -13, 169, -16);
  c.stroke();
  c.beginPath();
  c.moveTo(126, -0.6);
  c.quadraticCurveTo(160, -3, 169, 12);
  c.quadraticCurveTo(189, 37, 199, 0);
  c.stroke();
  c.beginPath();
  c.moveTo(13, 8);
  c.lineTo(118, 8);
  c.stroke();
  flare(201, 0, 12 + 3 * sin(t * 2), 0);
  disc(c, 225, 0, 3, '#efc066');
  c.restore();
}
function ground(key, opacity) {
  if (!fibers[key]) fibers[key] = paper(key);
  c.save();
  c.globalAlpha = opacity;
  c.drawImage(fibers[key], 0, 0);
  c.restore();
}
function heavens(t) {
  c.save();
  for (const [a, b, s, q, d] of stars) {
    const x = a + sin(q + t * 0.44) * 26,
      y = mod(b - (9 + s * 18) * t, H + 50) - 25;
    if (x > 50 && x < 1030 && y > 250 && y < 1550) continue;
    c.globalAlpha = 0.33 + 0.29 * sin(q + t * d * 4);
    disc(c, x, y, 0.93 + 1.63 * s, '#ffd78e');
    if (d > 0.78) {
      light(x, y, 23 * s, '#ff9538', 0.75);
      sparkle(c, x, y, 8 * d, '#fff6ba', t * 0.6);
    }
  }
  c.restore();
  c.save();
  c.translate(540, 912);
  c.rotate(t * 0.01);
  for (const r of [854, 865, 871, 884, 909]) {
    ring(0, 0, r, '#ffd4852d', r === 884 ? 2 : 1.25);
  }
  for (let i = 0; i < 154; i++) {
    c.rotate(TAU / 154);
    c.fillStyle = i % 5 ? '#ffcd7744' : '#ffd88484';
    c.fillRect(-1.2, 865, 2.4, i % 5 ? 6 : 18);
  }
  c.restore();
  ornament(45, 131, 1, t);
  ornament(1035, 131, -1, t);
  const opening = t < 10;
  c.save();
  c.globalAlpha = opening ? sm(10, 9.49, t) : sm(10, 10.45, t);
  const y = 123 + 15 * (1 - c.globalAlpha);
  title(opening ? '零点来信' : '新年快乐', 540, y, 99, 14, metallic(c, y, 99));
  c.restore();
}
function fallingGold(t) {
  if (t > 1.56 || cutlist[0][1] !== 'rabbit') return;
  const r = rng(4651),
    u = t + 0.26;
  c.save();
  c.globalCompositeOperation = 'lighter';
  light(181, 497, 194, '#ff8a28', 0.7 * sm(1.57, 0.19, t));
  for (let i = 0; i < 111; i++) {
    const a = r() * TAU,
      R = 161 * (0.74 + 0.35 * r()),
      z = 0.55 + 0.45 * r();
    const q = (v) => [
      181 + R * cos(a) * (1 - Math.exp(-v * 2.98)),
      497 + R * sin(a) * (1 - Math.exp(-v * 2.98)) + 68 * v * v,
    ];
    const [x, y] = q(u);
    c.globalAlpha = sm(1.25 + 0.31 * z, 0.12, u) * (0.72 + 0.28 * sin(i * 6.9 + t * 16));
    const [a0, b0] = q(max(0.001, u - 0.39));
    c.strokeStyle = grad(c, a0, b0, x, y, ['#ff762000', '#ffb740ba', '#fff7be']);
    c.lineWidth = 1.2 + z;
    c.beginPath();
    for (let k = 0; k <= 8; k++) c.lineTo(...q(max(0.001, u - 0.39 + k * 0.04875)));
    c.stroke();
    disc(c, x, y, 2.2 * z, '#fff9bd');
    light(x, y, 16 * z, '#ffb92d', 0.82);
  }
  c.restore();
}
function pocket(t) {
  const v = sm(0.49, 1.36, t);
  if (v >= 1) return;
  const [x, y, w, h] = viewport;
  c.save();
  // The shot is moving from the very first frame. Lifting a warm veil
  // over it avoids any double exposure of the actor as the seal turns.
  const unlock = sm(0.448, 1.106, t);
  const diameter = 1358 * unlock;
  if (unlock < 1) {
    c.beginPath();
    c.rect(x, y, w, h);
    c.moveTo(540 + diameter, 1327);
    c.arc(540, 1327, diameter, 0, TAU);
    c.clip('evenodd');
    c.fillStyle = grad(c, 0, y, 0, y + h, ['#390a2410', '#f071160c', '#9103115c']);
    c.fillRect(x, y, w, h);
  }
  c.restore();
  if (unlock > 0 && unlock < 1) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.6 * sin(PI * unlock);
    for (let j = 0; j < 13; j++) ring(540, 1327, diameter + j * 3, '#ffa73515', 6);
    ring(540, 1327, diameter, '#ffffbc', 3.4);
    for (let j = 0; j < 68; j++) {
      const a = PI * (1 + 0.015 * j),
        r = diameter + 26 * sin(71 * j + 9 * t);
      const x0 = 540 + r * cos(a),
        y0 = 1327 + r * sin(a);
      if (x0 < 50 || x0 > 1030 || y0 < 242) continue;
      light(x0, y0, 28, '#fcca31', 0.72);
      disc(c, x0, y0, 1.93, '#fffbdc');
      if (j % 6 === 0) sparkle(c, x0, y0, 12, '#ffed98', t);
    }
    c.restore();
  }
  c.save();
  c.translate(0, 459 * v);
  const curve = (offset) => {
    c.beginPath();
    c.moveTo(x, 1204 + offset);
    c.quadraticCurveTo(540, 1455 + offset, x + w, 1204 + offset);
  };
  curve(0);
  c.lineTo(1020, 1581);
  c.lineTo(50, 1581);
  c.closePath();
  c.fillStyle = grad(c, 50, 1241, 680, 1669, ['#860a12', '#c02517', '#9f0711', '#620916']);
  c.fill();
  c.strokeStyle = metallic(c, 1293, 327);
  c.lineWidth = 6;
  c.stroke();
  curve(13);
  c.strokeStyle = '#ffc77a';
  c.lineWidth = 1.8;
  c.stroke();
  c.save();
  c.globalAlpha = 0.43;
  for (const side of [0, 1]) {
    c.save();
    c.translate(side ? 1080 : 0, 0);
    c.scale(side ? -1 : 1, 1);
    for (let i = 0; i < 4; i++) {
      const y = 1445 + i * 14;
      c.beginPath();
      c.moveTo(55, y - 16);
      c.bezierCurveTo(131, y - 68, 168, y + 77, 257, y - 7);
      c.bezierCurveTo(306, y - 43, 327, y + 46, 387, y);
      c.stroke();
      ring(161, 1397, 50 - 11 * i, '#ffcd80', 2, PI * 1.07, PI * 1.97);
    }
    c.restore();
  }
  c.restore();
  flare(540, 1496, 14, 0);
  c.restore();
  const u = sm(0.345, 0.99, t);
  c.save();
  c.translate(540, 1327 - 87 * u);
  c.globalAlpha = 1 - sm(0.64, 0.99, t);
  c.scale((1 + 0.58 * u) * max(0.045, abs(cos(u * PI * 2))), 1 + 0.58 * u);
  disc(c, 0, 10, 105, '#811c10');
  disc(c, 0, 0, 104, metallic(c, 0, 206));
  ring(0, 0, 98, '#915123', 2);
  disc(c, 0, 0, 91, grad(c, -39, -91, 46, 90, ['#fff5ca', '#f6c461', '#dc9140', '#ffdb8c']));
  ring(0, 0, 86, '#ffedac', 2.4);
  title('开', 0, -2, 119, 0, '#813713');
  flare(-58, -72, 12 + 8 * sin(t * 6), t);
  c.restore();
}
function panel(bitmap) {
  const [x, y, w, h] = viewport;
  c.drawImage(bitmap, x, y, w, h);
}
function frame(t) {
  for (const [offset, lw, col] of [
    [0, 3, '#f6c875'],
    [9, 1.47, '#e5ba6a86'],
    [16, 1.1, '#eead5087'],
  ]) {
    c.beginPath();
    c.roundRect(60 - offset, 263 - offset, 960 + 2 * offset, 1280 + 2 * offset, 31 + offset);
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.stroke();
  }
  for (const [x, y] of [
    [60, 263],
    [1020, 263],
    [60, 1543],
    [1020, 1543],
  ]) {
    c.save();
    c.translate(x, y);
    c.scale(x < 500 ? 1 : -1, y < 900 ? 1 : -1);
    c.fillStyle = '#df9a3b';
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.moveTo(-16, 45 + i * 23);
      c.lineTo(-3, 34 + i * 23);
      c.lineTo(-16, 23 + i * 23);
      c.fill();
      c.beginPath();
      c.moveTo(45 + i * 23, -16);
      c.lineTo(34 + i * 23, -3);
      c.lineTo(23 + i * 23, -16);
      c.fill();
    }
    flare(-4, -4, 12 + 5 * sin(t * 2.64 + x), 0.18);
    c.restore();
  }
}

// Each cue starts where the preceding wipe is half-way across the frame.
// The whale gets the whole three-second count. The four images come back
// together at the end, each using an independent section of its own negative.
const changes = [
  [0, 'rabbit', 0],
  [2.56, 'lion', 1.22],
  [4.54, 'train', 4.36],
  [6.48, 'whale', 6.48],
  [11.414, 'lion', 9.648],
  [13.146, 'train', 12.48],
  [15.833, 'rabbit', 9.895],
  [19.71, 'quartet', 0],
];
const cutlist = film === 'quartet' ? changes : [[0, film, 0]];
function timeline(t) {
  const k = cutlist.findLastIndex((p) => p[0] <= t + 0.213);
  const current = cutlist[k],
    previous = k ? cutlist[k - 1] : null;
  const progress = previous ? sm(current[0] - 0.213, current[0] + 0.213, t) : 1;
  return { current, previous, progress, k };
}
async function imageLayer(cue, t) {
  const [start, scene, at] = cue;
  if (scene !== 'quartet') {
    const bitmap = await negative(scene, at + t - start);
    panel(bitmap);
    return;
  }
  const age = lim((t - 19.48) / 4.52);
  const inputs = [
    ['rabbit', 1.39 + 4.95 * age],
    ['lion', 1.868 + 4.52 * age],
    ['whale', 8.715 + 2.73 * age],
    ['train', 3.333 + 3.4 * age],
  ];
  const shots = await Promise.all(inputs.map(([key, t]) => negative(key, t)));
  fourWindows(shots);
}
function fourWindows(shots) {
  for (let j = 0; j < 4; j++) {
    const x = 60 + (j % 2) * 480,
      y = 263 + Math.floor(j * 0.5) * 640;
    c.drawImage(shots[j], x, y, 480, 640);
  }
  c.fillStyle = '#ffdb88';
  c.fillRect(538.5, 263, 3, 1280);
  c.fillRect(60, 901.5, 960, 3);
  c.save();
  c.translate(540, 903);
  c.rotate(PI / 4);
  c.fillStyle = '#840e0d';
  c.fillRect(-35, -35, 70, 70);
  c.strokeStyle = '#fbcb80';
  c.lineWidth = 3;
  c.strokeRect(-35, -35, 70, 70);
  c.rotate(-PI / 4);
  title('福', 0, 0, 53, 0, '#ffde8b');
  c.restore();
}
async function montage(cue, t) {
  const { current, previous, progress, k } = cue;
  if (!previous || progress >= 1) {
    await imageLayer(current, t);
    return;
  }
  await imageLayer(previous, t);
  const left = k % 2 === 1;
  const x = left ? 78 : 1005,
    y = 1470;
  const radius = 1668 * progress;
  c.save();
  c.beginPath();
  c.arc(x, y, radius, 0, TAU);
  c.clip();
  await imageLayer(current, t);
  c.restore();
  const strength = sin(PI * progress);
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = strength * 0.77;
  ring(x, y, radius, '#ffb957', 4);
  for (let i = 0; i < 10; i++) ring(x, y, radius + i * 3, '#ffb95014', 8);
  for (let i = 0; i < 102; i++) {
    const r = radius + 35 * sin(t * 24 + i * 13.6);
    const a = PI * (left ? 1.49 + i * 0.00522 : 0.993 + i * 0.00524);
    const dx = x + r * cos(a),
      dy = y + r * sin(a);
    if (dx < 0 || dx > 1080 || dy < 230 || dy > 1570) continue;
    disc(c, dx, dy, 1.74 + 1.05 * sin(i), '#fffadb');
    if (i % 9 === 0) light(dx, dy, 64, '#ffda35', 0.48);
    if (i % 13 === 5) sparkle(c, dx, dy, 19, '#fff7cf', t);
  }
  c.restore();
}
function tail(t, cue) {
  const x = 540,
    y = 1699;
  const midnight = t >= 10;
  const u = midnight ? sm(10, 10.46, t) : sm(10, 9.63, t);
  c.save();
  c.globalAlpha = u;
  if (!midnight) {
    const seconds = 50 + Math.floor(t);
    title('23:59:' + seconds, x, y, 97, 9, metallic(c, y, 97), 'P052');
  } else {
    const key = (cue.progress < 0.5 ? cue.previous : cue.current)[1];
    const second = { rabbit: '灯火可亲', train: '一路有光', lion: '喜乐常在', whale: '所愿皆可达' };
    const alternate = film !== 'quartet' || key === 'rabbit' || key === 'train';
    const txt = key === 'quartet' ? '2027' : alternate ? second[key] : scenes[key][1];
    c.globalAlpha *= 1 - 0.72 * sin(cue.progress * PI) ** 5;
    title(
      txt,
      x,
      y,
      key === 'quartet' ? 127 : 86,
      16,
      metallic(c, y, 97),
      key === 'quartet' ? 'P052' : 'Letter',
    );
  }
  c.restore();
  const angular = lim(t / 10);
  c.save();
  c.translate(x, 1812);
  c.lineWidth = 1.6;
  for (let i = -30; i <= 30; i++) {
    const d = 11.7 * i;
    const h = i % 5 === 0 ? 14 : 6;
    const a = (i + 30) / 60;
    const m = a <= angular;
    c.globalAlpha = (m ? 0.93 : 0.41) * sm(31, 21, abs(i));
    c.fillStyle = m ? '#ffe198' : '#fab85f';
    c.fillRect(d, -h * 0.5, 1.92, h);
  }
  c.globalAlpha = 1;
  const p = 351 * (2 * angular - 1);
  if (!midnight) flare(p, 0, 14, 0);
  else {
    light(0, 0, 124, '#fc8a1c', 0.32 + 0.16 * sin(1.96 * t));
    flare(0, 0, 14 + 4 * sin(2.78 * t), 0);
  }
  c.restore();
}
async function render(t) {
  const q = timeline(t);
  if (q.progress < 1) ground(q.previous[1], 1);
  ground(q.current[1], q.progress);
  heavens(t);
  c.save();
  c.beginPath();
  c.roundRect(...viewport, 31);
  c.clip();
  await montage(q, t);
  fallingGold(t);
  pocket(t);
  c.restore();
  frame(t);
  tail(t, q);
  if (t < 1.42 || (t > 9.44 && t < 10.91)) {
    const blink = 0.82 * bell(t, 0.724, 0.16) + bell(t, 10.07, 0.255);
    c.save();
    c.globalCompositeOperation = 'lighter';
    if (t < 1.42) light(540, 1285, 553, '#ffcf59', blink);
    light(540, 1712, 540, '#ffc44d', blink);
    c.globalAlpha = blink * 0.118;
    c.fillStyle = '#ffdc9c';
    c.fillRect(0, 0, W, H);
    c.restore();
  }
}
// Greeting stationery uses the separate art masters. This keeps all time
// readouts, movie captions and opening controls out of the printed area.
async function greetingCards() {
  const dir = path.join(output, 'cards');
  fs.mkdirSync(dir, { recursive: true });
  const art = await Promise.all(names.map((id) => loadImage(path.join(here, 'art', id + '.png'))));
  for (const [i, id] of [...names, 'quartet'].entries()) {
    const t = 12.31 + i * 1.64;
    ground(id, 1);
    heavens(t);
    c.save();
    c.beginPath();
    c.roundRect(...viewport, 31);
    c.clip();
    if (id === 'quartet') fourWindows(art);
    else panel(art[i]);
    c.restore();
    frame(t);
    const wish = id === 'quartet' ? '喜乐常在' : scenes[id][1];
    title(wish, center, 1671, 96, 15, metallic(c, 1671, 102));
    title('2027', center, 1801, 66, 11, metallic(c, 1801, 68), 'P052');
    for (const side of [-1, 1]) {
      c.save();
      c.translate(center, 1804);
      c.scale(side, 1);
      c.fillStyle = grad(c, 140, 0, 395, 0, ['#ecb16c', '#edb45893', '#eeb27300']);
      c.fillRect(150, 0, 245, 2.3);
      c.fillRect(179, 8, 164, 1.3);
      flare(137, 1, 12, 0);
      disc(c, 165, 8, 2.8, '#ffd381');
      c.restore();
    }
    const file = path.join(dir, id + '.jpg');
    fs.writeFileSync(file, canvas.toBuffer('image/jpeg', 95));
    console.log('Card', file);
  }
}
if (stationery) {
  await greetingCards();
} else if (proof) {
  const samples = args.slice(args.indexOf('--samples') + 1).map(Number);
  for (const [i, t] of samples.entries()) {
    if (!Number.isFinite(t)) throw Error('Use --samples last');
    await render(t);
    const test = createCanvas(360, 640);
    test.getContext('2d').drawImage(canvas, 0, 0, 360, 640);
    fs.writeFileSync(
      path.join(scratch, String(i).padStart(3, '0') + '.jpg'),
      test.toBuffer('image/jpeg', 94),
    );
  }
  console.log('Saved proof frames', scratch);
} else {
  const result = path.join(vertical, film + '.mp4');
  const score = path.join(output, 'sound', film + '.wav');
  if (!fs.existsSync(score)) throw Error('Prepare score.py first');
  const ff = spawn(
    'ffmpeg',
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-vcodec',
      'mjpeg',
      '-threads',
      '2',
      '-i',
      'pipe:0',
      '-i',
      score,
      '-vf',
      'colorspace=ispace=bt470bg:irange=pc:iprimaries=bt709:itrc=bt709:all=bt709:range=tv:format=yuv420p:fast=1',
      '-filter_threads',
      '2',
      '-c:v',
      'libx264',
      '-threads',
      '3',
      '-preset',
      'fast',
      '-crf',
      '17.5',
      '-maxrate',
      '9200k',
      '-bufsize',
      '12200k',
      '-pix_fmt',
      'yuv420p',
      '-colorspace',
      'bt709',
      '-color_range',
      'tv',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-movflags',
      '+faststart',
      result,
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  );
  const done = once(ff, 'close');
  for (let i = 0; i < duration * fps; i++) {
    await render(i / fps);
    if (!ff.stdin.write(canvas.toBuffer('image/jpeg', 97))) await once(ff.stdin, 'drain');
    if (i % 60 === 0) console.log('Vertical', film, i, '/', duration * fps);
    if (i % 48 === 0) global.gc?.();
  }
  ff.stdin.end();
  const [status] = await done;
  if (status) throw Error('ffmpeg ' + status);
  console.log(result);
}
