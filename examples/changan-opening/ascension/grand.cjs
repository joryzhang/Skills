// A firework score in absolute seconds. Only the score is randomized, never the frame.
const { sin, cos, exp, abs, min, max, sqrt, floor, PI } = Math;
const tau = PI * 2;
let seed = 20260217;
function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const jitter = (r) => (2 * rand() - 1) * r;
function smooth(a, b, x) {
  const v = min(1, max(0, (x - a) / (b - a)));
  return v * v * (3 - 2 * v);
}

const gold = [1, 0.56, 0.1],
  amber = [1, 0.25, 0.025],
  ivory = [1, 0.84, 0.46];
const pink = [1, 0.045, 0.24],
  ruby = [1, 0.033, 0.014],
  peach = [1, 0.38, 0.24];
const jade = [0.025, 1, 0.59],
  blue = [0.028, 0.52, 1],
  violet = [0.55, 0.15, 1];

// Accumulate coloured energy in one floating point buffer. The final exposure pass
// rolls bright highlights off smoothly, including the thousands of intersecting tails.
const W = 960,
  H = 990;
const light = new Float32Array(W * H * 3);
const spot = new Float32Array(512);
for (let k = 0; k < spot.length; k++) {
  const r2 = k / 512;
  spot[k] = (1 - r2) * (0.65 * exp(-91 * r2) + 0.24 * exp(-17 * r2) + 0.11 * exp(-3 * r2));
}
function glow(x, y, r, c, energy) {
  if (energy < 0.018 || x + r < 0 || x - r >= W) return;
  const k = 512 / (r * r);
  const x0 = max(0, floor(x - r)),
    x1 = min(W, x + r);
  const red = c[0] * energy,
    green = c[1] * energy,
    blue = c[2] * energy;
  for (let j = max(0, floor(y - r)); j < min(H, y + r); j++) {
    const d = (j + 0.5 - y) ** 2;
    let p = (j * W + x0) * 3;
    for (let i = x0; i < x1; i++, p += 3) {
      const n = (((i + 0.5 - x) ** 2 + d) * k) | 0;
      if (n >= 512) continue;
      const v = spot[n];
      light[p] += red * v;
      light[p + 1] += green * v;
      light[p + 2] += blue * v;
    }
  }
}
function dot(x, y, c, power) {
  if (x < 0 || x >= W - 1 || y < 0 || y >= H - 1) return;
  const i = x | 0,
    j = y | 0,
    fx = x - i,
    fy = y - j;
  const p = (j * W + i) * 3;
  for (let k = p; k <= p + W * 3; k += W * 3) {
    const q = power * (k === p ? 1 - fy : fy);
    light[k] += c[0] * q * (1 - fx);
    light[k + 1] += c[1] * q * (1 - fx);
    light[k + 2] += c[2] * q * (1 - fx);
    light[k + 3] += c[0] * q * fx;
    light[k + 4] += c[1] * q * fx;
    light[k + 5] += c[2] * q * fx;
  }
}
function streak(x, y, dx, dy, color, power) {
  const n = 1 + (max(abs(dx), abs(dy)) | 0);
  for (let i = 0; i < n; i++) {
    const v = i / n;
    dot(x + dx * v, y + dy * v, color, power * (1 - 0.5 * v));
  }
}
function glint(x, y, r, c, e) {
  glow(x, y, r * 1.6, c, e * 0.5);
  for (const sign of [-1, 1]) {
    streak(x, y, sign * r, 0, c, e);
    streak(x, y, 0, sign * 0.65 * r, c, e);
  }
}

const shells = [],
  stars = [];
