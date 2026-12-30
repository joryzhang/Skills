// The Dragon Gate. Portal and lagoon use world coordinates, while the lantern
// hero follows a separate projected arc so it can pass close to the camera.
const carp = require('../carp.cjs');
const { TAU, ramp, smooth, random, linear, light, glint } = require('../ink.cjs');
const { sin, cos, PI, abs, min, max, atan2 } = Math;

function landscape(c, t, base) {
  c.drawImage(base, 0, 0, 960, 1280);
  const rng = random(167);
  const pulse = 0.5 + 0.5 * cos(t * 4);
  for (const [x, y] of [
    [157, 236],
    [214, 283],
    [352, 198],
    [605, 198],
    [742, 283],
    [805, 236],
  ]) {
    light(c, x, y, 41, 0.44 + 0.32 * cos(t * 5 + x), '#ff9a26');
  }
  light(c, 480, 414, 185, 0.19 + 0.12 * pulse, '#ffb734');
  light(c, 480, 557, 282, 0.37 + 0.17 * pulse, '#ffe390', 0.16);

  // Falling strands accelerate over the lip and break into spray near the pool.
  c.save();
  c.lineCap = 'round';
  for (let i = 0; i < 390; i++) {
    const u = (rng() + t * (0.68 + rng() * 0.47)) % 1;
    const dx = (rng() - 0.5) * 340;
    const x = 480 + dx * (1 - 0.32 * u * u) + sin(t * 4 + i) * (1 + u * 3);
    const y = 563 + 412 * u ** 1.67,
      len = 9 + (21 + rng() * 62) * u;
    c.globalAlpha = (0.09 + 0.29 * rng()) * sin(PI * u);
    c.strokeStyle = i % 4 === 0 ? '#068382' : i % 3 ? '#fffee5' : '#9fffff';
    c.lineWidth = 0.6 + 2.1 * rng();
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 1.4 * sin(i + 5 * t), y + len * 0.43, x - 0.001 * dx * len, y + len);
    c.stroke();
  }
  c.restore();
  for (let i = 0; i < 95; i++) {
    const u = (rng() + t * (rng() * 0.39 + 0.55)) % 1,
      x = 480 + 600 * (rng() - 0.5);
    const y = 1010 - u * (65 + rng() * 74);
    light(c, x + 55 * u * sin(i), y, 30 + 78 * u, sin(u * PI) * 0.057, '#bdfaff', 0.71);
  }
  for (let i = 0; i < 235; i++) {
    const x = 480 + (rng() - 0.5) * (115 + 815 * rng()),
      y = 1024 + rng() * 239;
    const flicker = max(0, sin(t * (4 + rng() * 5) + i));
    light(
      c,
      x + 19 * sin(i + t * 2),
      y + 3 * sin(t * 6 + i),
      5 + 24 * rng(),
      0.74 * flicker,
      abs(x - 480) < 120 ? '#ffbb45' : '#69eeff',
      0.13
    );
  }
  for (let i = 0; i < 137; i++) {
    const y = 1020 - ((rng() * 1000 + (46 + 93 * rng()) * t) % 1050);
    const x = 480 + 941 * (rng() - 0.5) + 26 * sin(t * 1.8 + i);
    glint(c, x, y, 1.6 + 6 * max(0, cos(i * 0.77 + t * 4)) ** 7, 0.78);
  }
}

