// World coordinates for all five widescreen sets. Each unit is one output pixel.
import { rng, range, mod, TAU, disc, halo, grad, sparkle, sm, bell } from '../src/common.mjs';
export const W = 2304,
  H = 1152;
const { sin, cos } = Math;
export function plate(c, sky, z, x = 0, y = 0) {
  c.save();
  c.imageSmoothingQuality = 'high';
  c.drawImage(sky, x + (W * (1 - z)) / 2, y + (H * (1 - z)) / 2, W * z, H * z);
  c.restore();
}
export function edges(c, color = '#050317', opacity = 0.45) {
  c.save();
  c.globalAlpha = opacity;
  c.scale(2, 1);
  const g = c.createRadialGradient(576, 564, 288, 576, 564, 867);
  g.addColorStop(0, color + '00');
  g.addColorStop(0.54, color + '27');
  g.addColorStop(1, color + 'ff');
  c.fillStyle = g;
  c.fillRect(0, 0, 1152, 1152);
  c.restore();
}
// Modulate the wind by distance from the lens. No particles restart inside the frame.
export function drift(seed, n) {
  const r = rng(seed);
  const pt = range(n, () => [r(), r(), r(), r(), r()]);
  return (c, t, near = false, speed = 1, alpha = 0.75, gold = false) => {
    c.save();
    if (gold) c.globalCompositeOperation = 'lighter';
    for (const [u, v, d, f, q] of pt) {
      if (d > 0.83 !== near) continue;
      const z = 0.19 + 1.3 * d * d;
      const x =
        mod(u * (W + 200) + speed * t * (26 + 85 * q) * z + 46 * z * sin(t * 1.13 + TAU * v), W + 200) -
        100;
      const y =
        mod(
          v * (H + 145) + (gold ? -1 : 1) * t * (65 + 96 * f) * z + 21 * cos(t * 2 + u * 18),
          H + 145,
        ) - 70;
      const a = (gold ? 1.35 : 1) * (0.85 + 3.6 * d * d + 19 * d ** 25);
      c.globalAlpha =
        (0.43 + 0.39 * q) * (0.7 + 0.29 * sin(2.2 * t + q * 72)) * (1 - 0.55 * d ** 6) * alpha;
      const tone = gold ? (f > 0.52 ? '#ffb435' : '#ffdc75') : f > 0.72 ? '#fff0c1' : '#f8faff';
      if (a < 2.83) disc(c, x, y, a, tone);
      else halo(c, x, y, a, tone, 1, d > 0.89 ? 2 : 1);
      if (gold && q > 0.88) sparkle(c, x, y, a * 2.9, '#fff5c5', t * 0.72 + f * 4);
    }
    c.restore();
  };
}
