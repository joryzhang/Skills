// The brass clasp becomes a celestial dial centred on the actual tower arch.
const { createCanvas } = require('@napi-rs/canvas');
const { TAU, ramp, smooth, random, linear, radial, paint, dot, light, glint } = require('../ink.cjs');
const { PI, sin, cos, min, max, abs, exp, log1p } = Math;
const W = 960,
  H = 1280,
  AX = 465,
  AY = 937;
const gold = '#ffcd65',
  cream = '#fff2bc',
  amber = '#ed9133';

function circle(c, r, width, color, a = 0, b = TAU) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.arc(0, 0, r, a, b);
  c.stroke();
}

// Pre-engrave three independent transparent brass plates. Positive X is radial.
function plate(index) {
  const radius = [400, 303, 209][index];
  const canvas = createCanvas(radius * 3, radius * 3);
  const c = canvas.getContext('2d');
  c.scale(1.5, 1.5);
  c.translate(radius, radius);
  c.lineJoin = 'round';
  const metal = linear(c, -radius, -radius, radius, radius, amber, cream, '#de7420', gold, cream, amber);
  function repeat(n, fn) {
    c.save();
    for (let i = 0; i < n; i++) {
      fn(i);
      c.rotate(TAU / n);
    }
    c.restore();
  }
  for (const [r, w] of [
    [
      [335, 34],
      [357, 2],
      [369, 1],
    ],
    [
      [251, 27],
      [230, 2],
    ],
    [
      [192, 12],
      [106, 4],
    ],
  ][index]) {
    circle(c, r, w + 4, '#5e2908');
    circle(c, r, w + 2, metal);
    if (w > 4) circle(c, r, w - 4, '#172d30');
  }
  if (index === 0) {
    repeat(144, (i) => {
      const major = i % 6 === 0;
      c.fillStyle = major ? cream : gold;
      c.fillRect(322, -1, major ? 24 : 10, major ? 3 : 1.5);
      if (major) {
        paint(c, 'M353 0L366 -8L395 0L366 8Z', '#b24811', gold, 1.6);
        paint(c, 'M353 0L366 -8L395 0L365 1Z', cream);
      } else dot(c, 343, 0, 1.6, amber);
    });
    repeat(12, () => {
      // Ruyi-shaped openwork suspended from the outer rim.
      paint(c, 'M317 -80Q315 -30 279 0Q315 30 317 80', null, gold, 1.8);
      for (const sign of [-1, 1]) {
        c.save();
        c.scale(1, sign);
        paint(c, 'M317 60Q313 31 300 17C285 5 303 -5 309 6C316 18 297 17 303 10', null, gold, 2.2);
        c.restore();
      }
    });
  } else if (index === 1) {
    repeat(24, (i) => {
      paint(c, 'M237 -25L252 -13L252 13L237 25M265 -25L252 -13M265 25L252 13', null, gold, 1.6);
      if (i % 3) {
        dot(c, 252, 0, 4, gold);
        return;
      }
      dot(c, 252, 0, 30, '#672411');
      dot(c, 252, 0, 28, linear(c, 230, -16, 267, 24, cream, amber, cream));
      dot(c, 252, 0, 23, '#172326');
      paint(c, 'M227 0L246 -6L252 -25L258 -6L277 0L258 6L252 25L246 6Z', gold);
      dot(c, 252, 0, 12, radial(c, 249, -5, 17, '#edffff', '#2cedc3', '#035252', '#021619'));
    });
  } else {
    repeat(16, () => {
      paint(
        c,
        'M110 0Q147 -55 181 0Q147 55 110 0Z',
        linear(c, 110, 0, 184, 0, '#a94d0dbf', '#ffb53154', '#e5700be0'),
        gold,
        2.2
      );
      paint(c, 'M112 0Q159 -24 181 0Q159 24 112 0Z', null, cream, 1.2);
      paint(c, 'M118 0L157 -4L170 0L157 4Z', cream);
      dot(c, 192, 0, 3.6, gold);
    });
  }
  return canvas;
}
const plates = [0, 1, 2].map(plate);
const rng = random(714);
const motes = Array.from({ length: 570 }, () => [rng() * TAU, rng(), rng(), rng()]);

