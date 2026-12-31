// The five-set edit. Solid shots share the original lossless frames. Only
// the short transitions require compositing. No video is decoded or enlarged.
import { createCanvas, loadImage } from '@napi-rs/canvas';
import {
  existsSync,
  writeFileSync,
  copyFileSync,
  linkSync,
  renameSync,
  mkdirSync,
  readFileSync,
} from 'node:fs';
import { resolve, join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { W, H } from './frame.mjs';
import { sm, TAU, rng, range, lim, disc, sparkle } from '../src/common.mjs';

// First output frame, shot, in-point in that shot, transition half-width.
// Keep the whole breach on a single horizon. White spray gives way to
// fireworks over Xi'an, then one flower becomes the sun in the paper sky.
const cuts = [
  [0, 'rabbit', 0, 0],
  [44, 'lion', 75, 4],
  [82, 'train', 75, 0],
  [114, 'whale', 114, 6],
  [275, 'rabbit-clean', 203, 5],
  [314, 'spring', 291, 8],
];
const root = resolve(process.argv[2]);
const key = createHash('sha256').update(readFileSync(new URL(import.meta.url)));
const inputs = {};
for (const name of new Set(cuts.map((x) => x[1]))) {
  const rel = readFileSync(join(root, name + '.txt'), 'utf8').trim();
  inputs[name] = resolve(root, rel);
  if (!inputs[name].startsWith(root + '/')) throw Error('Invalid frame directory');
  key.update(rel);
}
const output = join(root, key.digest('hex').slice(0, 16), 'overture');
mkdirSync(output, { recursive: true });
function filename(n) {
  return String(n).padStart(4, '0') + '.png';
}
function input(idx, n) {
  const [entry, name, offset] = cuts[idx];
  const path = join(inputs[name], filename(n - entry + offset));
  if (!existsSync(path)) throw Error('Missing original frame ' + path);
  return path;
}
const final = createCanvas(W, H),
  c = final.getContext('2d');
const film = createCanvas(W, H),
  f = film.getContext('2d');
const r = rng(281452),
  specks = range(89, () => [r() * TAU, r(), r(), r()]);
function flare(x, y, radius, rgb, opacity, ratio = 1) {
  c.save();
  c.translate(x, y);
  c.scale(1, ratio);
  c.globalAlpha = lim(opacity);
  const l = c.createRadialGradient(0, 0, 0, 0, 0, radius);
  for (const [v, a] of [
    [0, 1],
    [0.06, 0.73],
    [0.36, 0.27],
    [1, 0],
  ])
    l.addColorStop(v, `rgba(${rgb},${a})`);
  disc(c, 0, 0, radius, l);
  c.restore();
}
async function blend(i, n, p) {
  const [first, second] = await Promise.all([loadImage(input(i - 1, n)), loadImage(input(i, n))]);
  for (const img of [first, second]) {
    if (img.width !== W || img.height !== H) throw Error('Wrong gate size');
  }
  const center = i === 1 ? [1170, 483] : i === 3 ? [765, 211] : i === 4 ? [1490, 956] : [1258, 326];
  const [x, y] = center;
  const u = sm(0, 1, p),
    peak = Math.sin(p * Math.PI) ** 2;
  const reach = Math.hypot(Math.max(x, W - x), Math.max(y, H - y));
  const band = i === 3 ? 961 : i === 5 ? 600 : 701;
  const radius = u * (reach + band);
  c.drawImage(first, 0, 0);
  f.clearRect(0, 0, W, H);
  f.drawImage(second, 0, 0);
  f.save();
  f.globalCompositeOperation = 'destination-in';
  const m = f.createRadialGradient(x, y, Math.max(0, radius - band), x, y, Math.max(1, radius));
  m.addColorStop(0, '#ffffffff');
  m.addColorStop(0.29, '#ffffffef');
  m.addColorStop(0.75, '#ffffff48');
  m.addColorStop(1, '#ffffff00');
  f.fillStyle = m;
  f.fillRect(0, 0, W, H);
  f.restore();
  c.drawImage(film, 0, 0);
  c.save();
  c.globalCompositeOperation = 'lighter';
  const tint = i === 3 || i === 4 ? '135,210,255' : '255,184,83';
  const centerR = radius - band * 0.42;
  if (centerR > 1) {
    const shaft = c.createRadialGradient(x, y, Math.max(0, centerR - 207), x, y, centerR + 207);
    shaft.addColorStop(0, `rgba(${tint},0)`);
    shaft.addColorStop(0.5, `rgba(${tint},.155)`);
    shaft.addColorStop(1, `rgba(${tint},0)`);
    c.globalAlpha = peak;
    c.fillStyle = shaft;
    c.fillRect(0, 0, W, H);
  }
  flare(x, y, 1131, tint, 0.65 * peak);
  flare(x, y, 1806, tint, 0.44 * peak, 0.033);
  flare(x, y, 510, '255,242,201', 0.89 * peak);
  for (const [a, z, k, h] of specks) {
    const d = (47 + u * 1331) * (0.33 + z * 0.88);
    const X = x + d * Math.cos(a),
      Y = y + d * Math.sin(a) + 27 * p * p;
    c.globalAlpha = peak * (0.22 + 0.65 * k);
    if (h > 0.92) sparkle(c, X, Y, 12 + 9 * k, '#ffe8a3', 2 * p + z * TAU);
    else disc(c, X, Y, 0.86 + 2.3 * h, '#fff8c4');
  }
  c.restore();
  return final.toBuffer('image/png');
}
for (let n = 0; n < 390; n++) {
  const path = join(output, filename(n));
  if (existsSync(path)) continue;
  const i = cuts.findIndex(([inFrame, , , w]) => w && Math.abs(n - inFrame) < w);
  if (i < 0) {
    const a = cuts.findLastIndex(([entry]) => n >= entry);
    const src = input(a, n);
    try {
      linkSync(src, path);
    } catch (e) {
      if (!['EXDEV', 'EPERM', 'EACCES'].includes(e.code)) throw e;
      copyFileSync(src, path);
    }
  } else {
    const [entry, , , w] = cuts[i];
    const part = path + '.partial';
    writeFileSync(part, await blend(i, n, (n - entry + w) / (2 * w)));
    renameSync(part, path);
  }
  if (n % 30 === 0) {
    global.gc?.();
    console.log('overture', n, '/ 390');
  }
}
writeFileSync(join(root, 'overture.txt'), relative(root, output));
console.log('Frames', output);
