import * as T from 'three';
import {
  W,
  H,
  TAU,
  rng,
  paper,
  mod,
  sm,
  lim,
  bell,
  disc,
  grad,
  line,
  sparkle,
  halo,
  range,
} from './common.mjs';
import { rail, yaw, mileage } from './viaduct.mjs';
const { sqrt, exp, PI, sin, cos, abs, max, min } = Math;
function puff(r, i) {
  const c = paper(292, 292);
  const warm = i % 3;
  const gradient = c.createRadialGradient(122, 84, 1, 146, 146, 135);
  for (const [p, col] of [
    [0, warm ? '#fff2d8' : '#ffe8d4'],
    [0.46, warm ? '#ffc597' : '#ffae95'],
    [0.716, '#ff9a81ef'],
    [0.874, '#ffa2958a'],
    [1, '#ffba9600'],
  ])
    gradient.addColorStop(p, col);
  c.fillStyle = gradient;
  c.fillRect(0, 0, 292, 292);
  c.lineCap = 'round';
  // Short, clustered curved brush strokes, dragged in the direction of flow.
  for (let j = 0; j < 3055; j++) {
    const a = r() * TAU,
      d = 128 * sqrt(r());
    const side = sin(a) < -0.27;
    const v = r();
    c.strokeStyle = side ? (v > 0.4 ? '#fff9e0' : '#ffd9ab') : v > 0.65 ? '#ffe5b3' : '#db5e70';
    c.globalAlpha = (0.084 + 0.215 * r()) * sm(132, 98, d);
    c.lineWidth = 0.59 + 5.7 * r() ** 4;
    c.beginPath();
    c.ellipse(146, 146, d, d * 0.94, 0, a, a + 0.27 * r());
    c.stroke();
  }
  for (let j = 0; j < 1800; j++) {
    const a = TAU * r(),
      q = r() * 132;
    c.globalAlpha = r() * 0.29 * sm(132, 116, q);
    c.fillStyle = r() > 0.46 ? '#fff5ce' : '#a55978';
    c.fillRect(146 + q * cos(a), 146 + q * sin(a), 0.57 + r() * 2.28, 0.56 + r() * 1.22);
  }
  return c.canvas;
}
export function steam(wide = false) {
  const r = rng(813909),
    sprites = range(5, (i) => puff(r, i));
  const clouds = [];
  // A pair of smaller eddies detaches at each exhaust stroke. Emit at a
  // path distance, not a frame count. Exhaust is present before frame zero.
  for (let i = -31; i < 61; i++) {
    const target = (i * TAU * 0.745) / 4;
    let at = target / 3.36;
    for (let j = 0; j < 5; j++) at += (target - mileage(at)) / 3.36;
    for (let j = 0; j < 3; j++)
      clouds.push({
        at: at + j * 0.092,
        index: Math.floor(r() * 5),
        q: r(),
        d: r() - 0.5,
        drift: r() * TAU,
        layer: j,
      });
  }
  return (c, t, projected, gun) => {
    c.save();
    const u = 1710 / gun[2];
    c.save();
    c.translate(gun[0], gun[1]);
    c.scale(u, u);
    c.fillStyle = grad(c, 0, 0, 0.28, -0.67, ['#ffa582a6', '#ffd29d65', '#ffcab500']);
    c.beginPath();
    c.moveTo(-0.29, 0.15);
    c.bezierCurveTo(-0.46, -0.72, 0.69, -1.31, 1, -1.72);
    c.lineTo(1.45, -0.45);
    c.quadraticCurveTo(0.34, -0.41, 0.36, 0.14);
    c.fill();
    c.restore();
    for (const { at, index, q, d, drift, layer } of clouds) {
      const a = t - at;
      if (a < 0 || a > 7.5) continue;
      const e = 1 - exp(-1.56 * a);
      const s = mileage(at);
      const p = new T.Vector3(...rail(s, 0, 4.89));
      p.x += 1.809 * sin(yaw(s)) + e * (d * 0.82 + 0.39 * cos(a * 1.46 + drift)) + 0.97 * a;
      p.z += 1.809 * cos(yaw(s)) - 0.33 * a;
      p.y += e * (0.961 + 0.354 * q + 0.33 * sin(a + drift)) + 0.672 * a + 0.341 * a * q;
      const [x, y, z] = projected(p);
      if (z < 1 || x > (wide ? 3100 : 1496) || y < -461) continue;
      const k = 1660 / z;
      const w = k * (0.43 + e * (0.78 + 0.38 * q) + 0.267 * a) * (layer === 2 ? 0.73 : 1);
      const floor = wide ? 0.17 * w - sm(985, 2120, x) * 210 : 316 + 0.81 * w - sm(642, 1201, x) * 307;
      const Y =
        y +
        e * 11 * sin(t * 2.3 - a * 3.24 + drift) +
        sm(5, 6.93, t) * sm(0, 0.271, a) * 0.5 * (floor - y + sqrt((y - floor) ** 2 + 42));
      c.save();
      if (wide) {
        const spread = e * (9 + 31 * a) * (0.34 + 0.3 * layer);
        c.translate(x + spread * cos(drift + a * 1.47), Y + spread * sin(drift + 0.81 * a));
      } else c.translate(x, Y);
      c.rotate(0.31 * d + sin(0.7 * t + drift) * e * 0.26 + a * d * 0.391);
      c.globalAlpha = sm(0, 0.127, a) * sm(7.37, 2.47, a) * (0.819 - 0.121 * layer);
      if (wide) {
        const size = (0.72 + 0.28 * q) * (layer === 2 ? 0.7 : 1);
        c.globalAlpha *= 0.879 - 0.28 * sm(2, 5.6, a);
        c.scale(size, size);
      }
      c.drawImage(sprites[index], -1.165 * w, -1.02 * w, 2.33 * w, 2.04 * w);
      c.restore();
    }
    c.globalCompositeOperation = 'lighter';
    const strength = sm(8.14, 10.14, t) * sm(15.01, 11.2, t);
    halo(c, gun[0], gun[1] - 24, 159, '#ffa655', 0.27 + 0.16 * strength);
    for (let i = 0; i < 141; i++) {
      const a = mod(5.84 + t + i * 1.771, 3.201);
      const x = gun[0] + (179 + 61 * cos(i * 45)) * a + sin(a * 3.61 + i * 21) * 51 * a;
      const y = gun[1] - (144 + 23 * sin(i * 17)) * sqrt(a) + 29 * a * cos(i * 3 + a);
      c.globalAlpha =
        sm(0, 0.13, a) *
        sm(3.19, 1.14, a) *
        (0.4 + 0.53 * strength) *
        (0.75 + 0.22 * sin(29 * i + t * 5));
      disc(c, x, y, 1.56 + 0.87 * sin(i * 41), '#fff5bc');
      if (i % 4 === 0) halo(c, x, y, 18, '#ffc835', 0.93);
      if (i % 11 === 0) sparkle(c, x, y, 11, '#ffedb3', i + t * 0.47);
    }
    c.restore();
  };
}
function falling(c, t, x, y, at, vx, vy, size) {
  const u = t - at;
  if (u < 0 || u > 1.83) return;
  const s = sm(0, 0.27, u) * sm(1.82, 1, u);
  const X = x + u * vx,
    Y = y + u * vy;
  const k = 0.34 * u * size;
  c.globalAlpha = s;
  const g = grad(c, X - k * vx, Y - k * vy, X, Y, ['#ff8c8e00', '#ffb78985', '#fffcb3']);
  c.lineWidth = 4 * size;
  c.strokeStyle = g;
  c.beginPath();
  c.moveTo(X - k * vx, Y - k * vy);
  c.lineTo(X, Y);
  c.stroke();
  halo(c, X, Y, 59 * size, '#ffbd56', 0.68);
  sparkle(c, X, Y, 17 * size, '#ffffcd', t * 0.82);
}
// At twelve the small stars above the engine break into a shower to the
// left and right of the clock. Keep the middle of the sky for the greeting.
export function meetStars() {
  const r = rng(72);
  const points = range(149, (i) => [r() * W, 430 * r(), 0.25 + 0.69 * r(), TAU * r()]);
  const shower = range(143, (i) => [i % 2 ? 1 : -1, r(), r(), r(), r()]);
  return (c, t) => {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const [x, y, w, a] of points) {
      c.globalAlpha = 0.68 * (0.61 + 0.36 * sin(a + 2.6 * t));
      disc(c, x, y, 1.9 * w, '#fffde0');
      if (w > 0.81) {
        halo(c, x, y, 21, '#ffc74e', 0.58);
        sparkle(c, x, y, 11 * w, '#ffe8b6', 0.16 * sin(t));
      }
    }
    for (const p of [
      [981, 31, 0.218, -348, 173, 0.82],
      [798, -106, 0.59, -509, 213, 0.45],
      [931, 172, 3, -395, 218, 0.69],
      [614, -46, 5.77, -496, 283, 0.79],
      [1129, 149, 7.08, -319, 176, 0.49],
      [1007, -8, 13.47, -284, 210, 0.94],
      [459, -11, 15.81, -272, 208, 0.66],
    ]) {
      falling(c, t, ...p);
    }
    if (t > 9.73) {
      const impact = bell(t, 10.095, 0.35);
      c.globalAlpha = 1;
      halo(c, 528, 185, 538, '#ffa743', 0.42 * impact);
      for (const [side, o, h, p, d] of shower) {
        const a = t - 9.881 - o * 0.367;
        if (a < 0 || a > 4.41) continue;
        const q = (1 - exp(-1.61 * a)) / 0.95;
        const x = 531 + side * (156 + 611 * h) * q + 22 * sin(p * 57 + a * 4.14) * a;
        const y = 163 - (512 * p - 101) * q + 108 * a * a;
        c.globalAlpha = sm(0, 0.14, a) * sm(3.47, 1.41, a) * (0.65 + 0.34 * cos(t * 6 + o * 151));
        line(
          c,
          [
            [x - 22 * side * h * exp(-a), y - 14 * a + 17 * p],
            [x, y],
          ],
          d > 0.45 ? '#ffe479' : '#ffb39a',
          1.4 + d,
        );
        halo(c, x, y, 21 * d, '#ffcb37', 0.92);
        if (o > 0.73) sparkle(c, x, y, 10 * d, '#fffad2', a * 0.5);
      }
    }
    c.restore();
  };
}
export function lantern(c, t, lamp, badge, gun, engine, cars, at) {
  const [x, y, z] = lamp,
    r = 511 / z;
  c.save();
  c.globalCompositeOperation = 'lighter';
  const f = 1 + 0.18 * sin(t * 3.6) + 0.54 * bell(t, 10.07, 0.38);
  for (let i = 0; i < 7; i++) {
    const low = y + r * (3.1 + i * 0.57),
      high = y + r * (0.94 - 0.371 * i),
      left = x - r * (7 + 0.31 * i);
    c.fillStyle = grad(c, x, y, left, (high + low) / 2, ['#ffb94855', '#ffb94624', '#ffbd5b00']);
    c.globalAlpha = f * 0.237;
    c.beginPath();
    c.moveTo(x, y - 0.63 * r);
    c.lineTo(left, high);
    c.lineTo(left, low);
    c.lineTo(x, y + 0.61 * r);
    c.fill();
  }
  c.globalAlpha = 1;
  halo(c, x, y, r * 6.2, '#ff7024', 0.76 * f);
  halo(c, x, y, r * 2.76, '#ffc929', 0.66 * f);
  halo(c, x, y, r * 1.1, '#fff8af', 0.91);
  for (let i = 0; i < 65; i++) {
    const u = mod(t * 0.239 + i * 0.7145, 1);
    const dx = x - u * r * 7.2,
      dy = y + (u * (2.51 + 2.77 * cos(41 * i + t)) - 0.28) * r;
    c.globalAlpha = sin(PI * u) * (0.59 + 0.39 * sin(5 * t + i));
    if (i % 4) disc(c, dx, dy, 0.79 + 2.482 * (1 - u), '#ffd981');
    else halo(c, dx, dy, r * 0.33, '#ffe279', 0.96);
  }
  c.globalAlpha = 1;
  const hit = bell(t, 5.58, 0.33) + bell(t, 10.09, 0.51) + bell(t, 16.87, 0.55);
  halo(c, badge[0], badge[1], r * 3.17, '#ffbb3b', 0.6 * hit);
  sparkle(c, badge[0] + 0.27 * r, badge[1] - 0.29 * r, r * 1.31 * hit, '#fff6a3', 0.6 * t);
  for (let j = -1; j < cars.length; j++) {
    const car = j === -1 ? engine.group : cars[j];
    for (let k = 0; k < (j === -1 ? 1 : 6); k++) {
      const [a, b, d] = at(car, 1.525, 2.933, j === -1 ? -2.391 : (k - 2.5) * 1.033);
      if (a > (c.panoramaWidth || W) + 86 || d > 43 || d < 1) continue;
      if (j >= 0 && a < x + r * 3.4) continue;
      const f = 0.251 + 0.052 * sin(1.57 * t + j + k * 3) + 0.17 * sm(10.73, 13.37, t);
      halo(c, a, b, 2013 / d, '#ff8f1a', f * sm(44, 30, d));
    }
  }
  // Flurry kicked up by the wheel flanges.
  for (let j = 0; j < 97; j++) {
    const off = mod(t * 1.25 + j * 0.715, 1);
    const [X, Y, Z] = at(
      engine.group,
      1.31 + 0.291 * off,
      0.13 + off * (1 - off) * (0.3 + 0.914 * sin(j) ** 2),
      1.86 - off * 5.6,
    );
    const w = 45 / Z;
    c.globalAlpha = 0.87 * sin(PI * off);
    disc(c, X, Y, w * (0.43 + 0.51 * cos(j * 31) ** 2), '#ffe3b5');
    if (j % 12 === 0) halo(c, X, Y, 11 * w, '#ffbb5a', 0.44);
  }
  c.restore();
}