// Spray and foam split into ballistic droplets. The leading rings expand on the
// surface instead of following the spray into the air.
function splash(c, t, at, x, y, size, seed) {
  const age = t - at;
  if (age < 0 || age > 1.52) return;
  const u = age / (0.51 + 0.43 * size);
  const rng = random(seed);
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  c.globalCompositeOperation = 'lighter';
  c.lineCap = 'round';
  for (let j = 0; j < 5; j++) {
    const dt = u - 0.068 * j;
    if (dt < 0 || dt > 1.5) continue;
    const r = 18 + 393 * dt ** 0.66;
    c.globalAlpha = 0.56 * (1 - smooth(0, 1.5, dt));
    c.lineWidth = 3.3 - dt * 1.9;
    c.strokeStyle = j % 2 ? '#5df7ff' : '#d2fff6';
    for (let k = 0; k < 6; k++) {
      c.beginPath();
      c.ellipse(0, 0, r, r * 0.154, 0, (k * PI) / 3 + j, ((k + 0.85) * PI) / 3 + j);
      c.stroke();
    }
  }
  c.globalAlpha = 1;
  light(c, 0, 0, 240, 1 - smooth(0, 0.65, u), '#afffff', 0.26);
  const count = size > 0.7 ? 358 : 68;
  for (let i = 0; i < count; i++) {
    const dt = u - rng() * 0.18;
    const vx = (rng() - 0.5) * 1190;
    const vy = (0.51 + 0.67 * rng()) * (1070 - 0.79 * abs(vx));
    const h = 13 * (rng() - 0.5),
      w = 0.5 + 3.5 * rng() ** 3;
    if (dt < 0 || dt > vy / 1150) continue;
    const px = vx * (dt + 0.037),
      py = dt * (1150 * dt - vy) + h;
    const head = min(dt, (i % 4 ? 0.014 : 0.21) * (1 - smooth(0.08, 0.46, dt))) + 0.001;
    c.globalAlpha = 0.84 - 0.55 * smooth(0.21, 0.72, dt);
    c.strokeStyle = i % 4 ? '#90ecfa' : '#cdfff6';
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(px, py);
    c.quadraticCurveTo(
      px - (vx * head) / 2,
      py + ((vy - 2300 * dt) * head) / 2,
      px - vx * head,
      (dt - head) * (1150 * (dt - head) - vy) + h
    );
    c.stroke();
    if (i % 8 === 0) light(c, px, py, 11, 0.45, '#e7ffff');
  }
  c.restore();
}

// [takeoff, duration, near bank, far bank, water plane, clearance, scale].
const shoal = [
  [2.26, 0.94, 785, 130, 1066, 184, 0.19],
  [2.42, 0.85, 868, 391, 1037, 181, 0.136],
  [2.5, 0.93, 764, 154, 1151, 152, 0.249],
  [2.71, 0.76, 909, 526, 1072, 180, 0.153],
  [2.82, 0.68, 839, 414, 1163, 94, 0.137],
];

function fishSchool(c, t) {
  shoal.forEach(([at, seconds, right, left, y, height, size], i) => {
    const u = (t - at) / seconds,
      d = right - left;
    const x = right - d * u,
      rise = 4 * height * u * (1 - u);
    if (u > 0 && u < 1.34) {
      const angle = atan2(4 * height * (2 * u - 1), d);
      light(c, x + 92 * size, y, size * 610, 0.37 * (1 - smooth(0.94, 1.21, u)), '#ffa52b', 0.18);
      c.save();
      c.beginPath();
      c.rect(-300, 0, 1500, y);
      c.clip();
      c.translate(x, y - rise);
      c.scale(-1, 1);
      carp(c, 0, 0, size, angle, t * 11 + i * 4);
      c.restore();
    }
    splash(c, t, at, right, y, size * 1.82, i + 283);
    splash(c, t, at + seconds, left, y, size * 2.18, i + 133);
  });
}

const cubic = (a, b, c, d, u) =>
  a * (1 - u) ** 3 + 3 * b * u * (1 - u) ** 2 + 3 * c * u * u * (1 - u) + d * u ** 3;
function leap(t) {
  const u = ramp(3.6, 4.62, t),
    v = ramp(4.62, 5.94, t);
  const x = v ? cubic(740, 917, 580, 480, v) - 72 * sin(PI * v) ** 2 : cubic(115, 290, 603, 740, u);
  const y = v ? cubic(610, 506, 349, 444, v) : cubic(1260, 829, 690, 610, u);
  const s = (0.57 + 0.39 * smooth(3.68, 4.71, t)) * (1 - smooth(4.37, 5.97, t));
  const a = -1.19 + 0.78 * smooth(3.74, 4.45, t) - 2.44 * smooth(4.6, 5.35, t) - 0.35 * v;
  return { x, y, s, a };
}