function shell(at, x, y, r, color, from, rise = 0.54) {
  const s = { at, x, y, r, color, from, rise };
  shells.push(s);
  return s;
}
// Integrate linear drag and gravity analytically. Curl adds the irregular drift of
// burning stars, without changing their initial direction or their final grouping.
function point(s, u) {
  const d = 1 - exp(-s.drag * u),
    fall = u - d / s.drag;
  const bend = d * s.curl * sin(s.phase + 7 * u);
  return [s.x + d * s.vx + fall * s.wind + bend, s.y + d * s.vy + fall * s.g + 0.45 * bend];
}
function star(b, vx, vy, color, life, tail, size, drag, gravity, delay = 0) {
  const s = {
    at: b.at + delay,
    x: b.x,
    y: b.y,
    vx,
    vy,
    color,
    life,
    size,
    tail,
    drag,
    g: gravity,
    wind: 9 + jitter(15),
    curl: rand() * 3,
    phase: rand() * tau,
    flicker: 12 + rand() * 17,
    sparks: [],
  };
  for (let u = 0.065; u < tail * 1.5; u += 0.035 + 0.06 * rand()) {
    const [x, y] = point(s, u);
    s.sparks.push([u, x, y, jitter(21), 22 * rand(), 0.18 + 0.49 * rand()]);
  }
  stars.push(s);
  return s;
}
function crackle(parent, dt, radius, color) {
  const [x, y] = point(parent, dt);
  const b = { x, y, at: parent.at + dt };
  for (let i = 0; i < 18; i++) {
    const a = rand() * tau,
      r = radius * (0.4 + 0.6 * rand());
    star(
      b,
      r * cos(a),
      r * sin(a),
      i % 4 ? color : ivory,
      0.38 + rand() * 0.36,
      0.13,
      0.7 + rand() * 0.45,
      4.8,
      55
    );
  }
}
function ring(b, count, shape, dye, life = 1.3, tail = 0.15, size = 1.2) {
  for (let i = 0; i < count; i++) {
    const a = ((i + jitter(0.21)) * tau) / count;
    const [x, y] = shape(a);
    star(
      b,
      x + jitter(2.2),
      y + jitter(2.2),
      dye(i),
      life + jitter(0.15),
      tail,
      size + jitter(0.23),
      3.5 + jitter(0.12),
      48 + jitter(6),
      rand() * 0.023
    );
  }
}
function peony(b, count, r, colors, long = false) {
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996 + jitter(0.075);
    const radius = r * (1 + jitter(0.095)) * sqrt(1 - (0.94 * rand()) ** 2);
    const s = star(
      b,
      radius * cos(a),
      radius * sin(a),
      colors[i % colors.length],
      (long ? 1.42 : 0.87) + rand() * 0.66,
      (long ? 0.53 : 0.18) + 0.24 * rand(),
      0.74 + rand() * 0.78,
      2.42 + rand() * 0.81,
      65 + jitter(25),
      rand() * 0.05
    );
    if (long && i % 16 === 0) crackle(s, 0.48 + rand() * 0.28, r * 0.17, gold);
  }
}
function willow(b, branches, dye) {
  for (let i = 0; i < branches; i++) {
    const a = PI * (1 + (i + rand()) / branches);
    const r = b.r * (0.79 + rand() * 0.26);
    for (let j = 0; j < 5; j++) {
      const angle = a + jitter(0.055);
      const reach = r * (0.84 + 0.2 * rand());
      const s = star(
        b,
        reach * cos(angle),
        reach * sin(angle) * 1.3 - 35,
        j === 0 ? dye : j === 1 ? amber : gold,
        1.55 + rand() * 0.7,
        0.72 + rand() * 0.34,
        j === 0 ? 1.72 : 0.86,
        2.18 + jitter(0.26),
        176 + jitter(37)
      );
      if (j === 0 && i % 4 === 1) crackle(s, 0.67 + rand() * 0.28, 33, dye);
    }
  }
}

// Rose heart surrounded by a sparse gilded halo.
const heart = shell(12.35, 232, 216, 203, pink, 87);
ring(
  heart,
  126,
  (a) => [178 * sin(a) ** 3, -11 * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) - 11],
  (i) => (i % 4 ? pink : peach),
  1.45,
  0.19,
  1.55
);
ring(
  heart,
  69,
  (a) => [203 * cos(a), 203 * sin(a)],
  () => gold,
  1.18,
  0.11,
  1
);
peony(heart, 50, 67, [amber, ruby, ivory]);

