// Energy builds in the middle of the gate. The same projection continues in the sky.
const { Path2D } = require('@napi-rs/canvas');
const { TAU, smooth, random, radial, linear, dot, glint, light, paint } = require('../ink.cjs');
const { abs, max, min, pow, cos, sin, exp, PI, floor } = Math;
const hit = (t, when, width) => exp(-(((t - when) / width) ** 2));
function wash(c, value, color) {
  if (value < 0.001) return;
  c.save();
  c.globalAlpha *= min(1, value);
  c.fillStyle = color;
  c.fillRect(-15, -15, 990, 1310);
  c.restore();
}
function ring(c, x, y, r, hue, weight = 1) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.lineWidth = weight;
  c.strokeStyle = hue;
  c.stroke();
}
function halo(c, t) {
  const dt = t - 6.24;
  const opacity = smooth(5.36, 5.84, t) * smooth(7.51, 6.47, t);
  if (!opacity) return;
  c.save();
  c.translate(480, 450);
  const scale =
    0.37 + 0.63 * smooth(5.37, 5.84, t) - 0.52 * smooth(5.94, 6.24, t) + 1.16 * smooth(6.24, 7.48, t);
  c.scale(scale, scale);
  c.globalAlpha = opacity;
  c.lineJoin = 'round';
  const filigree = linear(c, -148, -315, 134, 284, '#fff9c4', '#ffbe3e', '#fff5c0', '#feb118', '#fffece');
  for (const [r, w] of [
    [132, 3],
    [138, 1],
    [212, 1.2],
    [222, 4],
    [229, 1.6],
    [263, 2.3],
    [309, 1],
    [314, 2.4],
  ])
    ring(c, 0, 0, r, filigree, w);
  c.save();
  c.rotate(-t * 0.87);
  for (let i = 0; i < 120; i++) {
    c.rotate(TAU / 120);
    const d = i % 5 === 0 ? 23 : 10;
    c.fillStyle = i % 5 ? '#ffef94' : '#fff';
    c.fillRect(-1, 270, 1.9, d);
    if (i % 10 === 0) {
      paint(c, 'M0 212 Q-7 240 -29 245 Q-5 253 0 277 Q5 253 29 245 Q7 240 0 212Z', '#034c59', filigree, 2.1);
      paint(c, 'M0 233L8 245L0 257L-8 245Z', '#82ffed', filigree, 1.2);
      glint(c, 0, 310, 17 + 8 * sin(i + t * 11));
    }
  }
  c.restore();
  c.rotate(0.62 * t);
  for (let i = 0; i < 16; i++) {
    c.rotate(TAU / 16);
    paint(c, 'M0 101 Q-55 154 0 211 Q55 154 0 101Z', '#ffaa171c', filigree, 1.4);
    paint(
      c,
      'M-29 142 Q-25 169 -5 179 Q-4 150 -29 142 M29 142 Q25 169 5 179 Q4 150 29 142',
      null,
      filigree,
      1.3
    );
    paint(
      c,
      'M-52 303 Q-15 311 0 375 Q15 311 52 303 M-16 323 Q0 342 0 395 Q0 342 16 323',
      null,
      filigree,
      1.35
    );
    if (i % 2 === 1) light(c, 0, 306, 58, 0.75);
  }
  c.restore();
}
// Segmented discharges: fixed branch points and independently jittered tips.
function discharge(c, t, from, to, seed, alpha, ice = false) {
  if (alpha < 0.014) return;
  const r = random(seed),
    jitter = random(815 + floor(t * 16)),
    [x, y] = from;
  const dx = to[0] - x,
    dy = to[1] - y;
  c.save();
  c.globalAlpha = alpha;
  c.globalCompositeOperation = 'lighter';
  c.lineJoin = 'round';
  const color = ice ? '#5fe5ff' : '#ffbe29';
  function bolt(x, y, dx, dy, depth) {
    const seg = depth ? 45 : 19;
    let v = 0;
    const p = new Path2D();
    p.moveTo(x, y);
    for (let i = 1; i <= seg; i++) {
      const u = i / seg;
      v = (v + (r() - 0.5) * 0.088 + (jitter() - 0.5) * 0.024) * 0.77;
      const a = v * sin(u * PI) ** 0.4;
      const px = x + u * dx + dy * a,
        py = y + u * dy - dx * a;
      p.lineTo(px, py);
      if (depth && i % 9 === 2 && i < 38) {
        const s = (i % 2 ? 1 : -1) * (0.11 + 0.17 * r());
        bolt(px, py, dx * 0.17 + dy * s, dy * 0.17 - dx * s, 0);
        light(c, px, py, 53, 0.26, color);
      }
    }
    const w = depth ? 1.1 : 0.39;
    paint(c, p, null, color + '24', w * 21);
    paint(c, p, null, color + '5e', w * 8);
    paint(c, p, null, '#fffdf4', w * 2.8);
  }
  bolt(x, y, dx, dy, 1);
  c.restore();
}
// Dust and glowing fragments on a perspective projection. Lines accelerate near camera.
function speedLines(c, t, amount, x, y, scale = 1) {
  if (amount < 0.01) return;
  c.save();
  c.translate(x, y);
  c.globalCompositeOperation = 'lighter';
  const rnd = random(91580);
  for (let i = 0; i < 524; i++) {
    const a = rnd() * TAU;
    const z = 1 - ((rnd() + t * (0.37 + 0.42 * rnd())) % 1);
    const d = (80 / (z + 0.026)) * scale,
      dx = cos(a),
      dy = sin(a);
    const l = 5 + d * d * 0.00027 * rnd();
    if (d > 1240) continue;
    c.globalAlpha = amount * smooth(84, 246, d) * (0.17 + rnd() * 0.8);
    c.beginPath();
    c.moveTo(dx * d, dy * d);
    c.lineTo(dx * (d + l), dy * (d + l));
    c.lineWidth = 0.7 + d * 0.003;
    c.strokeStyle = i % 8 === 0 ? '#76ffe8' : '#ffda78';
    c.stroke();
  }
  c.restore();
}
function threshold(c, t) {
  if (t < 2.41) wash(c, smooth(2.39, 2.1, t), '#fff0bf');
  if (t < 5.35 || t > 7.54) return;
  const dt = t - 6.24;
  const dark = smooth(5.4, 5.96, t) * smooth(6.6, 6.12, t);
  wash(c, 0.55 * dark, '#001832');
  halo(c, t);
  const charge = smooth(5.4, 6.14, t) * smooth(6.6, 6.29, t);
  if (charge) {
    const r = random(9502);
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 470; i++) {
      const a = r() * TAU,
        q = 1 - ((r() + t * (0.73 + r())) % 1);
      const d = 13 + q * q * 720,
        ang = a + 1.28 * q;
      const l = d + q * q * 70;
      const x = 480 + d * cos(ang),
        y = 450 + d * sin(ang);
      c.globalAlpha = charge * (1 - q) * 0.88;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(480 + l * cos(ang + q * 0.09), 450 + l * sin(ang + q * 0.09));
      c.lineWidth = r() * 2.4 + 0.43;
      c.strokeStyle = i % 3 ? '#ffce53' : '#64ffff';
      c.stroke();
    }
    c.restore();
    light(c, 480, 450, 276, charge, '#ff9e15');
    light(c, 480, 450, 631, charge, '#ffb71d', 0.068);
    light(c, 480, 450, 116, charge, '#ffffce');
    glint(c, 480, 450, 161 * charge, charge);
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5 + 0.27;
      discharge(
        c,
        t,
        [480 + 991 * sin(a), 450 + 996 * cos(a)],
        [480, 450],
        107 + i,
        hit(t, 5.89 + 0.1 * i, 0.1),
        i % 2
      );
    }
  }
  if (dt >= 0) {
    for (let j = 0; j < 3; j++) {
      const d = dt - j * 0.079;
      if (d <= 0) continue;
      const rad = 1201 * (1 - exp(-d * 3.27));
      c.save();
      c.globalAlpha = smooth(1, 0.13, d);
      c.beginPath();
      c.arc(480, 450, rad, 0, TAU);
      c.strokeStyle = j === 1 ? '#acfdfd' : '#fff4c7';
      c.lineWidth = 6 * exp(-d * 2);
      c.stroke();
      c.strokeStyle = '#ff990936';
      c.lineWidth = 46 * exp(-d * 1.5);
      c.stroke();
      c.restore();
    }
    const r = random(7206);
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 726; i++) {
      const a = r() * TAU,
        speed = 339 + r() * 1353,
        d = speed * (1 - exp(-2 * dt)),
        l = 1 + 49 * r() * exp(-4 * dt);
      const x = 480 + d * cos(a),
        y = 450 + d * sin(a) + dt * dt * 260;
      c.globalAlpha = smooth(1.22, 0.21, dt) * (0.37 + r() * 0.62);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + l * cos(a), y + l * sin(a));
      c.strokeStyle = i % 6 ? '#ffce57' : '#7bfffd';
      c.lineWidth = 0.8 + 3.1 * r();
      c.stroke();
    }
    c.restore();
  }
  speedLines(c, t, hit(t, 6.5, 0.36), 480, 450);
  light(c, 480, 450, 942, hit(t, 6.28, 0.33), '#ffb128');
}
function clouds(c, t, img) {
  const zoom = 1 + 0.22 * smooth(6.24, 9.55, t) + 0.81 * smooth(11.08, 12.21, t);
  const px = 510 + 365 * cos(t * 1.57),
    py = 177 + 935 * smooth(10.38, 11.98, t);
  c.drawImage(img.sky, px * (1 - zoom), py * (1 - zoom), 960 * zoom, 1280 * zoom);
  const vignette = radial(c, 480, 540, 970, '#04192311', '#04182219', '#00122247', '#00122296');
  c.fillStyle = vignette;
  c.fillRect(0, 0, 960, 1280);
  light(c, 480, 250, 866, 0.15 + 0.09 * sin(t * 3.7), '#2adfff');
  for (const [when, x, y] of [
    [6.64, 76, 732],
    [7.09, 836, 826],
    [8.18, 285, 574],
    [8.83, 816, 679],
    [9.16, 227, 760],
    [9.32, 748, 642],
    [10.34, 187, 709],
    [11.18, 796, 719],
    [11.46, 180, 864],
    [11.68, 493, 932],
  ]) {
    const a = hit(t, when, 0.14);
    if (a < 0.02) continue;
    light(c, x, 45, 680, a * 0.53, '#38cafa');
    discharge(c, t, [x + (x < 510 ? 125 : -190), -4], [x, y], x, a, true);
    light(c, x, y, 394, 0.52 * a, '#72ecff');
  }
  const rush = hit(t, 9.4, 0.66);
  speedLines(c, t, 0.1 + max(0.65 * rush, hit(t, 11.69, 0.39)), 450, 600);
  const r = random(1848);
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 412; i++) {
    const a = r() * TAU;
    const v = pow(r(), 2);
    const x = ((r() * 1480 + 380 * t * (1 + v)) % 1480) - 196,
      y = r() * 1280 + 75 * cos(a + t * 3);
    const p = pow(0.5 + sin(a + t * 9) * 0.5, 4);
    c.globalAlpha = 0.22 + p * 0.5;
    if (i % 17 === 1) glint(c, x, y, 22 * p);
    else dot(c, x, y, 1.3 + v * 4.9, i % 8 ? '#ffbf41' : '#8cfeff');
  }
  c.restore();
}
// Peripheral, faster sparks sweep over the lens as the dragon rushes past.
function foreground(c, t) {
  if (t < 6.24 || t >= 12) return;
  const rush = smooth(8.1, 9.58, t) * smooth(11.84, 10.54, t);
  const rnd = random(921);
  if (rush) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 82; i++) {
      const v = 0.51 + rnd() * 0.8;
      const x = ((rnd() * 1840 + v * t * 1530) % 1840) - 384,
        y = rnd() * 1460 - 90 + 61 * cos(t * 4 + i);
      const a = rush * (0.45 + rnd() * 0.55) * (0.24 + smooth(140, 490, abs(x - 480)) * 0.72);
      const d = (21 + rnd() * 186) * v;
      c.globalAlpha = a;
      c.fillStyle = linear(c, x - d, y, x, y, '#ffab1d00', '#ff941b', '#ffef99');
      c.beginPath();
      c.moveTo(x - d, y + d * 0.4);
      c.lineTo(x, y);
      c.lineTo(x + 6, y - 5);
      c.fill();
      light(c, x, y, v * 51, 0.52, '#ff7c09');
    }
    c.restore();
  }
  const glow = hit(t, 9.26, 0.21);
  light(c, 846, 604, 709, 0.44 * glow, '#ff9c24', 0.075);
}
function cut(c, t) {
  if (t > 5.97 && t < 6.55) wash(c, hit(t, 6.24, 0.118), '#fffadd');
  if (t < 11.21 || t > 12.39) return;
  // The lightning focus becomes the finial of the Bell Tower.
  const a = hit(t, 11.86, 0.32);
  if (t < 11.87)
    for (let k = 0; k < 3; k++) discharge(c, t, [-115 + k * 583, -20], [480, 688], 897 + k, a, k === 1);
  light(c, 480, 688, 1260, a, '#ffc134', 0.102);
  light(c, 480, 688, 484, a, '#ffb819');
  speedLines(c, t, hit(t, 11.93, 0.28), 480, 688, 1.12);
  glint(c, 480, 688, 370 * a, a);
  wash(c, hit(t, 11.86, 0.132), '#ffe699');
}
function lanterns(c, t) {
  const rnd = random(1200),
    u = t - 11.82;
  c.save();
  for (let i = 0; i < 214; i++) {
    const d = rnd() ** 2;
    const x = 960 * rnd() + 27 * sin(t * 0.95 + i),
      y = 751 + rnd() * 623 - (159 * d + 38) * u;
    const size = 2.4 + 12 * d;
    c.globalAlpha = 0.87 * smooth(914, 674, y) * smooth(300, 448, y);
    if (y < 302 || y > 904) continue;
    c.fillStyle = linear(c, x, y - size, x, y + size, '#d33115', '#fb6a0c', '#ffed8a');
    c.beginPath();
    c.roundRect(x - size * 0.6, y - size * 0.8, size * 1.2, size * 1.6, size * 0.26);
    c.fill();
    light(c, x, y + size * 0.52, 3.8 * size, 0.73, '#ffa216');
  }
  c.restore();
  const r = random(3664);
  for (let i = 0; i < 109; i++) {
    const x = 960 * r(),
      y = r() * 339 + 744;
    light(c, x, y, 17 + r() * 26, 0.08 + 0.15 * (0.5 + 0.5 * cos(t * 4 + i)), '#ff9024');
  }
  glint(c, 480, 688, 14 + 12 * sin(t * 4.4));
}
module.exports = { threshold, foreground, clouds, cut, lanterns };
