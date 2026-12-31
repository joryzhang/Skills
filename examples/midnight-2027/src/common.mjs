// Scene space matches the portrait negatives. Clocks are in seconds.
import { samplePath } from './motion.mjs';
export const W = 1086,
  H = 1448,
  TAU = Math.PI * 2,
  rad = Math.PI / 180,
  endTime = 18;
export const lim = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const mix = (a, b, f) => a + (b - a) * f;
export const sm = (a, b, t) => {
  const u = lim((t - a) / (b - a));
  return u * u * (3 - 2 * u);
};
export const bell = (t, p, w) => Math.exp(-(((t - p) / w) ** 2));
export const mod = (x, n) => x - n * Math.floor(x / n);
export const frac = (x) => x - Math.floor(x);
export const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
export function rng(s) {
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export function curve(knots) {
  const keys = knots.map(([t, x, y = 0, z = 0, v]) => ({ t, p: [x, y, z], v }));
  return (t) => samplePath(keys, t);
}
export async function photo(url) {
  const p = new Image();
  p.src = url;
  await p.decode();
  return p;
}
export function paper(w = W, h = H, read = false) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c.getContext('2d', { willReadFrequently: read });
}
export function stops(g, a) {
  a.forEach(([p, c]) => g.addColorStop(p, c));
  return g;
}
export function grad(c, x, y, x1, y1, colors) {
  return stops(
    c.createLinearGradient(x, y, x1, y1),
    colors.map((v, i) => [i / (colors.length - 1), v]),
  );
}
export function disc(c, x, y, r, fill) {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}
export function line(c, points, col, lw = 1) {
  c.strokeStyle = col;
  c.lineWidth = lw;
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}
export function sparkle(c, x, y, r, col, ang = 0) {
  const a = c.globalAlpha;
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(-r, 0);
  for (let i = 0; i < 4; i++) {
    c.quadraticCurveTo(-0.06 * r, -0.04 * r, 0, -r);
    c.rotate(Math.PI / 2);
  }
  c.fill();
  c.restore();
  c.globalAlpha = a;
}
const dots = new Map();
export function halo(c, x, y, r, color, alpha = 1, style = 0) {
  if (r <= 0 || alpha < 0.001) return;
  if (!c.panoramaWidth && (x + r < 0 || x - r > W || y + r < 0 || y - r > H)) return;
  const k = color + ':' + style;
  if (!dots.has(k)) {
    const n = style === 1 ? 96 : 192,
      p = paper(n, n),
      h = n / 2;
    const s =
      style === 1
        ? [
            [0, 1],
            [0.36, 0.87],
            [0.64, 0.74],
            [0.82, 0.72],
            [0.96, 0.13],
            [1, 0],
          ]
        : style === 2
          ? [
              [0, 1],
              [0.12, 0.92],
              [0.32, 0.65],
              [0.72, 0.18],
              [1, 0],
            ]
          : [
              [0, 1],
              [0.075, 0.88],
              [0.18, 0.48],
              [0.32, 0.26],
              [0.63, 0.055],
              [1, 0],
            ];
    p.fillStyle = stops(
      p.createRadialGradient(h, h, 0, h, h, h),
      s.map(([v, a]) => [
        v,
        color +
          Math.round(a * 255)
            .toString(16)
            .padStart(2, '0'),
      ]),
    );
    p.fillRect(0, 0, n, n);
    dots.set(k, p.canvas);
  }
  let a = c.globalAlpha;
  c.globalAlpha = a * lim(alpha);
  c.drawImage(dots.get(k), x - r, y - r, 2 * r, 2 * r);
  c.globalAlpha = a;
}
export function filmEdges(amount = 0.32, col = '#0d0517') {
  const c = paper(543, 724),
    g = c.createRadialGradient(270, 346, 146, 270, 346, 465);
  g.addColorStop(0, col + '00');
  g.addColorStop(0.63, col + '17');
  g.addColorStop(1, col + Math.round(255 * amount).toString(16));
  c.fillStyle = g;
  c.fillRect(0, 0, 543, 724);
  return c.canvas;
}
export function flurries(seed, n, base = false) {
  const rand = rng(seed);
  const pts = range(n, () => [rand(), rand(), rand(), rand(), rand(), rand()]);
  return function (c, t, { wind = 0, speed = 1, opacity = 1, front = false, glow = 0 } = {}) {
    c.save();
    if (glow) c.globalCompositeOperation = 'lighter';
    for (const [u, v, a, b, d, p] of pts) {
      const z = 0.2 + 1.2 * d * d;
      if (front !== d > 0.8) continue;
      const x =
        mod(
          u * (W + 140) + t * (wind + (p - 0.4) * 21) * z + Math.sin(t * 0.93 + TAU * a) * 28 * z,
          W + 140,
        ) - 70;
      const y =
        mod(v * (H + 140) + t * (51 + b * 81) * speed * z + 14 * Math.cos(t * 2 + v * 7), H + 140) - 70;
      let radius = base ? 1.1 + 2.2 * d + 7 * d ** 18 : 1 + 5.5 * d ** 3 + 16 * d ** 21;
      c.globalAlpha = lim(
        opacity * (0.4 + 0.5 * a) * (0.77 + 0.2 * Math.cos(2.4 * t + p * 42)) * (1 - 0.56 * d ** 6),
      );
      if (radius < 2.8) disc(c, x, y, radius, p < 0.3 ? '#fff0c9' : '#ffffff');
      else
        halo(c, x, y, radius * (1 + d * 0.45), p < 0.32 ? '#ffe6ba' : '#f6faff', 1, d > 0.88 ? 2 : 1);
    }
    c.restore();
  };
}
export function lightDust(c, t, px, py, s, seed, alpha, col = '#f9a03b', count = 72) {
  if (alpha < 0.002) return;
  const rand = rng(seed);
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const u = rand(),
      v = rand(),
      w = rand(),
      x = px + (u - 0.5) * s + Math.sin(2 * t + w * 6) * 9;
    const p = frac(v + 0.3 * t * w),
      y = py - p * s * 0.38;
    c.globalAlpha = lim(alpha * Math.sin(Math.PI * p) * (0.55 + 0.44 * Math.sin(4.4 * t + w * 32)));
    halo(c, x, y, 6 + w * 11, col, 1);
    disc(c, x, y, 0.8 + w * 0.94, '#fff8df');
  }
  c.restore();
}
export const scenes = {
  rabbit: ['小兔等零点', '岁岁有你'],
  lion: ['醒狮开门红', '好事连连'],
  whale: ['鲸跃星海', '山海皆可越'],
  train: ['开往春天', '下一站，春天'],
};