function fir(seed) {
  const r = rng(seed),
    c = paper(572, 987);
  c.lineCap = 'round';
  line(
    c,
    [
      [283, 57],
      [286, 963],
    ],
    '#21172d',
    16,
  );
  for (let j = 23; j >= 0; j--) {
    const u = j / 23,
      y = 55 + u * 756;
    for (const side of [1, -1]) {
      const w = side * (14 + (0.65 + 0.35 * r()) * u ** 0.729 * 247);
      const drift = 42 + 142 * u;
      const px = 285 + w,
        py = y + drift;
      for (let i = 0; i < 4; i++) {
        const a = y + 8 * r();
        c.beginPath();
        c.moveTo(282, a + 38 * u);
        c.quadraticCurveTo(285 + 0.73 * w, y + drift * 0.53, px, py);
        c.lineWidth = 11 + 23 * u;
        c.strokeStyle = i % 2 ? '#202345' : '#181a38';
        c.stroke();
      }
      for (let i = 0; i < 184; i++) {
        const k = r(),
          a = (i - k * 95) * 0.87;
        const x = 282 + w * k,
          Y = y + drift * k + 13 * sin(16 * k + u) + u * 21;
        const d = r() * (12 + u * 36);
        c.lineWidth = 2 + r() * 4;
        c.strokeStyle = ['#20203d', '#1e2147', '#444577', '#253963', '#342c51'][i % 5];
        c.beginPath();
        c.moveTo(x, Y);
        c.lineTo(x + d * side * (0.44 + 0.57 * sin(a)), Y + (0.61 + 0.71 * cos(a)) * d);
        c.stroke();
      }
      for (let i = 0; i < 52; i++) {
        const k = r(),
          x = 281 + w * k,
          Y = y + drift * k + 7 * sin(11 * k + j) + 8 * cos(3 * k) + 12 * u;
        const a = 4 + (8 + 9 * r()) * u;
        disc(c, x, Y, a, '#8287b5');
        disc(c, x - 1.8, Y - 5, a * 0.95, i % 2 ? '#c1bedb' : '#939bc9');
        disc(c, x - 2, Y - 9, a * 0.76, i % 2 ? '#ffe1d6' : '#eccdd9');
        line(
          c,
          [
            [x - a * 0.53, Y - a * 0.39 - 7],
            [x + side * a * 0.42, Y - a * 0.6 - 5],
          ],
          '#fff0ce',
          2.1,
        );
      }
    }
  }
  return c.canvas;
}
export function spruce() {
  const a = fir(120),
    b = fir(569);
  return (c, t, s) => {
    const v = 1 + 0.16 * sin(0.19 * s);
    c.drawImage(a, -457 - 81 * sin(0.052 * s), 803 + 172 * sin(0.225 * s), 686 * v, 1131 * v);
    c.drawImage(b, 887 + 142 * cos(s * 0.339), 954 + 102 * cos(0.16 * s), 598, 1047);
    for (let i = 0; i < 3; i++) {
      const u = mod(s * 0.033 + 0.333 * i, 1);
      const x = 1526 - 2010 * u;
      const h = 1296 + 144 * sin(u * PI);
      c.drawImage(i % 2 ? a : b, x - 365, h - 152, 746, 1347);
    }
  };
}