// An oblique, double gold orbit around a turquoise core.
const planet = shell(12.9, 707, 220, 250, jade, 863);
peony(planet, 138, 146, [jade, jade, blue, ivory]);
for (const r of [220, 251]) {
  ring(
    planet,
    115,
    (a) => [r * (0.93 * cos(a) + 0.112 * sin(a)), r * (0.28 * sin(a) - 0.36 * cos(a))],
    (i) => (i % 6 ? gold : peach),
    1.39,
    0.135,
    1.17
  );
}

// A chrysanthemum with a scalloped peony centre and a crown of split stars.
const sun = shell(13.46, 480, 304, 370, amber, 296, 0.65);
peony(sun, 257, 348, [gold, ivory, amber, gold], true);
peony({ ...sun, at: sun.at + 0.22 }, 68, 69, [gold, amber, ivory]);
for (const radius of [188, 129]) {
  ring(
    sun,
    154,
    (a) => {
      const r = radius * (0.82 + 0.18 * cos(8 * a));
      return [r * cos(a), r * sin(a)];
    },
    () => (radius > 150 ? pink : jade),
    1.28,
    0.15,
    1.42
  );
}
for (let i = 0; i < 22; i++) {
  const a = (tau * (i + jitter(0.19))) / 22;
  const stem = star(sun, 386 * cos(a), 366 * sin(a), gold, 1.54, 0.78, 1.93, 2.18, 69);
  crackle(stem, 0.61 + jitter(0.11), 54, i % 2 ? peach : ivory);
}

// The finale moves out to the wings, leaving room for the inscription.
for (const side of [-1, 1]) {
  const left = side < 0;
  const x = (d) => (left ? d : W - d);
  const offset = left ? 0 : 0.057;
  const dye = left ? pink : jade;
  willow(shell(14.1 + offset, x(128), 433, 257, dye, x(244)), 26, dye);
  peony(
    shell(14.85 + offset, x(63), 203, 173, dye, x(144)),
    114,
    186,
    left ? [ruby, pink, peach] : [violet, blue, jade]
  );
  const fan = shell(15.38 + offset, x(90), 456, 170, gold, x(40), 0.42);
  peony(fan, 87, 162, [gold, amber, ivory], true);
  ring(
    fan,
    89,
    (a) => [93 * cos(a), 93 * sin(a)],
    () => (left ? jade : pink)
  );
  willow(shell(16.35 + offset, x(35), 262, 238, gold, x(172)), 22, ivory);
  peony(shell(16.78 + offset, x(70), 467, 194, dye, x(60), 0.41), 131, 190, [peach, dye, gold, dye], true);

  // A descending golden fringe from each upper corner. The stars have already
  // reached their apex and burn out independently as they cross the red wisps.
  for (let i = 0; i < 51; i++) {
    const branch = { at: 16.82 + rand() * 0.46, x: x(70 + jitter(55)), y: 68 + jitter(23) };
    star(
      branch,
      jitter(86),
      -67 + jitter(50),
      i % 5 ? gold : ivory,
      1.46,
      0.37 + rand() * 0.45,
      0.71 + 0.66 * rand(),
      2.4,
      280 + jitter(81)
    );
  }
}