function wake(t) {
  const { x, y, s, a } = leap(t);
  return [x - 293 * s * cos(a), y - 293 * s * sin(a)];
}

function silk(c, t) {
  // A moving delay line traces the caudal joint, with a phase lag between
  // individual water threads and a downward pull on the older droplets.
  const fade = smooth(3.75, 4.06, t) * (1 - smooth(5.76, 6.24, t));
  if (!fade) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  const points = Array.from({ length: 70 }, (_, j) => wake(t - j * 0.013));
  for (let i = 0; i < 18; i++) {
    c.beginPath();
    for (let j = 0; j < points.length; j++) {
      const [x, y] = points[j],
        q = j / (points.length - 1);
      const wave = 5.9 * t - 7 * q + i * 1.91;
      const w = (17 + 2.9 * i) * sin(PI * q) ** 0.63;
      c.lineTo(x + w * cos(wave), y + w * sin(wave) + 152 * q * q);
    }
    const [x0, y0] = points[0],
      [x1, y1] = points[points.length - 1];
    c.strokeStyle = linear(c, x0, y0, x1, y1, '#ffe686eb', i % 3 ? '#ff9f2a95' : '#76eeffc7', '#65f2ff00');
    c.globalAlpha = fade * (i % 3 ? 0.65 : 0.12);
    c.lineWidth = i % 3 ? 1.7 : 14;
    c.stroke();
  }
  c.globalAlpha = fade;
  const rng = random(982);
  for (let i = 0; i < 342; i++) {
    const born = 3.67 + rng() * 2.18,
      u = t - born;
    const phase = rng() * TAU,
      vx = 245 * (rng() - 0.5),
      vy = 197 * (rng() - 0.5);
    if (u < 0 || u > 0.94) continue;
    const [x, y] = wake(born);
    const px = x + (0.29 + u) * vx,
      py = y + (0.31 + u) * vy + 172 * u * u;
    glint(c, px, py, 1.2 + 11 * max(0, cos(phase + 12 * u)) ** 6, 1 - smooth(0.25, 0.94, u));
  }
  c.restore();
}

module.exports = function lagoon(c, t, img) {
  const push = smooth(2.1, 5.38, t),
    rush = smooth(4.64, 6.24, t);
  const zoom = 1 + 0.175 * push + 1.14 * rush;
  const cy = 414 - 54 * push * (1 - rush) + 36 * rush;
  const pool = cy + (1160 - 414) * zoom;
  c.save();
  c.translate(480, cy);
  c.scale(zoom, zoom);
  c.translate(-480, -414);
  landscape(c, t, img.falls);
  if (t < 4.58) fishSchool(c, t);
  c.restore();
  if (t <= 3.56) return;

  c.save();
  c.fillStyle = '#042234';
  c.globalAlpha = 0.24 * smooth(3.67, 4.31, t) * (1 - smooth(5.1, 5.84, t));
  c.fillRect(0, 0, 960, 1280);
  c.globalAlpha = 1;
  silk(c, t);
  const { x, y, s, a } = leap(t);
  if (s > 0.002) {
    c.save();
    c.beginPath();
    c.rect(0, 0, 960, pool);
    c.clip();
    light(c, x - 182 * s * cos(a), y - 182 * s * sin(a), 374 * s, 0.42, '#ff7819');
    carp(c, x, y, s, a, 5.3 * (t - 3.6) + 0.97);
    c.restore();
  }
  splash(c, t, 3.66, 157, pool, 1.21, 672);
  splash(c, t, 3.82, 295, pool + 19, 0.73, 213);
  c.restore();
};
