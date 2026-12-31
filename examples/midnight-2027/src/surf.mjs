import {
  W,
  H,
  lim,
  sm,
  rng,
  range,
  bell,
  TAU,
  halo,
  sparkle,
  grad,
  line,
  paper,
  disc,
  lightDust,
} from './common.mjs';
const { sin, cos, exp, sqrt, abs, PI, min, max } = Math;
function suds(r) {
  const p = paper(144, 144);
  for (let i = 0; i < 1290; i++) {
    const a = r() * TAU,
      s = r() ** 0.83 * 67,
      x = 72 + s * cos(a),
      y = 72 + s * sin(a);
    p.globalAlpha = (0.31 + 0.35 * r()) * (1 - s / 70);
    disc(
      p,
      x,
      y,
      (1.46 + r() ** 3 * 6.3) * (1 - (0.63 * s) / 71),
      i % 4 === 1 ? '#349bd4' : i % 3 ? '#a5dff6' : '#e4feff',
    );
  }
  return p.canvas;
}
function ripple(c, t, x, y, w) {
  if (t < 0 || t > 3.4) return;
  const k = sm(0, 0.45, t) * sm(3.4, 0.39, t);
  c.save();
  c.translate(x, y);
  c.scale(1, 0.164);
  c.globalCompositeOperation = 'lighter';
  halo(c, 0, 0, w * (0.56 + t), '#18c4f7', k * 0.84);
  for (let i = 0; i < 37; i++) {
    const r = w * (0.3 + t * 0.56 + 0.078 * sin(4 * i - t));
    const v = 0.23 + i * 1.877;
    c.beginPath();
    c.arc(0, 0, r, v, v + 0.06 + 0.19 * (0.5 + 0.5 * sin(i * 40)));
    c.globalAlpha = k * (0.25 + 0.16 * cos(4.91 * i + t * 4));
    c.lineWidth = 1.8 + 7 * sin(i * 23) ** 2;
    c.strokeStyle = i % 3 ? '#73fdff' : '#acffe6';
    c.stroke();
  }
  c.restore();
}
export function foam() {
  const r = rng(8723);
  const stamp = suds(r),
    plumes = [],
    mist = [];
  // Bursts use the disturbance footprint at the surface. A sheet of mist
  // decelerates more rapidly than the individually falling drops.
  function burst(start, x, y, radius, height, n, side = 0, warmth = 0, duration = 0.24) {
    const speed = sqrt(2 * height * 1670) * 1.17;
    const clumps = [],
      droplets = [];
    for (let i = 0; i < n; i++) {
      const o = r() * 2 - 1,
        lift = (0.29 + 0.71 * r() ** 1.54) * (1 - 0.22 * abs(o));
      const X = x + o * radius,
        Y = y + 29 * r() - 9;
      const s = start + duration * r();
      const g = 1625 + 440 * r();
      const v = speed * lift,
        h = 0.94 * speed * (0.25 * o + (r() - 0.51) * 0.62 + side);
      for (let j = 0; j < 9; j++) {
        const a = 0.064 + j * 0.095 + r() * 0.076;
        clumps.push({
          s: s + r() * 0.094,
          X: X + 16 * (r() - 0.5),
          Y,
          v: v * a,
          h: h * a,
          g,
          sz: (25 + 48 * r()) * (1.1 - 0.68 * a),
          f: r(),
        });
      }
      for (let j = 0; j < 56; j++) {
        const a = 0.14 + 0.88 * r() ** 0.58;
        droplets.push({
          s: s + r() * 0.16,
          X: X + (r() - 0.5) * 31,
          Y: Y + 12 * r(),
          v: v * (a + 0.33 * r()),
          h: h * a + (r() - 0.5) * 0.19 * speed,
          g,
          sz: 0.36 + 2.36 * r() ** 3,
          glow: r() < warmth,
          spin: r(),
        });
      }
    }
    plumes.push({ start, x, y, radius, height, clumps, droplets });
  }
  burst(2.127, 329, 1062, 24, 92, 9, 0, 0.51);
  for (let i = 0; i < 14; i++)
    burst(2.36 + i * 0.169, 130 + 61 * i, 1071, 115, 36 + 28 * sin(i * 0.817) ** 2, 5, 0.25, 0.12);
  burst(4.864, 757, 1067, 61, 126, 15, 0.12);
  burst(7.346, 458, 1072, 71, 214, 19, 0.01, 0.13);
  burst(7.714, 379, 1071, 140, 365, 27, -0.08, 0.23, 0.51);
  burst(8.12, 392, 1071, 169, 320, 15, 0.12, 0.22, 0.56);
  burst(8.539, 257, 1072, 114, 290, 21, -0.05, 0.27, 0.49);
  burst(8.931, 214, 1071, 86, 436, 15, -0.12, 0.45, 0.55);
  burst(9.4, 169, 1071, 102, 217, 21, 0.13, 0.62, 0.54);
  burst(9.831, 208, 1071, 116, 169, 16, 0.04, 0.55, 0.53);
  burst(10.372, 258, 1071, 148, 94, 11, 0.14, 0.47, 0.54);
  burst(11.649, 938, 1075, 57, 168, 13, 0.13, 0.11);
  burst(11.819, 857, 1071, 137, 518, 29, 0.212, 0.18, 0.42);
  burst(12.013, 731, 1072, 142, 391, 29, -0.15, 0.31, 0.55);
  burst(12.178, 550, 1071, 224, 278, 25, -0.18, 0.19, 0.56);
  burst(12.438, 422, 1071, 71, 329, 22, -0.24, 0.43, 0.38);
  burst(12.605, 380, 1074, 117, 173, 20, -0.095, 0.41, 0.54);
  for (let i = 0; i < 104; i++) {
    mist.push([r(), r(), r(), r(), r()]);
  }
  return function (c, t) {
    c.save();
    for (const { start, x, y, radius, height, clumps, droplets } of plumes) {
      const age = t - start;
      if (age < 0 || age > 3.4) continue;
      ripple(c, age, x, y, radius + 46);
      if (age > 2.53) continue;
      c.globalCompositeOperation = 'source-over';
      for (const d of clumps) {
        const a = t - d.s;
        if (a < 0 || a > 1.51) continue;
        const f = (1 - exp(-1.64 * a)) * 0.61;
        const X = d.X + d.h * f,
          Y = d.Y - d.v * f + 0.34 * d.g * a * a;
        if (Y > 1104 || (!c.panoramaWidth && (X < -67 || X > 1150))) continue;
        const op = sm(0, 0.12, a) * sm(1105, 1064, Y) * sm(1.3, 0.29, a);
        const k = d.sz * (0.92 + 2.1 * a);
        c.globalAlpha = 0.61 * op;
        c.drawImage(stamp, X - k * 0.65, Y - k * 0.47, k * 1.31, k);
      }
      c.globalCompositeOperation = 'lighter';
      for (const d of droplets) {
        const a = t - d.s;
        if (a < 0 || a > 1.94) continue;
        const drag = (1 - exp(-0.51 * a)) / 0.51;
        const X = d.X + d.h * drag,
          Y = d.Y - d.v * drag + 0.47 * d.g * a * a;
        if (Y > 1101 || (!c.panoramaWidth && (X < -7 || X > 1097))) continue;
        c.globalAlpha =
          sm(0, 0.107, a) *
          sm(1102, 1073, Y) *
          sm(1.96, 0.52, a) *
          (0.53 + 0.33 * sin(19 * a + d.spin * 60));
        const size = d.sz;
        const col = d.glow ? '#ffd694' : '#b6e5fa';
        if (size > 1.5) {
          const l = 0.0058 * d.spin;
          c.strokeStyle = col;
          c.lineWidth = size * 0.81;
          c.beginPath();
          c.moveTo(X, Y);
          c.lineTo(X + d.h * l, Y + (0.94 * d.g * a - d.v * exp(-0.51 * a)) * l);
          c.stroke();
        }
        disc(c, X, Y, size * 0.78, col);
        if (d.glow && size > 1.95) halo(c, X, Y, size * 7.1, '#ffd578', 0.48);
      }
      c.globalAlpha = 1;
    }
    c.globalCompositeOperation = 'lighter';
    const k = bell(t, 9.4, 1.84) + bell(t, 12.53, 1.4);
    for (const [a, b, h, v, w] of mist) {
      const x = a * 1188 - 40 + 41 * sin(3 * t + h * 23);
      const u = (0.37 * t + v) % 1;
      const y = 1070 - 168 * u * w + 12 * b;
      const alpha = sin(PI * u) * sm(0, 1, k);
      halo(c, x, y, 134, '#83daff', alpha * 0.053);
    }
    c.restore();
  };
}
// Each trail starts at a particular material point at an earlier shutter
// time. No history buffer, so seeking or rendering backwards is deterministic.
export function trail(whale) {
  const r = rng(1408),
    sets = [];
  for (const [x, y, part, n] of [
    [417, 746, 'near', 176],
    [462, 740, 'near', 114],
    [535, 696, 'near', 87],
    [598, 659, 'near', 66],
    [653, 746, 'far', 98],
    [695, 715, 'far', 77],
    [768, 596, 'far', 74],
    [459, 651, 'body', 62],
    [352, 683, 'body', 104],
    [222, 741, 'body', 131],
    [17, 852, 'body', 174],
    [80, 844, 'body', 114],
    [138, 869, 'body', 229],
    [181, 891, 'body', 147],
    [233, 925, 'body', 231],
  ]) {
    const stream = [];
    for (let i = 0; i < n; i++) {
      const t = 7.4 + ((i + r()) / n) * 4.53;
      whale.now(t, false);
      const [X, Y] = whale.project(x, y, part);
      if (Y > 1076) continue;
      const k = r(),
        u = sm(12, 9.8, t);
      if (k > u * 0.81 + 0.19) continue;
      whale.now(t + 0.009, false);
      const [a, b] = whale.project(x, y, part);
      stream.push({
        X,
        Y,
        t,
        vx: (a - X) * 65 + 43 * (r() - 0.73),
        vy: (b - Y) * 43 + 23 + 44 * r(),
        k,
        warm: r() < 0.41,
        spin: r() * TAU,
      });
    }
    sets.push(stream);
  }
  return (c, t) => {
    if (t < 7.4 || t > 13.1) return;
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const chain of sets) {
      let last = null;
      for (const e of chain) {
        const a = t - e.t;
        if (a < 0 || a > 1.2) continue;
        const u = (1 - exp(-1.8 * a)) * 0.556;
        const x = e.X + u * e.vx + a * (e.k - 0.7) * 23;
        const y = e.Y + u * e.vy + 792 * a * a;
        if (y > 1079) continue;
        const alpha = 0.89 * sm(0, 0.071, a) * sm(1081, 1046, y) * sm(0.94, 0.14, a);
        const col = e.warm ? '#ffd494' : '#a7eaff';
        c.globalAlpha = alpha;
        if (last && abs(y - last.y) < 40 && abs(x - last.x) < 13 && a < 0.58) {
          c.strokeStyle = e.warm ? '#ffc75a99' : '#b5f4ff99';
          c.lineWidth = 1.52 * (1 - 0.71 * e.k);
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(last.x, last.y);
          c.stroke();
        }
        last = { x, y };
        disc(c, x, y, 0.86 + e.k * 1.92, col);
        const glint = sin(t * 7 + e.spin);
        if (glint > 0.2) halo(c, x, y, 19, col, glint * 0.65);
        for (let j = 0; j < 7; j++) {
          const s = sin(53 * j + e.spin) * a;
          disc(c, x + 62 * s, y + 77 * a * cos(j * 0.99 + e.spin), 0.39 + e.k * 0.92, col);
        }
      }
    }
    c.restore();
  };
}
// A last, quieter breach. Trace a star atlas, starting at the spot where
// the flukes disappeared and following the path of the departing whale.
export function starMap() {
  const r = rng(7774),
    tips = [],
    dust = [];
  const nodes = [
    [
      [231, 744],
      [283, 712],
      [302, 671],
      [343, 621],
      [407, 579],
      [469, 551],
      [460, 538],
      [503, 537],
      [590, 499],
      [699, 443],
      [808, 408],
      [895, 399],
      [947, 411],
      [883, 473],
      [798, 527],
      [695, 576],
      [645, 592],
    ],
    [
      [547, 609],
      [485, 610],
      [400, 636],
      [332, 677],
      [283, 712],
      [291, 742],
      [323, 755],
      [346, 801],
      [303, 775],
      [261, 749],
      [231, 744],
      [194, 756],
      [214, 721],
      [245, 708],
      [283, 712],
    ],
    [
      [655, 524],
      [598, 567],
      [539, 638],
      [500, 667],
      [566, 642],
      [645, 592],
      [678, 536],
    ],
    [
      [713, 569],
      [699, 607],
      [670, 652],
      [723, 618],
      [751, 548],
    ],
    [
      [770, 483],
      [815, 447],
      [888, 426],
      [947, 411],
    ],
  ];
  for (let n = 0; n < nodes.length; n++) {
    const path = nodes[n];
    const start = [13.01, 13.56, 14.22, 14.57, 14.89][n];
    for (let i = 0; i < path.length; i++) {
      const [x, y] = path[i],
        at = start + i * (n === 0 ? 0.124 : 0.098);
      tips.push({ x, y, at, prev: i > 0 ? path[i - 1] : null, b: 3.1 + r() * 4.7, p: r() * TAU });
      if (i === 0) continue;
      const [a, b] = path[i - 1];
      for (let j = 0; j < 35; j++) {
        let k = r();
        dust.push([(x - a) * k + a, (y - b) * k + b, at + 0.1 * k, r(), r() * TAU]);
      }
    }
  }
  return (c, t) => {
    if (t < 12.8) return;
    c.save();
    c.globalCompositeOperation = 'lighter';
    const rise = sm(12.8, 18, t);
    c.translate((rise - 0.57) * 46, (1 - rise) * 39 + 2 * sin(t * 3.1));
    for (const [x, y, start, s, i] of dust) {
      const u = t - start;
      if (u < -0.19) continue;
      const f = 1 - sm(-0.19, 0.88, u);
      const rad = 7 + s * s * 33 + 135 * f;
      const X = x + rad * cos(i),
        Y = y + rad * sin(i) + f * 0.92 * rad;
      c.globalAlpha = sm(-0.19, 0.43, u) * (0.42 + 0.33 * sin(3.04 * t + i)) * (1 - 0.63 * s);
      disc(c, X, Y, 0.61 + s * 1.09, i > 4 ? '#9cdfff' : '#ffdf98');
    }
    for (const { x, y, at, prev, b, p } of tips) {
      const u = t - at;
      if (u < -0.17) continue;
      const k = sm(-0.16, 0.05, u),
        a = 0.64 + 0.36 * cos(2.03 * t + p);
      if (prev) {
        c.globalAlpha = 0.46 * sm(-0.17, 0.31, u);
        c.strokeStyle = '#ffe3a2';
        c.lineWidth = 1.74;
        c.beginPath();
        c.moveTo(prev[0], prev[1]);
        c.lineTo(prev[0] + k * (x - prev[0]), prev[1] + k * (y - prev[1]));
        c.stroke();
      }
      c.globalAlpha = k;
      const w = 1.45 * bell(u, 0.047, 0.21) + a * 0.73;
      halo(c, x, y, b * 7.8, '#ffba4f', 0.96 * w);
      halo(c, x, y, b * 2.8, '#ffcf72', 0.43 + 0.51 * a);
      disc(c, x, y, b * 0.415, '#fffad4');
      sparkle(c, x, y, 1.96 * b * w, '#fff5c8', 0.3 * sin(t + p));
    }
    c.restore();
    lightDust(c, t, 503, 1023, 827, 998, sm(12.7, 14.76, t) * 0.94, '#ffd889', 133);
  };
}