function firework(s, t) {
  const u = t - s.at;
  if (u <= 0 || u > s.life) return;
  const [x, y] = point(s, u);
  if (x < -30 || x > W + 30 || y < -40 || y > 677) return;
  const burn = smooth(0, 0.096, u) * (1 - smooth(0.56, 1, u / s.life)) * (1 - smooth(565, 670, y));
  if (burn < 0.015) return;
  const pulse = (0.5 + 0.5 * cos(s.phase + u * s.flicker)) ** 6;
  const size = s.size,
    c = s.color;
  const heat = burn * (0.83 + 1.18 * pulse);
  glow(x, y, size * (10 + 3 * pulse), c, 1.5 * heat);
  if (pulse > 0.87 && size > 1.34) glint(x, y, size * 8.4, c, heat * 0.36);
  const span = min(u * 0.91, s.tail);
  const segments = s.tail > 0.46 ? 7 : 3;
  let px = x,
    py = y;
  for (let i = 1; i <= segments; i++) {
    const [qx, qy] = point(s, u - (span * i) / segments);
    const fade = 1 - (i - 1) / segments;
    streak(px, py, qx - px, qy - py, c, 1.29 * size * burn * fade ** 2);
    px = qx;
    py = qy;
  }
  for (const [born, a, b, dx, dy, life] of s.sparks) {
    const d = u - born;
    if (d <= 0 || d > life) continue;
    const p = burn * (1 - d / life);
    const sx = a + dx * d,
      sy = b + (dy + 46 * d) * d;
    if (life > 0.47) glow(sx, sy, 4.1, c, p);
    else dot(sx, sy, c, p * 1.85);
  }
}

function launch(s, t) {
  const u = t - s.at;
  if (u < -s.rise || u > 0.57) return;
  for (let i = 0; i < 103; i++) {
    const a = 1 + u / s.rise - i * 0.0056;
    if (a < 0 || a > 1) continue;
    const x = s.from + (s.x - s.from) * a + 13 * sin(PI * a);
    const y = s.y + (787 - s.y) * (1 - a) ** 1.45;
    const drift = sin(a * 157) + cos(a * 281) + cos(a * 51);
    const fade = (1 - i / 103) ** 2;
    glow(x, y, 9.5, gold, 0.83 * fade);
    glow(x + drift * i * 0.11, y, 5.5, ivory, fade);
    if (!i) {
      glow(x, y, 68, amber, 0.66);
      glow(x, y, 29, ivory, 3.8);
    }
  }
  if (u < 0) return;
  const flash = exp(-u * 10);
  glow(s.x, s.y, s.r * 0.85, s.color, 0.65 * exp(-u * 4.2));
  glow(s.x, s.y, s.r * 0.43, gold, 5.4 * flash);
  glint(s.x, s.y, 96, ivory, 2.9 * flash);
}

// Three banks of gerbs follow the distant battlements, eaves and foreground roofs.
const jets = [];
for (const x of [36, 94, 151, 201, 258, 316, 645, 701, 757, 814, 871, 926]) {
  jets.push([x, 766 + jitter(5), 655, 0.52]);
}
for (const [x, y] of [
  [62, 873],
  [170, 870],
  [245, 823],
  [333, 833],
  [621, 831],
  [713, 862],
  [814, 890],
  [902, 846],
])
  jets.push([x, y, 701, 0.88]);
for (const [x, y] of [
  [39, 912],
  [158, 935],
  [251, 933],
  [711, 946],
  [769, 936],
  [905, 872],
])
  jets.push([x, y, 525, 1.13]);

const drops = [],
  fans = [];
