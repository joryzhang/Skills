const { createCanvas } = require('@napi-rs/canvas');
const { TAU, smooth, random, linear, radial, paint, dot, light, glint } = require('./ink.cjs');
const { sin, cos, max, pow, abs, exp } = Math;
const W = 960,
  H = 1280;

function skyLantern() {
  const result = createCanvas(128, 160),
    c = result.getContext('2d');
  c.translate(64, 86);
  const shell = 'M-44 -57 Q-34 -75 0 -74 Q34 -75 44 -57 Q52 -14 28 48 Q0 58 -28 48 Q-52 -14 -44 -57Z';
  paint(c, shell, radial(c, 0, 38, 125, '#fffac2', '#ffd144', '#ff7d1a', '#ef3112', '#95171d'), '#ffce69', 2);
  paint(c, 'M-44 -57 Q0 -44 44 -57 M-19 -65 Q-27 -28 -15 48 M19 -65 Q27 -28 15 48', null, '#ffbd4a99', 2);
  paint(c, 'M-26 49 Q0 55 26 49 Q24 64 0 63 Q-24 64 -26 49', '#ffb637', '#fffc9e', 2);
  dot(c, 0, 44, 9, '#fffede');
  light(c, 0, 33, 35, 0.8);
  return result;
}
function goldDisc() {
  const moon = createCanvas(400, 400),
    c = moon.getContext('2d');
  c.beginPath();
  c.arc(200, 200, 196, 0, TAU);
  c.clip();
  c.fillStyle = radial(c, 148, 130, 290, '#fff6c0', '#ffe398', '#f3a441');
  c.fillRect(0, 0, 400, 400);
  const r = random(251);
  for (let i = 0; i < 6800; i++)
    dot(c, 400 * r(), 400 * r(), pow(r(), 6) * 10 + 1, i % 2 ? '#fffac81f' : '#df810c0a');
  return moon;
}
const lantern = skyLantern(),
  moon = goldDisc();
const rnd = random(887);
const sky = Array.from({ length: 95 }, () => ({
  x: rnd() * 1160 - 100,
  y: rnd() * 880 + 130,
  z: 0.16 + pow(rnd(), 2) * 0.84,
  a: rnd() * TAU,
}));
const windows = Array.from({ length: 160 }, () => [
  rnd() * W,
  780 + pow(rnd(), 1.6) * 350,
  rnd() * TAU,
  rnd() * 32 + 8,
]);

function drawCity(c, t, base) {
  const u = smooth(0.8, 3.75, t);
  const z = 1 + 0.51 * exp(-1.9 * max(0, t - 0.85)) + 0.054 * (1 - u) + 0.033 * smooth(4.15, 8.3, t);
  const dx = 11 * sin(1.4 * t) * (1 - u);
  c.save();
  c.translate(480 + dx, 735);
  c.scale(z, z);
  c.translate(-480, -735);
  c.drawImage(base, 0, 0, W, H);
  for (const [x, y, a, r] of windows)
    light(c, x, y, r, 0.055 + 0.085 * pow(0.5 + 0.5 * sin(t * 6 + a), 2), '#ff7b1d');
  for (const [x, y] of [
    [475, 686],
    [447, 757],
    [522, 761],
    [415, 855],
    [550, 857],
    [467, 975],
    [137, 1160],
    [752, 1155],
  ]) {
    light(c, x, y, 82, 0.12 + 0.08 * sin(t * 4.8 + x), '#ff8d29', 0.91);
  }
  glint(c, 480, 686, 7 + 12 * pow(0.5 + 0.5 * sin(t * 2.4), 5), 0.91);
  c.restore();
  const mx = 780 + 18 * cos(t * 0.6),
    my = 419 - 60 * u + 64 * smooth(4.5, 6.95, t);
  c.save();
  c.globalAlpha = 0.97 - 0.97 * smooth(2.6, 3.65, t) + 0.96 * smooth(5.74, 7.2, t);
  light(c, mx, my, 272, 0.31, '#eab25a');
  light(c, mx, my, 144, 0.54, '#ffb963');
  c.drawImage(moon, mx - 101, my - 101, 202, 202);
  c.restore();
  // Different-sized lanterns drift at different rates with wind and buoyancy.
  for (const l of sky) {
    const { z, a } = l,
      f = t - 1;
    const x = l.x + z * (f * 13 + 40 * sin(f * 0.8 + a)),
      y = l.y - f * (9 + 57 * z);
    if (y < 0 || y > 810 || x < -30 || x > 990) continue;
    const scale = 0.022 + z * z * 0.143;
    c.save();
    c.globalAlpha =
      smooth(820, 679, y) * smooth(40, 140, y) * (0.88 - 0.83 * smooth(5.25, 5.8, t) * smooth(421, 300, y));
    c.translate(x, y);
    c.rotate(0.19 * sin(t * 1.4 + a));
    light(c, 0, 0, 280 * scale, 0.35, '#fa7824');
    c.scale(scale, scale);
    c.drawImage(lantern, -64, -80);
    c.restore();
  }
}
function foreground(c, t) {
  // The closest sky lanterns cross the viewing plane at the outer edges.
  for (const [start, x, scale, v] of [
    [0.28, 120, 0.6, 328],
    [1.44, 863, 0.93, 432],
    [2.5, 46, 0.45, 291],
    [4.36, 928, 0.5, 282],
    [5.1, 120, 0.74, 251],
    [6.23, 831, 0.4, 231],
  ]) {
    const age = t - start,
      y = 1370 - age * v;
    if (y < -150 || y > 1450) continue;
    c.save();
    c.translate(x + age * 5 + sin(t * 1.45 + x) * 39, y);
    c.rotate(sin(age * 1.7) * 0.19);
    c.scale(scale, scale);
    light(c, 0, 5, 181, 0.44, '#f98423');
    c.drawImage(lantern, -64, -80);
    c.restore();
  }
  const r = random(508);
  for (let i = 0; i < 235; i++) {
    const z = pow(r(), 3),
      a = r() * TAU;
    const x = r() * 1170 - 105 + sin(t * (1.1 + z) + a) * (13 + z * 41);
    const y = 1340 - ((r() * 1450 + t * (49 + 77 * z)) % 1450);
    const glow = pow(0.5 + 0.5 * sin(4 * t + a), 3);
    if (x > 0 && x < W && y > -10 && y < H + 10) {
      c.save();
      c.globalAlpha = (0.18 + 0.75 * glow) * smooth(-5, 145, y);
      c.translate(x, y);
      c.rotate(a + 2.8 * t);
      c.fillStyle = i % 3 ? '#ffdc6b' : '#ff9e2b';
      c.fillRect(-0.55 - z, -2 * z, 1.2 + 2.3 * z, 1 + 4 * z);
      if (glow > 0.5) light(c, 0, 0, 8 + z * 15, 0.4 * glow);
      c.restore();
    }
  }
}