function clasp(c, t, packet) {
  const turn = smooth(0.135, 0.685, t);
  const lift = sin(turn * PI);
  const angle = 3 * PI * turn;
  const width = abs(cos(angle)),
    depth = abs(sin(angle)) * 15;
  const size = (1 - 0.1 * sin(PI * ramp(0, 0.15, t)) + 0.41 * lift) * (1 - smooth(0.456, 0.783, t));
  if (size <= 0) return;
  c.save();
  c.translate(480 - 15 * turn, 1102 - 165 * turn - 175 * lift);
  c.rotate(-0.24 * lift);
  c.scale(size, size);
  light(c, 0, 0, 242, 0.68 * lift);
  c.save();
  c.scale(max(0.01, width) + depth / 112, 1);
  dot(c, 0, 0, 112, linear(c, 0, -112, 0, 112, gold, '#a45219', cream, '#af510c', gold));
  c.restore();
  c.save();
  c.translate(-depth * cos(angle), 0);
  c.scale(max(0.005, width), 1);
  c.beginPath();
  c.arc(0, 0, 112, 0, TAU);
  c.clip();
  if (cos(angle) >= 0) c.drawImage(packet, 366.5, 988, 224, 224, -112, -112, 224, 224);
  else {
    dot(c, 0, 0, 112, linear(c, 0, -112, 0, 112, '#fff5b9', amber, gold, cream));
    circle(c, 101, 2, '#b8601a');
    for (let i = 0; i < 60; i++) {
      c.rotate(TAU / 60);
      c.fillStyle = i % 5 ? '#a54a1c' : cream;
      c.fillRect(84, -1, 11, 2);
    }
    c.beginPath();
    c.arc(0, 0, 78, 0, TAU);
    c.clip();
    c.drawImage(packet, 350, 52, 78, 78, -78, -78, 156, 156);
  }
  const stripe = -210 + 410 * ((turn * 3) % 1);
  c.fillStyle = linear(c, stripe - 55, 0, stripe + 55, 20, '#fff8c500', '#fff8c5ac', '#fff8c500');
  c.fillRect(-112, -112, 224, 224);
  c.restore();
  glint(c, 94 * width, -58, 33 * sin(PI * ramp(0, 0.6, t)));
  c.restore();
}

function release(c, t, packet) {
  const opening = ramp(0.15, 0.67, t);
  c.save();
  c.globalAlpha = 1 - smooth(0.035, 0.4, t);
  c.drawImage(packet, 0, 0, 957, 239, 0, 0, W, (239 * H) / 1278);
  c.restore();
  if (opening < 1) {
    c.save();
    c.translate(0, 420 * opening ** 2);
    const arc = 'M-4 990 Q480 ' + (1214 + 185 * sin(PI * opening)) + ' 964 990';
    paint(c, arc + 'V1300H-4Z', linear(c, 0, 900, 0, 1280, '#f04837', '#c92225'), '#ff9e5e', 3.5);
    c.globalAlpha = sin(PI * opening);
    paint(c, arc, null, cream, 4.5);
    c.translate(0, 11);
    paint(c, arc, null, gold, 1.6);
    c.restore();
  }
  const click = smooth(0.08, 0.67, t);
  c.save();
  c.translate(480, 1102);
  c.globalAlpha = sin(PI * click) * 0.85;
  for (const r of [0, 34, 40]) circle(c, 110 + click * 470 + r, r ? 1 : 3, cream);
  c.restore();
  for (const [a, u, v, s] of motes) {
    const age = t - 0.112 - u * 0.19;
    if (age < 0 || age > 0.83) continue;
    const d = 106 + age * (110 + v * 1110);
    const x = 480 + d * cos(a),
      y = 1102 + d * sin(a) - 471 * age + 284 * age * age;
    const opacity = smooth(0, 0.065, age) * (1 - smooth(0.22, 0.83, age));
    if (s > 0.87) glint(c, x, y, 2 + 11 * v, opacity);
    else {
      c.save();
      c.translate(x, y);
      c.rotate(a + age * 7);
      c.globalAlpha = opacity;
      c.fillStyle = s > 0.4 ? cream : amber;
      c.fillRect(0, 0, 2.5 * cos(9 * age + a), 2 + 5 * s);
      c.restore();
    }
  }
  clasp(c, t, packet);
}

