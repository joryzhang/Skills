// A single film sheet. The five frames are read from the lossless captures,
// so the contact sheet and MP4s show the same sets and poses.
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { W, H } from './frame.mjs';
import { rng, disc, line, grad, TAU } from '../src/common.mjs';
import { glint } from '../src/foil.mjs';
const out = resolve(process.argv[2]);
mkdirSync(join(out, 'scope'), { recursive: true });
GlobalFonts.register(readFileSync(new URL('../art/letter.woff', import.meta.url)), 'Brush');
// Long-exposure sparks follow arcing trails. A few scattered flashes light up the tips.
function blossom(c, x, y, radius, seed, colors) {
  const r = rng(seed);
  c.save();
  c.translate(x, y);
  c.scale(radius, radius);
  c.globalCompositeOperation = 'lighter';
  const bloom = (x, y, radius, ink, strength) => {
    const light = c.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, ink);
    light.addColorStop(0.19, ink + '60');
    light.addColorStop(0.54, ink + '20');
    light.addColorStop(1, ink + '00');
    c.globalAlpha = strength;
    disc(c, x, y, radius, light);
  };
  bloom(0, 0, 1.54, colors[0], 0.55);
  c.lineCap = 'round';
  for (let i = 0; i < 258; i++) {
    const a = ((i + r()) * TAU) / 258,
      bias = r() * 2 - 1;
    const d = Math.sqrt(1 - bias * bias) * (0.73 + 0.36 * r());
    const u = d * Math.cos(a),
      v = d * Math.sin(a),
      curl = (r() - 0.5) * 0.065;
    const droop = 0.12 + 0.23 * r();
    const path = (t) => [u * t + curl * t * t, v * t + droop * t * t * t];
    const col = colors[1 + (i % 3)],
      w = 0.0017 + 0.0039 * r(),
      alpha = 0.22 + 0.78 * r();
    const [tx, ty] = path(1);
    const trail = c.createLinearGradient(0, 0, tx, ty);
    trail.addColorStop(0, colors[0] + '00');
    trail.addColorStop(0.34, colors[0] + '68');
    trail.addColorStop(0.84, col);
    trail.addColorStop(1, col + '12');
    const start = 0.04 + 0.35 * r();
    c.beginPath();
    c.moveTo(...path(start));
    for (let j = 1; j <= 18; j++) c.lineTo(...path(start + ((1 - start) * j) / 18));
    c.lineWidth = w * 3.2;
    c.strokeStyle = trail;
    c.globalAlpha = 0.046 * alpha;
    c.stroke();
    c.lineWidth = w;
    c.globalAlpha = 0.7 * alpha;
    c.stroke();
    for (let j = 0; j < 47; j++) {
      const t = 0.17 + r() * 0.88;
      const [X, Y] = path(t);
      const scatter = 0.04 * t * t;
      c.globalAlpha = (0.27 + 0.71 * r()) * alpha;
      disc(c, X + scatter * (r() - 0.5), Y + scatter * (r() - 0.5), w * (0.25 + 1.32 * r() ** 3), col);
    }
    if (i % 4 === 0) {
      bloom(tx, ty, 0.068, colors[0], 0.39);
      c.globalAlpha = 0.84;
      glint(c, tx, ty, 0.008 + 0.027 * r(), colors[3], r() * 0.22);
    }
  }
  bloom(0, 0, 0.3, colors[1], 1);
  bloom(0, 0, 0.13, '#fff4ce', 1);
  c.globalAlpha = 1;
  glint(c, 0, 0, 0.135, '#fff3cc', 0.12);
  c.restore();
}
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
  if (z > 0.974) {
    const radius = 11 + r() * 17;
    if (x < 167 || x > 1220 || y < 376 || y > 860) glint(c, x, y, radius, '#ffdb81', 0.01);
  }
}
c.globalAlpha = 1;
blossom(c, 2164, 210, 184, 431, ['#ad2244', '#eb5940', '#f18481', '#ffba8d']);
blossom(c, 1437, 886, 173, 254, ['#af2612', '#d74724', '#f47a47', '#ffb565']);
blossom(c, 1740, 485, 465, 873, ['#ff5914', '#ffb64a', '#ffdb72', '#ffedba']);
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
c.font = '138px "P052","Times New Roman",serif';
for (const [i, d] of [...'2027'].entries()) c.fillText(d, 539 + 98 * i, 793);
for (const s of [-1, 1]) {
  line(
    c,
    [
      [686 + 241 * s, 784],
      [686 + 409 * s, 784],
    ],
    foil,
    2,
  );
  glint(c, 686 + 433 * s, 784, 18, foil);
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
