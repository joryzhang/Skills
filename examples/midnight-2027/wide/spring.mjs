// Screen-space flight guides surround the actual wing joints of the two
// cranes. Each off-screen turn clears the 2:1 gate with its entire gold trail.
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { readFileSync, writeFileSync, mkdirSync, renameSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, join, relative } from 'node:path';
import { curve } from '../src/common.mjs';
import { scroll } from '../src/scroll.mjs';
import { plum } from '../src/plum.mjs';
import { cranes } from '../src/origami.mjs';
import { ink } from '../src/spring.mjs';
import { W, H } from './frame.mjs';
const ivory = curve([
  [2, 765, 931, 1.51],
  [3.12, 1230, 919, 1.67],
  [4.14, 1946, 723, 1.14],
  [4.91, 2782, 608, 0.74],
  [5.23, 3129, 556, 0.54],
  [5.49, -655, 1107, 0.71],
  [5.77, -354, 1097, 0.82],
  [6.62, 313, 978, 1.1],
  [7.86, 903, 928, 1.3],
  [9.16, 1364, 980, 1.55],
  [10.61, 1483, 948, 1.38],
  [11.83, 1492, 911, 1.18],
  [13.17, 1363, 937, 1.35],
  [14.54, 1267, 947, 1.41],
  [15.74, 1309, 924, 1.415],
  [16.88, 1388, 887, 1.35],
]);
const vermilion = curve([
  [2, 32, 708, 0.48],
  [3.07, 384, 819, 0.72],
  [4.17, 628, 1028, 1.11],
  [4.93, 1059, 967, 1.49],
  [6.02, 1840, 792, 1.25],
  [7.09, 2906, 677, 0.81],
  [7.35, 3298, 663, 0.57],
  [7.63, -532, 771, 0.42],
  [8.13, -170, 729, 0.51],
  [9.41, 414, 840, 0.71],
  [10.88, 1025, 686, 0.51],
  [11.91, 1582, 670, 0.48],
  [13.02, 1925, 791, 0.53],
  [14.7, 1966, 801, 0.54],
  [16.51, 1941, 812, 0.52],
]);
const bg = scroll(createCanvas, true);
const tree = plum(createCanvas, true);
const canvas = createCanvas(W, H),
  c = canvas.getContext('2d');
const font = readFileSync(new URL('../art/spring.woff', import.meta.url));
GlobalFonts.register(font, 'Spring');
function draw(t) {
  c.save();
  c.translate(0, -440);
  bg.paint(c, t);
  tree.back(c, t);
  cranes(c, t, tree.sprig, [ivory, vermilion]);
  tree.front(c, t);
  c.save();
  c.translate(28, 304);
  ink(c, t);
  c.restore();
  c.drawImage(bg.silk, 0, 0);
  c.restore();
}
const [root, res, test, ...samples] = process.argv.slice(2);
const key = createHash('sha256').update(font);
for (const p of ['spring', 'scroll', 'origami', 'motion', 'common', 'plum'])
  key.update(readFileSync(new URL('../src/' + p + '.mjs', import.meta.url)));
key.update(readFileSync(new URL('./frame.mjs', import.meta.url)));
key.update(readFileSync(new URL(import.meta.url)));
const dir = resolve(root, samples.length ? 'checks' : key.digest('hex').slice(0, 16), 'spring');
mkdirSync(dir, { recursive: true });
const w = Number(res);
const small = w === W ? canvas : createCanvas(w, w / 2);
function bytes(t) {
  draw(t);
  if (w !== W) {
    const q = small.getContext('2d');
    q.imageSmoothingQuality = 'high';
    q.drawImage(canvas, 0, 0, w, w / 2);
  }
  return small.toBuffer('image/png');
}
if (test === '1') {
  const a = bytes(5.2),
    b = bytes(14.1);
  if (a.equals(b) || !a.equals(bytes(5.2))) throw Error('Pose verification failed');
  console.log('Spring seeking OK');
}
const times = samples.length ? samples.map(Number) : Array.from({ length: 390 }, (_, i) => 3 + i / 30);
const start = Date.now();
for (const [i, t] of times.entries()) {
  const dest = join(dir, String(i).padStart(4, '0') + '.png');
  if (!samples.length && existsSync(dest)) continue;
  writeFileSync(dest + '.partial', bytes(t));
  renameSync(dest + '.partial', dest);
  if (i % 15 === 0) {
    global.gc?.();
    console.log('spring', i, '/', times.length, ((Date.now() - start) / 1000).toFixed(1) + 's');
  }
}
if (!samples.length) writeFileSync(join(root, 'spring.txt'), relative(root, dir));
console.log('Frames', dir);
