import { ink } from './ink.mjs';
import { sm, grad, halo, sparkle, lightDust } from './common.mjs';
const { cos } = Math;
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