// Glyph silhouettes are pre-rendered so no system font is needed for export.
function letters(mask) {
  const result = createCanvas(1200, 600),
    c = result.getContext('2d');
  c.drawImage(mask, 0, 0);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = linear(c, 0, 15, 22, 310, '#fff4b9', '#ffd266', '#fff9ce', '#e89424', '#ffdf80');
  c.fillRect(0, 0, 1200, 600);
  c.globalCompositeOperation = 'source-atop';
  const r = random(945);
  for (let i = 0; i < 24000; i++) {
    c.fillStyle = i % 2 ? '#fffcdc75' : '#963d1044';
    c.fillRect(1200 * r(), 600 * r(), 1.7 * r() + 0.5, 2 * r() + 0.5);
  }
  return result;
}

function blessing(c, t, art, preview) {
  if (t < 5.15) return;
  const enter = smooth(5.14, 5.96, t);
  c.save();
  c.globalAlpha = enter;
  c.fillStyle = linear(c, 0, 0, 0, 407, '#00151d8e', '#00151d9f', '#00151d00');
  c.fillRect(0, 0, W, 407);
  c.restore();
  for (let i = 0; i < 8; i++) {
    const small = i >= 4;
    const a = smooth(small ? 5.93 : 5.17 + i * 0.125, small ? 6.54 : 5.56 + i * 0.125, t);
    if (!a) continue;
    const x = small ? 480 + (i - 5.5) * 67 : 191 + 186 * i;
    const y = small ? 271 : 133 + [3, -7, 2, -5][i];
    const size = small ? 54 : [204, 193, 207, 211][i];
    c.save();
    c.globalAlpha = a;
    c.translate(x, y + (1 - a) * 24);
    c.rotate(small ? 0 : [-0.11, 0.045, -0.078, 0.028][i]);
    const d = size * (1 + (small ? 0.12 : 0.38) * pow(1 - a, 2));
    light(c, 0, 0, d * 0.96, 0.13 + 0.51 * (1 - a), '#fbac2d');
    c.drawImage(art, (i % 4) * 300, small ? 300 : 0, 300, 300, -d / 2, -d / 2, d, d);
    c.restore();
  }
  // The small lacquer seal is the same one on the closed packet.
  const press = smooth(5.76, 5.91, t);
  if (press) {
    c.save();
    c.globalAlpha = press;
    const d = 51 * (1 + (1 - press) * 1.7);
    c.translate(877, 185);
    c.rotate(-0.14);
    c.beginPath();
    c.arc(0, 0, d * 0.49, 0, TAU);
    c.clip();
    c.drawImage(preview, 350, 52, 78, 78, -d / 2, -d / 2, d, d);
    c.restore();
    light(c, 875, 185, 92, 0.65 * exp(-10 * abs(t - 5.89)));
  }
  const flourish = smooth(5.98, 6.65, t);
  if (flourish) {
    for (const dir of [-1, 1]) {
      c.save();
      c.translate(480 + dir * 154, 271);
      c.scale(0.66 * flourish * dir, 1);
      c.globalAlpha = flourish;
      paint(
        c,
        'M0 0 L103 0 Q114 -1 112 -7 Q109 -12 104 -7 Q102 0 115 0 L145 0 M78 0 Q95 0 94 7 Q92 12 87 8',
        null,
        '#ffce6d',
        1.7
      );
      glint(c, 150, 0, 7);
      c.restore();
    }
  }
  for (let i = 0; i < 4; i++) {
    glint(c, 160 + i * 186, [97, 171, 94, 149][i], 22 * exp(-90 * (t - 5.9 - i * 0.39) ** 2));
  }
}

module.exports = { drawCity, foreground, letters, blessing };
