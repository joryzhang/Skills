import { ink } from './ink.mjs';
import { lim, mix, sm, rad, range, grad, halo, sparkle, disc, TAU, lightDust, rng } from './common.mjs';
const { PI, sin, cos, abs } = Math;
const paths = Object.fromEntries(Object.entries(ink).map(([k, [b, p]]) => [k, [b, new Path2D(p)]]));
export function write(c, text, x, y, size, color, t = 99, spacing = 1.08) {
  const pitch = spacing * size;
  let left = x - ((text.length - 1) * pitch) / 2;
  Array.from(text).forEach((ch, i) => {
    const u = sm(0, 0.48, t - i * 0.118);
    if (!u) return;
    const [[a, b, d, e], p] = paths[ch],
      scale = size / 1000;
    c.save();
    c.globalAlpha *= u;
    c.translate(left + i * pitch, y + size * 0.15 * (1 - u) + (ch === '，' ? 0.26 * size : 0));
    c.scale(scale, -scale);
    c.translate(-(a + d) / 2, -(b + e) / 2);
    c.fillStyle = color;
    c.fill(p);
    c.restore();
  });
}
export function number(c, s, x, y, width, height, fill, weight = 400, depth = 0) {
  c.save();
  c.font = weight + ' 210px "P052","Times New Roman",serif';
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  const a = c.measureText(s);
  const { actualBoundingBoxAscent: asc, actualBoundingBoxDescent: desc } = a;
  c.translate(x, y);
  c.scale(width / a.width, height / (asc + desc));
  const baseline = (asc - desc) * 0.5;
  if (depth) {
    c.strokeStyle = '#45130088';
    c.lineWidth = depth * 1.5;
    c.strokeText(s, 0, baseline + depth);
    c.fillStyle = '#92471c';
    c.fillText(s, 0, baseline + depth);
  }
  c.fillStyle = fill;
  c.fillText(s, 0, baseline);
  c.restore();
}
export function countdown(c, t, x, y, r, kind) {
  if (t < 6.78 || t >= 10.04) return;
  const mode = kind === 'whale' ? 1 : kind === 'lion' ? 2 : kind === 'train' ? 3 : 0;
  const u = lim((t - 7) / 3),
    n = Math.max(1, 3 - Math.floor(3 * u)),
    a = t - (10 - n);
  const k = sm(6.79, 7.02, t) * sm(10.02, 9.79, t);
  const col = mode === 1 ? '#b7fdff' : mode === 2 ? '#ffc552' : '#ffe4a7';
  c.save();
  c.globalAlpha = k;
  const pulse = sm(0.23, 0, a);
  halo(c, x, y, r * 2.6, mode === 2 ? '#9e0c00' : '#050816', mode === 3 ? 0.88 : 0.58, 2);
  if (mode === 3 || mode === 2) disc(c, x, y, r * 0.99, mode === 3 ? '#272655de' : '#9c0b0bd1');
  c.lineWidth = mode === 2 ? 5 : 1.7;
  c.strokeStyle = col;
  const trace = (radius, from, to) => {
    c.beginPath();
    c.arc(x, y, radius, from, to);
    c.stroke();
  };
  c.globalAlpha = k * 0.49;
  trace(r, -PI / 2, 1.5 * PI);
  c.lineWidth = 1.3;
  trace(0.86 * r, -PI / 2, 1.5 * PI);
  for (let i = 0; i < 60; i++) {
    const v = (i * TAU) / 60 - PI / 2;
    const tick = i % 5 === 0;
    if (!tick && mode === 2) continue;
    c.globalAlpha = (tick ? 0.98 : 0.59) * k;
    c.lineWidth = tick ? 3.2 : 1.4;
    c.beginPath();
    c.moveTo(x + cos(v) * r * (tick ? 0.88 : 0.928), y + sin(v) * r * (tick ? 0.88 : 0.928));
    c.lineTo(x + cos(v) * r * 0.975, y + sin(v) * r * 0.975);
    c.stroke();
  }
  c.globalAlpha = k;
  c.lineWidth = 3.9;
  trace(r, -PI / 2, (u - 0.25) * TAU);
  let q = (u - 0.25) * TAU,
    vx = x + cos(q) * r,
    vy = y + sin(q) * r;
  c.save();
  c.globalCompositeOperation = 'lighter';
  halo(c, vx, vy, r * 0.37, col, 1);
  sparkle(c, vx, vy, 17, '#fff8de', t);
  if (a > 0) {
    c.globalAlpha = k * sm(0.5, 0, a) * 0.65;
    c.lineWidth = 1.8;
    trace(r * (1.05 + 0.5 * a), 0, TAU);
  }
  c.restore();
  c.globalAlpha = k * (1 - 0.8 * sm(0.87, 1, a));
  const h = r * (1.01 + pulse * 0.12);
  c.shadowColor = mode === 2 ? '#ff8114' : col + '66';
  c.shadowBlur = 13;
  number(
    c,
    '' + n,
    x,
    y + r * 0.015,
    h * (n === 1 ? 0.72 : 0.86),
    h,
    mode === 1 ? '#e1ffff' : '#fff0bd',
    mode === 2 ? 700 : 400,
    mode === 2 ? 3 : 0,
  );
  c.restore();
}
// Separate year/inscription cues so the eye can find the animal first.
export function wish(c, t, x, y, w, caption, style = 0, delay = 0) {
  const time = t - 10 - delay;
  if (time < 0) return;
  let k = sm(0.04, 0.82, time);
  if (!k) return;
  const cold = style === 1,
    lion = style === 2,
    train = style === 3;
  const h = w * (lion ? 0.289 : 0.293),
    glow = cold ? '#75f8ff' : '#ffbb49';
  const v = y + (1 - k) * h * 0.24;
  c.save();
  c.globalAlpha = k;
  if (!train && !lion) halo(c, x, y + h * 0.26, w * 0.824, '#030f24', cold ? 0.42 : 0.64, 2);
  if (train || lion) {
    halo(c, x, y + h * 0.35, w * 0.82, lion ? '#a80a02' : '#281140', 0.74, 2);
  }
  const gold = grad(
    c,
    x,
    v - h * 0.53,
    x,
    v + h * 0.54,
    cold
      ? ['#ffffff', '#e1feff', '#c5fbff', '#77d8ed', '#f7ffff']
      : ['#ffe285', '#fffbe2', '#ffe59f', '#f3a645', '#ffec9f'],
  );
  c.shadowColor = lion ? '#50000096' : train ? '#180927ba' : glow + '88';
  c.shadowBlur = lion ? 6 : 17;
  c.shadowOffsetY = lion || train ? 4 : 0;
  const scale = 1 + 0.08 * (1 - k);
  number(c, '2027', x, v, w * scale, h * scale, gold, lion ? 700 : 400, lion ? 4 : 0);
  c.shadowBlur = 7;
  c.shadowColor = lion ? '#530505dd' : '#080823cd';
  c.shadowOffsetY = 2;
  const size = (caption.length === 4 ? 0.133 : 0.115) * w;
  const cy = v + h * 0.55 + size * 0.77;
  write(c, caption, x, cy, size, cold ? '#eaffff' : '#fff1c4', time - 0.69, 1.12);
  c.shadowBlur = 0;
  c.shadowOffsetY = 0;
  const wing = (w - caption.length * size * 1.12) * 0.49;
  if (wing > 12) {
    c.globalAlpha = k * sm(1.45, 2.25, time);
    for (let s of [-1, 1]) {
      const j = x + s * (w * 0.48),
        dx = -s * (wing - 9);
      c.fillStyle = grad(c, j, cy, j + dx, cy, [glow + '25', glow]);
      c.fillRect(j, cy, dx, 1.8);
      sparkle(c, j + dx, cy, 5, glow);
    }
  }
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const p = time - [0.35, 0.75, 1.11][i],
      j = x + w * [-0.396, 0.143, 0.433][i],
      a = y + h * [-0.48, 0.46, -0.49][i];
    const f = sm(0, 0.27, p) * sm(1.1, 0.27, p) + 0.18 * (0.5 + 0.5 * cos(i + time * 3));
    c.globalAlpha = k;
    halo(c, j, a, 55, glow, 0.9 * f);
    sparkle(c, j, a, w * 0.061 * f, '#fffaca', 0.14 * p + 0.25);
  }
  c.restore();
  lightDust(c, t, x, y + h * 0.55, w, 9081, sm(0, 0.58, time) * sm(3.65, 1.51, time) * 0.85, glow, 94);
}
