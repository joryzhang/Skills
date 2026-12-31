// A single film sheet. The five frames are read from the lossless captures,
// so the contact sheet and MP4s show the same sets and poses.
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { W, H } from './frame.mjs';
import { rng, disc, line, sparkle, grad, TAU } from '../src/common.mjs';
const out = resolve(process.argv[2]);
mkdirSync(join(out, 'scope'), { recursive: true });
GlobalFonts.register(readFileSync(new URL('../art/letter.woff', import.meta.url)), 'Brush');
function clockface(c, x, y, r) {
  c.save();
  c.translate(x, y);
  const gold = grad(c, -r, -r, r, r, [
    '#7e4b30',
    '#f9b958',
    '#fffadb',
    '#ffa843',
    '#b86c22',
    '#fff0b5',
  ]);
  const circle = (s, w, a) => {
    c.globalAlpha = a;
    c.strokeStyle = gold;
    c.lineWidth = w;
    c.beginPath();
    c.arc(0, 0, s * r, 0, TAU);
    c.stroke();
  };
  for (const [s, w, a] of [
    [1.43, 1, 0.54],
    [1.35, 2, 0.39],
    [1.23, 3, 0.51],
    [1.216, 1, 0.79],
    [1.057, 1, 0.49],
    [1, 4, 0.96],
    [0.984, 2, 0.45],
    [0.8, 1.4, 0.6],
    [0.77, 1, 0.28],
  ])
    circle(s, w, a);
  c.save();
  for (let i = 0; i < 240; i++) {
    const main = i % 20 === 0;
    c.fillStyle = gold;
    c.globalAlpha = main ? 0.89 : 0.61;
    const d = main ? 27 : i % 4 === 0 ? 17 : 8;
    c.fillRect(-1, -1.203 * r, main ? 4 : 2, d);
    if (main) {
      sparkle(c, 0, -1.09 * r, 16, gold);
      c.beginPath();
      c.moveTo(-9, -0.922 * r);
      c.lineTo(0, -0.971 * r);
      c.lineTo(9, -0.922 * r);
      c.lineTo(0, -0.814 * r);
      c.closePath();
      c.fill();
    } else if (i % 4 === 0) disc(c, 0, -0.925 * r, 3.6, gold);
    c.rotate(TAU / 240);
  }
  c.restore();
  for (const [angle, size, width] of [
    [-0.004, 0.69, 19],
    [-0.22, 0.82, 8],
  ]) {
    c.save();
    c.rotate(angle);
    c.fillStyle = gold;
    c.beginPath();
    c.moveTo(0, 51);
    c.lineTo(-width, 0);
    c.lineTo(0, -size * r);
    c.lineTo(width, 0);
    c.closePath();
    c.fill();
    c.restore();
  }
  line(
    c,
    [
      [4, -47],
      [-67, 302],
    ],
    '#f7aa55',
    2,
  );
  disc(c, 0, 0, 31, gold);
  disc(c, 0, 0, 20, '#3f1917');
  disc(c, 0, 0, 12, gold);
  c.globalCompositeOperation = 'lighter';
  for (const [X, Y, radius] of [
    [0, -1.09 * r, 124],
    [0, 0, 69],
    [-0.54 * r, 0.94 * r, 61],
  ]) {
    const a = c.createRadialGradient(X, Y, 1, X, Y, radius);
    a.addColorStop(0, '#fff6b6');
    a.addColorStop(0.13, '#ff9b41a6');
    a.addColorStop(1, '#ff9b3d00');
    disc(c, X, Y, radius, a);
    sparkle(c, X, Y, 0.75 * radius, '#fff5cb');
  }
  c.restore();
}
const rGlobal = 377;
const title = createCanvas(W, H),
  c = title.getContext('2d');
const r = rng(12643);
c.fillStyle = grad(c, 100, 99, W, H, ['#0a101e', '#211425', '#4d121b', '#a82710']);
c.fillRect(0, 0, W, H);
const onyx = c.createRadialGradient(1644, 708, 150, 1644, 708, 1066);
onyx.addColorStop(0, '#180a14ed');
onyx.addColorStop(1, '#190c1800');
c.fillStyle = onyx;
c.fillRect(0, 0, W, H);
for (let i = 0; i < 8900; i++) {
  const x = r() * W,
    y = r() * H,
    z = r() ** 19;
  c.globalAlpha = 0.137 + 0.774 * r();
  disc(c, x, y, 0.7 + z * 2.3, i % 2 ? '#ffc669' : '#de9352');
  if (z > 0.974) sparkle(c, x, y, 11 + r() * 17, '#ffdb81', 0.01);
}
c.globalAlpha = 1;
clockface(c, 1723, 590, rGlobal);
const foil = grad(c, 311, 270, 525, 839, ['#ffe292', '#fff9dc', '#ffda7c', '#f29b3a', '#ffedb0']);
c.textAlign = 'center';
c.textBaseline = 'middle';
c.font = '240px "Brush"';
c.shadowColor = '#f7802944';
c.shadowBlur = 29;
for (const [i, ch] of Array.from('零点来信').entries()) {
  c.fillStyle = foil;
  c.fillText(ch, 318 + i * 245, 557);
}
c.shadowBlur = 0;
c.font = '103px "P052","Times New Roman",serif';
for (const [i, d] of [...'2027'].entries()) c.fillText(d, 561 + 84 * i, 795);
for (const s of [-1, 1]) {
  line(
    c,
    [
      [686 + 216 * s, 784],
      [686 + 409 * s, 784],
    ],
    foil,
    2,
  );
  sparkle(c, 686 + 433 * s, 784, 18, foil);
}
const file = title.toBuffer('image/png');
writeFileSync(join(out, 'scope', 'title.png'), file);
const gap = 6,
  w = 1000,
  h = w / 2;
const sheet = createCanvas(w * 2 + gap, h * 3 + gap * 2),
  s = sheet.getContext('2d');
s.fillStyle = '#170a0e';
s.fillRect(0, 0, sheet.width, sheet.height);
s.imageSmoothingQuality = 'high';
for (const [i, n] of ['title', 'rabbit', 'lion', 'whale', 'train', 'spring'].entries()) {
  const source = i === 0 ? title : await loadImage(join(out, 'scope', n + '.png'));
  s.drawImage(source, (w + gap) * (i % 2), (h + gap) * Math.floor(i / 2), w, h);
}
writeFileSync(join(out, 'panorama-2027.jpg'), sheet.toBuffer('image/jpeg', 95));