// Independently tilted rings open into alignment, with the nearest rim
// crossing the camera first. The central aperture stays locked to the arch.
function clockwork(c, t, zoom) {
  const energy = smooth(0.74, 1.05, t) * (1 - smooth(1.61, 1.78, t));
  if (energy) {
    // Fine flecks peel outward from the turning astrolabe.
    c.save();
    c.globalCompositeOperation = 'lighter';
    const size = zoom * 225 * smooth(0.57, 1.26, t);
    for (const [a, u, v, s] of motes) {
      const angle = a + (t - 0.78) * (0.34 + u * 0.72);
      const d = size * (0.72 + v ** 2 * 1.32);
      const x = d * cos(angle),
        y = d * sin(angle);
      if (abs(x) > 498 || abs(y) > 940) continue;
      const pulse = 0.5 + 0.5 * sin(a + t * (5 + 4 * s));
      c.globalAlpha = energy * (0.15 + pulse * 0.85);
      if (s > 0.93) glint(c, x, y, 1.5 + 9 * pulse ** 2);
      else dot(c, x, y, 0.55 + 1.35 * s, s > 0.65 ? cream : amber);
    }
    c.restore();
  }
  for (let i = 2; i >= 0; i--) {
    const u = smooth(0.67 + i * 0.055, 1.13 + i * 0.065, t);
    const power = smooth(0, 0.3, u) * (1 - smooth(1.65, 1.84, t));
    if (!power) continue;
    const side = i === 1 ? -1 : 1;
    const scale = (0.096 + 0.904 * u) * (zoom / 1.72) ** (1.24 - i * 0.12);
    const plate = plates[i],
      r = plate.width / 3;
    if (r * scale > 1800) continue;
    c.save();
    c.rotate(0.35 * side * (1 - u));
    c.scale(scale, scale * (0.6 + 0.4 * u));
    c.rotate(side * (0.83 * (1 - u) + t * (0.34 + i * 0.16)));
    c.globalAlpha = power;
    c.drawImage(plate, -r, -r, 2 * r, 2 * r);
    for (let k = 0; k < 8; k++) {
      c.rotate(TAU / 8);
      const x = [365, 252, 181][i];
      const pulse = 0.5 + 0.5 * cos(8 * t + 5 * k + i);
      light(c, x, 0, 48, 0.26 + 0.35 * pulse, i === 1 ? '#65f2d4' : '#ffb02c');
      glint(c, x, 0, 7 + 17 * pulse ** 4, pulse);
    }
    c.restore();
  }
}

