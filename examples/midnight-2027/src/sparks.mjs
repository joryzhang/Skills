// Mortars launch before the cue, stars coast under drag and then descend.
// The intervals are also the spotting sheet for the distant boom and echo.
import { halo, disc, lim, bell, sm, mix, TAU, rng, range, sparkle } from './common.mjs';
const { sin, cos, sqrt, pow, exp } = Math;
const palette = [
  ['#fff4ce', '#ffb843', '#e94414'],
  ['#fff9ee', '#ff7183', '#dd1741'],
  ['#f9fffe', '#6eb9ff', '#482fd2'],
  ['#fffee6', '#ffda83', '#ff6a1f'],
  ['#f0fff8', '#6cffcc', '#117f9e'],
];
export const shells = [
  // time, centre x and y, terminal radius, palette, type
  [1.24, 208, 491, 128, 3, 1],
  [2.6, 43, 363, 252, 1, 0],
  [3.44, 377, 256, 187, 3, 2],
  [4.8, 895, 142, 173, 2, 1],
  [5.31, 160, 316, 306, 0, 0],
  [6.12, 435, 608, 95, 1, 1],
  [7.03, 26, 633, 75, 3, 2],
  [8.01, 412, 545, 77, 2, 1],
  [9.03, 909, 208, 196, 1, 1],
  [10, 145, 305, 365, 0, 0],
  [10.26, 954, 87, 270, 1, 2],
  [10.66, 450, 432, 145, 3, 1],
  [11.18, 35, 52, 229, 2, 1],
  [11.45, 319, 540, 148, 1, 2],
  [12.25, 878, 129, 189, 3, 0],
  [12.77, 99, 407, 185, 1, 1],
  [13.25, 1000, 83, 214, 4, 1],
  [13.84, 485, 468, 127, 3, 2],
  [14.22, 114, 533, 183, 0, 0],
  [14.64, 948, 312, 254, 3, 0],
  [15.68, 491, 512, 91, 1, 2],
  [16.32, 17, 294, 180, 3, 0],
];
export function pyro(plan = shells) {
  const r = rng(27853);
  const shows = plan.map(([start, x, y, size, color, kind]) => {
    const willow = kind === 0,
      ring = kind === 2;
    const [hot, mid, smoke] = palette[color];
    const n = willow ? 116 : ring ? 89 : 74;
    const trail = range(n, (i) => {
      const a = (TAU * (i + 0.45 * r())) / n,
        z = ring ? 0.13 * sin(3 * a) : r() * 1.94 - 0.97;
      const f = sqrt(1 - z * z) * (0.78 + 0.23 * r()) * (ring ? 0.95 + 0.045 * cos(5 * a) : 1);
      return [cos(a) * f, sin(a) * f, z, 0.6 + 0.4 * r(), r(), r()];
    });
    return {
      start,
      x,
      y,
      size,
      color,
      kind,
      hot,
      mid,
      smoke,
      trail,
      life: willow ? 3.55 : 1.77,
      origin: mix(x, 330, 0.38),
    };
  });
  function glow(t) {
    let strength = 0,
      hue = [0, 0, 0],
      focus = [-400, 550, 430],
      bright = 0;
    for (const e of shows) {
      const u = t - e.start;
      if (u < -0.05 || u > 3.6) continue;
      const k = (sm(-0.025, 0.075, u) * exp(-1.6 * Math.max(0, u - 0.1)) * e.size) / 285;
      if (k > bright) {
        bright = k;
        focus = [e.x - 543, 730 - e.y, 440];
      }
      strength += k;
      const col = [
        [1, 0.55, 0.2],
        [1, 0.17, 0.24],
        [0.28, 0.52, 1],
        [1, 0.66, 0.29],
        [0.32, 0.93, 0.78],
      ][e.color];
      hue = hue.map((v, i) => v + k * col[i]);
    }
    return { strength, hue, focus };
  }
  function draw(c, t) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (let s = 0; s < shows.length; s++) {
      const { start, x, y, size: R, kind, hot, mid, smoke, origin, life, trail } = shows[s],
        u = t - start;
      if (u < -1.16 || u > life + 0.17) continue;
      function rocket(v) {
        const a = lim(1 + v / 1.16);
        return [mix(origin, x, a) + sin(a * 18 + s * 3) * 3, mix(806, y, 1.8 * a - 0.8 * a * a)];
      }
      if (u < 0.4) {
        c.save();
        for (let j = 0; j < 45; j++) {
          const v = u - j * 0.009;
          if (v < -1.16 || v > 0) continue;
          const [a, b] = rocket(v);
          const f = (1 - j / 45) ** 2;
          c.globalAlpha = 0.53 * f * sm(-1.15, -1, v);
          halo(c, a, b, 4 + (j % 6), mid, 0.48);
          disc(c, a + sin(j * 6 + s) * j * 0.16, b, 1.85 * (0.55 + f), hot);
        }
        if (u < 0) {
          const [a, b] = rocket(u);
          halo(c, a, b, 42, mid, 0.9);
          disc(c, a, b, 2.7, hot);
        }
        c.restore();
      }
      if (u < 0) continue;
      const power = sm(0.012, 0.088, u) * sm(life, life * 0.2, u);
      const burst = sm(0.0, 0.068, u) * Math.exp(-5.3 * u);
      halo(c, x, y, R * 1.65, smoke, 0.22 * power + 0.41 * burst);
      halo(c, x, y, 4 + R * 0.72, mid, 0.98 * burst + 0.13 * power);
      halo(c, x, y, 12 + R * 0.21, hot, 1.7 * burst);
      const willow = kind === 0,
        length = willow ? 0.86 : 0.29;
      const drag = willow ? 1.43 : 2.83;
      for (let i = 0; i < trail.length; i++) {
        const [vx, vy, vz, weight, j, k] = trail[i];
        const a = u - k * 0.052;
        if (a <= 0 || a > life * weight + 0.068) continue;
        const fade = sm(life * weight, life * weight * 0.45, a) * sm(0.015, 0.19, a);
        const z = 1 / (1 - 0.17 * vz);
        function pos(at) {
          const d = (1 - exp(-drag * at)) * R;
          return [
            x + (d * vx + at * at * (5 + k * 4)) * z,
            y + (d * vy + (willow ? 48 + 22 * j : 54 + 19 * k) * at * at) * z,
          ];
        }
        const [hx, hy] = pos(a);
        if (hx < -114 || hy < -110 || hx > (c.panoramaWidth || 1086) + 124 || hy > 1110) continue;
        const f = 0.65 + 0.35 * cos(16 * a + k * 29),
          power = fade * (0.45 + 0.5 * weight) * (0.58 + 0.52 * f);
        const unit = lim(R / 200, 0.67, 1.4) * z;
        c.lineWidth = unit * (willow ? 1.68 : 1.63);
        const L = Math.min(length * weight, a);
        c.globalAlpha = lim(power * 0.64);
        c.strokeStyle = mid;
        c.beginPath();
        c.moveTo(hx, hy);
        for (let h = 1; h <= 6; h++) c.lineTo(...pos(a - (L * h) / 6));
        c.stroke();
        c.globalAlpha = lim(power);
        halo(c, hx, hy, unit * 10, mid, 0.65);
        disc(c, hx, hy, unit * 1.45, hot);
        if (i % 7 === 1 && f > 0.75) sparkle(c, hx, hy, unit * 5, hot, i);
        if (!willow && k > 0.65) continue;
        const dt = willow ? 0.034 : 0.031;
        const count = L / dt;
        for (let h = 0; h < count; h++) {
          // Fixed emission times stop the embers from sliding down the tail.
          const born = (Math.floor(a / dt - j) - h + j) * dt,
            age = a - born;
          if (born < 0) continue;
          const q = sm(L, 0.0, age) * power * (0.67 + 0.31 * cos(h * 24 + i + u * 9));
          if (q < 0.075) continue;
          const [gx, gy] = pos(born),
            sx = gx + sin(122 * born + 34 * k) * age * 7;
          c.globalAlpha = lim(q);
          if (q > 0.33) halo(c, sx, gy, unit * 8, mid, 0.79);
          disc(c, sx, gy, unit * (1.2 + j * 1.18), h % 2 ? hot : mid);
        }
      }
      c.globalAlpha = 1;
    }
    c.restore();
  }
  return { draw, glow };
}