for (const [x, y, speed, depth] of jets) {
  const d = abs(x - 480) / 480;
  const cues = [
    12.05 + (1 - d) * 0.6,
    13.3 + d * 0.67,
    14.62 + (1 - d) * 0.42,
    15.75 + d * 0.6,
    16.78 + (1 - d) * 0.4,
  ];
  const bursts = depth < 0.7 ? [0, 1, 2, 3, 4] : depth < 1 ? [1, 2, 3, 4] : [2, 4];
  for (const cue of bursts) {
    const at = cues[cue] + 0.2 * (depth - 0.5);
    fans.push({ x, y, at, speed });
    for (let i = 0; i < 145; i++) {
      const u = rand();
      const fan = ((i % 5) - 2) * 0.215;
      const angle = fan + jitter(0.085) + (u - 0.45) * 0.48 * Math.sign(x - 480);
      const v = speed * (0.52 + rand() * 0.57) * (cue === 4 ? 1.13 : 1);
      drops.push({
        at: at + 0.34 * u,
        x,
        y,
        vx: v * sin(angle),
        vy: v * cos(angle),
        life: 0.25 + 0.48 * rand(),
        phase: rand() * tau,
        color: i % 3 ? gold : ivory,
      });
    }
  }
}
drops.sort((a, b) => a.at - b.at);
function fountains(t) {
  for (const { x, y, at, speed } of fans) {
    const u = t - at;
    if (u < 0 || u > 0.6) continue;
    const heat = smooth(0, 0.072, u) * (1 - smooth(0.22, 0.6, u));
    glow(x, y, 67, amber, 1.04 * heat);
    for (let j = -2; j <= 2; j++) {
      const a = j * 0.225 + (u - 0.45) * 0.48 * Math.sign(x - 480);
      const height = speed * min(0.175, u) * (0.72 + 0.25 * cos(31 * u + j));
      const dx = sin(a) * height,
        dy = -cos(a) * height;
      streak(x, y, dx, dy, gold, 2.15 * heat);
      for (let k = 0; k < 10; k++) glow(x + (dx * k) / 10, y + (dy * k) / 10, 10, amber, heat * (1 - k / 10));
    }
  }
  for (const s of drops) {
    const u = t - s.at;
    if (u < 0) break;
    if (u > s.life) continue;
    const x = s.x + s.vx * u * (1 - 0.31 * u);
    const y = s.y - u * (s.vy - 688 * u);
    if (y > s.y) continue;
    const heat = (1 - u / s.life) * (0.67 + 0.33 * sin(25 * u + s.phase));
    const dt = min(0.031, u);
    streak(x, y, -s.vx * dt * (1 - 0.62 * u), dt * (s.vy - 1376 * u), s.color, heat * 1.45);
    glow(x, y, 6.1, s.color, heat * 1.4);
    if (u < 0.067) glow(s.x, s.y, 35, amber, 0.13 * heat);
  }
}

// Reserve the lettering and lower dragon silhouette after the main display.
const shade = new Float32Array(W * H);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const d = abs(x - 480);
    const text = smooth(12, 70, y) * (1 - smooth(350, 431, y)) * (1 - smooth(330, 401, d));
    const dragon = smooth(348, 428, y) * (1 - smooth(645, 745, y)) * (1 - smooth(227, 371, d));
    shade[y * W + x] = max(text, 0.87 * dragon);
  }
}
const exposure = Uint8Array.from({ length: 4096 }, (_, i) => Math.round(255 * (1 - exp(-i / 235))));
let canvas, pixels;
module.exports = function grand(ctx, t) {
  if (t < 11.8 || t > 18) return;
  canvas ||= new ctx.canvas.constructor(W, H).getContext('2d');
  pixels ||= canvas.createImageData(W, H);
  light.fill(0);
  for (const s of shells) launch(s, t);
  for (const s of stars) firework(s, t);
  fountains(t);
  const mask = smooth(14.56, 15, t);
  const out = pixels.data;
  out.fill(0);
  for (let i = 0, p = 0, j = 0; i < W * H; i++, p += 3, j += 4) {
    if (light[p] + light[p + 1] + light[p + 2] < 0.002) continue;
    const r = exposure[min(4095, (light[p] * 255) | 0)];
    const g = exposure[min(4095, (light[p + 1] * 255) | 0)];
    const b = exposure[min(4095, (light[p + 2] * 255) | 0)];
    const a = max(r, g, b);
    if (!a) continue;
    out[j] = (255 * r) / a;
    out[j + 1] = (255 * g) / a;
    out[j + 2] = (255 * b) / a;
    out[j + 3] = a * (1 - shade[i] * mask);
  }
  canvas.putImageData(pixels, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha *= 1 - smooth(17.62, 18, t);
  ctx.drawImage(canvas.canvas, 0, 0);
  ctx.restore();
};
