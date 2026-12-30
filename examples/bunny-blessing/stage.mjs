import { dream } from './dream.mjs';
import { hare, motion, leaps } from './hare.mjs';
import { foil } from './foil.mjs';
import { makeButterfly } from './butterfly.mjs';
import { samplePath } from './motion.mjs';
import cover from './cover.jpg';
import portrait from './portrait.jpg';
const { sin, cos, PI, abs, min, max, exp, sqrt } = Math;
const TAU = 2 * PI;
const clamp = (x) => max(0, min(1, x));
function smooth(a, b, t) {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
}
const path = (rows) => rows.map(([t, ...p]) => ({ t, p }));
const trace = path([
  [1.26, 167, 435, 200],
  [1.75, 286, 489, 330],
  [2.34, 548, 679, 800],
  [2.82, 730, 405, 362],
  [3.17, 512, 246, 253],
  [3.54, 298, 375, 196],
  [3.98, 576, 531, 150],
  [4.43, 780, 411, 134],
  [4.82, 784, 529, 116],
  [5.24, 733, 235, 139],
  [5.64, 851, 295, 110],
  [6.02, 777, 591, 94],
  [6.48, 754, 460, 127],
  [6.8, 740, 347, 165],
  [7.4, 852, 139, 146],
  [7.89, 868, 381, 123],
  [8.25, 851, 465, 136],
  [8.58, 808, 226, 124],
  [8.99, 838, 355, 134],
  [9.57, 835, 442, 152],
  [10.02, 746, 317, 157],
  [10.59, 756, 125, 171],
  [11.38, 377, 252, 262],
  [11.88, 193, 218, 335],
  [12.41, 172, 409, 243],
  [12.94, 260, 470, 204],
  [13.38, 195, 356, 223],
  [13.9, 159, 445, 196],
  [14.4, 248, 536, 161],
  [14.96, 250, 539, 153],
  [16.1, 254, 539, 159],
]);
const orientations = path([
  [1.35, 0.65, 1, 0],
  [1.78, 1, 0.6, 0],
  [2.26, 0.07, -0.07, 0],
  [2.72, -0.32, -0.37, 0],
  [3.22, -1.45, -0.76, 0],
  [3.61, 0.38, 0.56, 0],
  [4.24, 1.36, 0.69, 0],
  [4.68, 1.96, 0.3, 0],
  [5.25, 0.07, 0.4, 0],
  [5.95, 1.8, 0.58, 0],
  [6.34, -0.63, -0.6, 0],
  [7.39, 0.15, 0.3, 0],
  [8.15, 1.82, 0.67, 0],
  [8.68, 0.15, 0.27, 0],
  [9.7, 2.25, 0.75, 0],
  [10.51, 0.24, 0.28, 0],
  [11.25, -1.54, -0.9, 0],
  [11.85, -1.05, -0.2, 0],
  [12.35, -2.57, -0.47, 0],
  [12.95, 1.24, 0.7, 0],
  [13.36, 0.16, 0.16, 0],
  [13.86, 0.97, 0.9, 0],
  [14.47, 1.4, 0.93, 0],
  [16, 1.14, 1, 0],
]);
function flight(t) {
  const [x, y, z] = samplePath(trace, t);
  const wob = smooth(1.45, 2.3, t) * smooth(14.52, 13.74, t);
  return [x + wob * 15 * sin(9.5 * t), y + wob * (14 * sin(14 * t) + 9 * cos(19 * t)), z];
}
function plane(w = 960, h = 1280) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  return el.getContext('2d');
}
async function load(src) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}
function glowSprite() {
  const g = plane(192, 192),
    f = g.createRadialGradient(96, 96, 0, 96, 96, 96);
  for (const [t, h] of [
    [0, '#fffbd7'],
    [0.076, '#ffe89dde'],
    [0.25, '#ffa13773'],
    [0.53, '#ff6b1927'],
    [1, '#e8330900'],
  ])
    f.addColorStop(t, h);
  g.fillStyle = f;
  g.fillRect(0, 0, 192, 192);
  return g.canvas;
}
function seeded() {
  let seed = 9237;
  const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  return Array.from({ length: 720 }, () => [r(), r(), r(), r(), r(), r()]);
}
export async function stage(canvas, w = 720) {
  const [front, last] = await Promise.all([cover, portrait].map(load));
  const c = canvas.getContext('2d', { alpha: false }),
    bg = dream(),
    bunny = hare(w),
    butterfly = makeButterfly(),
    overlay = foil();
  const label = plane(),
    glow = glowSprite(),
    grains = seeded(),
    bloom = plane(192, 256);
  function size(width) {
    canvas.width = width;
    canvas.height = (width * 4) / 3;
    bunny.size(width);
  }
  size(w);
  function light(x, y, r, k, yr = r) {
    if (k <= 0 || r <= 0) return;
    c.globalAlpha = clamp(k);
    c.drawImage(glow, x - r, y - yr, 2 * r, 2 * yr);
  }
  function dot(x, y, r, k, sharp = false) {
    if (x < -12 || x > 972 || y < -12 || y > 1292 || k <= 0) return;
    c.globalAlpha = clamp(k);
    c.fillStyle = r > 1.55 ? '#ffeeb9' : '#ffb858';
    c.fillRect(x - r / 2, y - r / 2, r, r);
    if (r > 2 || sharp) light(x, y, 4 * r, k * 0.56);
    if (sharp) {
      c.globalAlpha = k * 0.86;
      c.fillRect(x - r * 3.5, y - 0.62, 7 * r, 1.24);
      c.fillRect(x - 0.62, y - r * 4, 1.24, 8 * r);
    }
  }
  function pollen(t) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 103; i++) {
      const [a, b, d, e, f, g] = grains[i];
      const x = 960 * a + 26 * sin(f * 7 + t * d * 1.7),
        y = ((1970 + 1536 * b - t * (30 + d * 41)) % 1536) - 128;
      const k = (0.52 + 0.48 * cos(t * 3.46 + b * 34)) * (0.3 + 0.7 * d) * smooth(0.04, 1.32, t);
      if (i % 4) dot(x, y, 1 + e ** 4 * 3, k * 0.8);
      else light(x, y, 12 + 57 * f, k * g * 0.24);
    }
    c.restore();
  }
  function glitter(t) {
    if (t < 1.33) return;
    c.save();
    c.globalCompositeOperation = 'lighter';
    const trail = smooth(1.32, 1.88, t) * smooth(15.55, 14.05, t);
    const samples = Array.from({ length: 67 }, (_, i) => flight(max(1.32, t - i / 60)));
    for (let i = 0; i < 420; i++) {
      const [a, b, d, e, f, g] = grains[i];
      const age = a ** 1.4,
        [px, py, span] = samples[Math.floor(age * 66)];
      const r = (17 + span * 0.22) * (0.47 + age * 1.4),
        u = e * TAU + age * 6 + t * 0.82;
      const x = px + cos(u) * r * b + (d - 0.5) * age * 149,
        y = py + sin(u) * r * b + age * age * (184 * f - 68);
      dot(x, y, 1 + 3.6 * g ** 4, trail * (1 - age) * (0.39 + 0.61 * cos(e * 11 + t * 4) ** 2), i % 59 === 0);
    }
    const [x, y, span] = flight(t);
    const [heading, tilt] = samplePath(orientations, t);
    const appear = smooth(1.36, 1.72, t);
    light(x, y, span * 1.36, appear * 0.39);
    light(x, y, span * 0.31, appear * 0.62);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = appear;
    const slowing = max(0, t - 14.3);
    const clock = 0.9 * (t - 1.43) + 0.45 * max(0, t - 2.7) - 0.32 * max(0, t - 10.5) - 0.86 * slowing;
    butterfly(c, clock, x, y, span, heading + 0.08 * sin(7 * t), tilt);
    c.restore();
  }
  function spray(t, x, y, n, speed, aspect, gravity) {
    if (t <= 0 || t >= 1.31) return;
    for (let i = 0; i < n; i++) {
      const [a, b, d, e, f, g] = grains[i];
      const u = t / (0.46 + 0.85 * b);
      if (u >= 1) continue;
      const r = speed * (1 - (1 - u) ** 2) * sqrt(d),
        ang = a * TAU + 0.35 * u;
      const px = x + r * cos(ang),
        py = y + r * sin(ang) * aspect + gravity * t * t;
      dot(px, py, 1 + 3.4 * e ** 3, (1 - u) ** 0.85 * (0.54 + f * 0.46), g > 0.962);
    }
  }
  function landings(t) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const [a, end] of leaps) {
      for (const time of [a, end]) {
        const u = t - time;
        if (u <= 0 || u > 1.31 || time > 11) continue;
        const s = motion(time),
          x = s.x + (time === a ? -95 : 95) * s.s - u * 275;
        const y = 932;
        const f = (1 - u / 1.31) ** 2;
        light(x, y, 280, f * 0.97, 52);
        c.strokeStyle = '#ffb752';
        for (let j = 0; j < 4; j++) {
          c.globalAlpha = f * 0.54 * (1 - j * 0.21);
          c.lineWidth = 2.6 - 0.52 * j;
          const r = 24 + (1 - (1 - u / 1.31) ** 2) * (378 - j * 49);
          c.beginPath();
          c.ellipse(x, y, r, r * 0.098, 0, 0, TAU);
          c.stroke();
        }
        spray(u, x, y - 18, time === a ? 123 : 225, 240, 0.6, 221);
      }
    }
    c.restore();
  }
  function fireworks(t) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const [at, x, y, radius] of [
      [9.3, 148, 355, 155],
      [10.28, 244, 202, 211],
      [11.08, 783, 350, 194],
    ]) {
      const age = t - at;
      if (age <= 0 || age > 1.65) continue;
      light(x, y, radius * 1.9, exp(-age * 7.6));
      for (let i = 0; i < 169; i++) {
        const [a, b, d, e, f, g] = grains[i],
          u = age / (1.14 + 0.51 * d);
        if (u > 1) continue;
        const angle = a * TAU;
        const speed = radius * (0.27 + 0.73 * sqrt(1 - b * b));
        const dx = cos(angle) * speed,
          dy = sin(angle) * speed;
        const intensity =
          smooth(12.13, 11.22, t) * (1 - u) ** 1.3 * (0.4 + 0.6 * sin(g * 17 + age * 7.8) ** 2);
        const reach = 1 - (1 - u) ** 3.4,
          lag = max(0, u - 0.061),
          tail = 1 - (1 - lag) ** 3.4;
        const sx = x + dx * reach - 21 * u,
          sy = y + dy * reach + 97 * u * u;
        c.globalAlpha = intensity * 0.73;
        c.strokeStyle = i % 3 ? '#ff8c41' : '#ffe1a2';
        c.lineWidth = 0.73 + 0.82 * e;
        c.beginPath();
        c.moveTo(x + dx * tail - 21 * lag, y + dy * tail + 97 * lag * lag);
        c.lineTo(sx, sy);
        c.stroke();
        dot(sx, sy, 1 + 2.5 * f, intensity);
      }
    }
    c.restore();
  }
  function dreamRabbit(t) {
    const state = motion(t),
      visible = smooth(2.95, 3.88, t) * smooth(11.94, 11.06, t);
    const raster = bunny.render(t);
    c.save();
    c.globalCompositeOperation = 'lighter';
    light(state.x, 929, 354, visible * 0.73 * exp(-state.air * 0.013), 62);
    // The trailing threads stream off the tail. Old samples recede with the camera.
    const run = smooth(4.9, 5.44, t) * smooth(11.64, 10.36, t);
    const tail = Array.from({ length: 42 }, (_, j) => {
      const dt = j / 48,
        q = motion(t - dt);
      return [q.x - (195 + 39 * q.stretch) * q.s - 455 * dt, q.y - (150 - 108 * q.pitch) * q.s + dt * 64];
    });
    if (run > 0) {
      for (let i = 0; i < grains.length; i++) {
        const [a, b, d, e, f, g] = grains[i],
          j = Math.floor(41 * a);
        const [x, y] = tail[j];
        const r = (13 + sqrt(a) * 91) * sqrt(b),
          k = e * 6.28 + t * 3 + 4 * a;
        dot(
          x + cos(k) * r + a * 75 * d,
          y + sin(k) * r + f * a * 83,
          1 + 3.35 * g ** 3,
          run * (1 - a) * (0.5 + f)
        );
      }
      c.strokeStyle = '#ffbf63';
      for (let i = 0; i < 8; i++) {
        c.beginPath();
        for (let j = 0; j < 40; j++) {
          const [x, y] = tail[j];
          c.lineTo(x, y + sin(j * 0.18 + i * 0.52 + t * 3.7) * (3 + 1.6 * j));
        }
        c.globalAlpha = run * 0.23;
        c.lineWidth = 0.8;
        c.stroke();
      }
    }
    bloom.clearRect(0, 0, 192, 256);
    bloom.drawImage(raster, 0, 0, 192, 256);
    c.save();
    c.beginPath();
    c.rect(0, 936, 960, 344);
    c.clip();
    // Reflections refract differently on every ripple of the lake.
    for (let j = 0; j < 338; j += 6) {
      c.globalAlpha = visible * 0.39 * (1 - j / 338) ** 1.9 * (0.47 + 0.52 * cos(j * j + t * 7) ** 2);
      const yy = 186 - (1.35 * j) / 6;
      c.drawImage(
        bloom.canvas,
        0,
        yy,
        192,
        1.85,
        10 * sin(j * 0.6 + t * 4) + j * 0.07 * cos(t * 2 + j),
        936 + j,
        960,
        6.05
      );
    }
    c.restore();
    landings(t);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = visible;
    c.drawImage(raster, 0, 0, 960, 1280);
    c.globalCompositeOperation = 'lighter';
    c.filter = 'blur(' + Math.round(canvas.width * 0.018) + 'px)';
    c.globalAlpha = visible * 0.28;
    c.drawImage(bloom.canvas, 0, 0, 960, 1280);
    c.restore();
  }
  function draw(t, clean = false) {
    c.setTransform(canvas.width / 960, 0, 0, canvas.height / 1280, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    const open = smooth(1.37, 1.97, t);
    const cut = smooth(11.05, 12.13, t);
    if (open > 0 && cut < 1) {
      c.save();
      bg(c, t);
      c.restore();
    }
    if (open < 1) {
      const zoom = 1 + 0.1 * smooth(0.08, 1.35, t) + 1.03 * smooth(1.29, 2.19, t);
      c.globalAlpha = 1 - open;
      c.drawImage(front, 0, -315 * (zoom - 1), 960 * zoom, 1280 * zoom);
      c.globalAlpha = 1;
    }
    if (cut > 0) {
      const zoom = 1 + 0.135 * (1 - smooth(11.1, 15.67, t));
      c.globalAlpha = cut;
      c.drawImage(last, -253 * (zoom - 1), -547 * (zoom - 1), 960 * zoom, 1280 * zoom);
      c.globalAlpha = 1;
    }
    if (t > 9.3 && t < 12.13) fireworks(t);
    if (t >= 2.96 && t <= 11.94) dreamRabbit(t);
    pollen(t);
    c.save();
    c.globalCompositeOperation = 'lighter';
    const start = exp(-(((t - 1.59) / 0.238) ** 2));
    light(172, 428, 540, start * 1.8);
    light(172, 428, 965, start);
    light(172, 428, 810, start * 0.9, 37);
    spray(t - 1.42, 186, 445, 465, 823, 0.95, 66);
    const end = exp(-(((t - 11.56) / 0.34) ** 2));
    light(465, 400, 1120, end * 0.94);
    light(465, 400, 380, end * 1.15);
    spray(t - 11.18, 487, 401, 645, 1140, 0.89, 75);
    const stamp = exp(-(((t - 14.41) / 0.13) ** 2));
    light(251, 541, 141, stamp * 0.94);
    spray(t - 14.41, 251, 541, 87, 166, 0.84, 54);
    c.restore();
    glitter(t);
    if (!clean && (t < 1.32 || t >= 12.22)) {
      overlay(label, t);
      c.drawImage(label.canvas, 0, 0);
    }
  }
  return { size, draw };
}