// Stars travel along helices in perspective. The streak behind each point is
// its projected position a shutter interval earlier.
function tunnel(c, t, z) {
  const d = smooth(0.72, 1.19, t);
  if (!d) return;
  const portal = 54 * z;
  const dive = ramp(1.48, 2.1, t);
  const travel = 0.22 * t + 1.4 * dive ** 2;
  c.save();
  c.globalAlpha = d;
  c.beginPath();
  const lift = portal * 0.51 * (1 - smooth(0.91, 1.2, t));
  c.arc(0, 0, portal, PI, TAU);
  c.arc(0, lift, portal, 0, PI);
  c.closePath();
  c.fillStyle = radial(c, 0, 0, portal * 1.12, '#ffc15c', '#64341c', '#0f2830', '#051722', '#2a221b');
  c.fill();
  c.strokeStyle = cream;
  c.lineWidth = 2.3 + 1.8 * z;
  c.stroke();
  c.clip();
  c.globalCompositeOperation = 'lighter';
  // Curved, graduated silk filaments at staggered depths.
  for (let i = 0; i < 85; i++) {
    const [angle, u, v, s] = motes[i];
    const d = 1 - ((u + travel * 0.76) % 1);
    const r = (17 + v * 88) / d;
    const tail = 0.31 + 0.4 * s;
    if (r * tail > portal * 1.7) continue;
    c.save();
    c.rotate(angle - 0.42 * t + 0.48 * log1p(r / 125));
    c.globalAlpha = d > 0.88 ? 0 : 0.73 * smooth(0.88, 0.21, d) * smooth(0.28, 0.61, dive);
    const length = r * tail;
    const color = i % 9 === 0 ? '#2dfada' : i % 2 ? '#f48d24' : '#ffcb61';
    c.strokeStyle = linear(c, length, 0, r, 0, color + '00', color + '33', color + '85', color);
    c.lineWidth = 0.55 + r * 0.017 * v ** 3;
    c.beginPath();
    c.moveTo(length, (tail - 1) * length * 0.4);
    c.quadraticCurveTo((r + length) / 2, (length - r) * 0.21, r, 0);
    c.stroke();
    light(c, r, 0, r * 0.16, 0.46, color);
    dot(c, r, 0, 0.52 + r * 0.004, cream);
    c.restore();
  }
  for (const [a, u, v, s] of motes) {
    const depth = 1 - ((travel + v) % 1);
    const radius = (1 / depth - 0.75) * (14 + 57 * u + 115 * u * dive);
    if (radius > 1750 || radius > portal * 2.4) continue;
    const angle = a + t / 2 + radius / 2050;
    const x = radius * cos(angle),
      y = radius * sin(angle);
    const trail = 1 / (1 + (0.002 + dive * 0.079) / depth);
    c.globalAlpha = d * (0.33 + 0.65 * s) * smooth(0, 0.28, 1 - depth);
    c.strokeStyle = s < 0.13 ? '#53c9ce' : s < 0.56 ? '#ffbc46' : '#fff2b4';
    c.lineWidth = 0.55 + s ** 4 * radius * 0.011;
    c.beginPath();
    const turn = ((1 - trail) * radius) / 2050;
    c.moveTo((x + y * turn) * trail, (y - x * turn) * trail);
    c.quadraticCurveTo((x * (1 + trail) + y * turn) / 2, (y * (1 + trail) - x * turn) / 2, x, y);
    c.stroke();
    if (s > 0.64) light(c, x, y, 1 + radius * 0.059, 0.64);
  }
  c.restore();
  light(c, 0, 0, portal * 0.61, d * 0.82, '#ffb22e');
  light(c, 0, 0, portal * 0.27, d, '#fff8c4');
}

module.exports = function gate(c, t, img) {
  if (t <= 0) return c.drawImage(img.packet, 0, 0, W, H);
  const z = 1 + 0.95 * ramp(0.15, 1.5, t) ** 1.45 + 14 * smooth(1.48, 1.89, t) ** 2;
  const x = AX + 15 * smooth(0.23, 0.83, t);
  const y = AY - min((z - 1) * 305, 297 * smooth(0.23, 1.6, t));
  c.save();
  c.translate(x, y);
  c.save();
  c.scale(z, z);
  c.translate(-AX, -AY);
  c.drawImage(img.cover, 0, 0, W, H);
  if (t < 1.17) release(c, t, img.packet);
  if (t < 0.09) {
    c.globalAlpha = 1 - smooth(0, 0.09, t);
    c.drawImage(img.packet, 0, 0, W, H);
  }
  c.restore();
  const eclipse = smooth(0.63, 1.05, t);
  if (eclipse > 0) {
    c.save();
    c.globalAlpha = eclipse;
    c.fillStyle = radial(c, 0, 0, 450 * z, '#031b24ab', '#02172896', '#021e2700');
    c.fillRect(-x, -y, W, H);
    c.restore();
  }
  tunnel(c, t, z);
  clockwork(c, t, z);
  const hit = exp(-128 * (t - 0.76) ** 2);
  light(c, 0, 0, 304, hit);
  light(c, 0, 0, 730, hit, '#ffcd4a', 0.035);
  glint(c, 0, 0, 77 * hit);
  c.restore();

  c.save();
  const glow = smooth(1.87, 2.082, t);
  light(c, x, y, 1580 * glow, glow, '#ffb83d');
  c.globalAlpha = glow * glow;
  c.fillStyle = '#fff0bf';
  c.fillRect(0, 0, W, H);
  c.restore();
};
