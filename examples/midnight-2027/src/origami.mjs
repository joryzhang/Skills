// Folded paper cranes. Coordinates are in the local frame of the keel, with
// +X forward, +Y up and +Z towards the viewer. The two large wing panels
// rotate about their attachment creases. Small folds flex after the beat.
import {
  TAU,
  rad,
  rng,
  range,
  sm,
  lim,
  bell,
  mod,
  curve,
  grad,
  disc,
  lightDust,
  line,
  sparkle,
  mix,
} from './common.mjs';
import { polygon, foil } from './scroll.mjs';
const { sin, cos, max, min, hypot, abs, exp, atan2, sqrt } = Math;
const hero = curve([
  [0, 443, 917, 1.21],
  [1.38, 570, 838, 1.39],
  [2.51, 633, 779, 1.08],
  [3.69, 828, 656, 0.74],
  [4.98, 1360, 464, 0.46],
  [5.23, 1475, 441, 0.37],
  [5.49, -435, 1087, 0.55],
  [5.77, -291, 1074, 0.62],
  [6.75, 208, 863, 0.89],
  [7.94, 507, 781, 1.37],
  [9.31, 590, 960, 1.64],
  [10.56, 590, 925, 1.36],
  [11.78, 552, 861, 1.08],
  [13.05, 493, 977, 1.19],
  [14.61, 469, 943, 1.23],
  [16.18, 537, 889, 1.26],
  [18.42, 640, 916, 1.17],
]);
const partner = curve([
  [0, 153, 701, 0.45],
  [1.36, 180, 632, 0.48],
  [2.36, 245, 749, 0.56],
  [3.56, 392, 944, 0.98],
  [4.84, 593, 874, 1.48],
  [5.95, 832, 765, 1.1],
  [7.09, 1510, 668, 0.89],
  [7.35, 1584, 648, 0.67],
  [7.63, -460, 680, 0.42],
  [8.13, -290, 723, 0.54],
  [9.43, 113, 734, 0.56],
  [10.76, 279, 596, 0.54],
  [11.85, 489, 710, 0.43],
  [12.92, 756, 776, 0.52],
  [14.48, 833, 731, 0.54],
  [16.43, 859, 741, 0.53],
  [18.17, 891, 721, 0.48],
]);
const wing = curve([
  [0, -1.68],
  [1.26, 5.4],
  [2.14, 10.1],
  [3.17, 12.37],
  [4.34, 18.48],
  [5.69, 21.8],
  [6.7, 27.3],
  [7.78, 33.24],
  [9.01, 37.34],
  [9.96, 41.53],
  [10.94, 46.86],
  [11.96, 50.23],
  [13.04, 55.12],
  [14.1, 61.51],
  [15.39, 65.86],
  [16.04, 68.33],
  [17.33, 75.29],
  [18.4, 81.05],
]);
const turns = curve([
  [0, -23, 8, 26],
  [1.99, -13, 1, 31],
  [3.65, 22, 9, 21],
  [5, -8, 11, 33],
  [5.6, -29, 15, 16],
  [7.19, -32, 7, 32],
  [7.95, -20, -9, 31],
  [9, -12, -4, 19],
  [10.3, 15, 10, 24],
  [11.83, 19, -4, 29],
  [13.36, -14, -3, 27],
  [14.74, -28, 3, 28],
  [16.91, -16, 2, 31],
  [18, -21, 6, 23],
]);
const wingFoil = range(53, (i) => [
  (i * 113.129) % 1,
  (i * 0.73481 + 0.17) % 1,
  0.89 + ((i * 6.779) % 1) * 1.1,
]);
const sub = (b, a) => b.map((n, i) => n - a[i]);
function orient(A, B, C) {
  const [a, b, c] = sub(B, A),
    [d, e, f] = sub(C, A);
  let x = b * f - c * e,
    y = c * d - a * f,
    z = a * e - b * d;
  const den = hypot(x, y, z) || 1,
    sign = z < 0 ? -1 : 1;
  return [(x * sign) / den, (y * sign) / den, (z * sign) / den];
}
function skein(t, isRed = false, routes = null) {
  const route = routes ? routes[isRed ? 1 : 0] : isRed ? partner : hero;
  let [x, y, s] = route(t);
  if ((!isRed && t > 5.23 && t < 5.49) || (isRed && t > 7.35 && t < 7.63)) return null;
  const a = wing(t + (isRed ? 0.205 : 0))[0] + (isRed ? 1.85 : 0);
  const glide = 0.64 * bell(t, isRed ? 4.02 : 8.82, 0.47) + 0.62 * bell(t, 15.5, 0.53);
  const stroke = 0.264 + (0.82 * sin(a) - 0.096 * sin(2 * a)) * (1 - 0.85 * glide);
  const tailBeat = 0.271 + (0.809 * sin(a - 0.32) - 0.082 * sin(2 * a - 0.55)) * (1 - 0.78 * glide);
  const [yaw, pitch, bank] = turns(isRed ? t + 0.19 : t);
  const A = rad * ((isRed ? -8 : 0.0) + yaw * 0.86 + 3 * sin(t * 1.85));
  const B = rad * (bank + 3 * sin(a - 0.64) + (isRed ? -6 : 3));
  const R = rad * (pitch + 3.8 * cos(a + 1.23));
  y += s * (15 * sin(a - 1.2) + 6 * sin(0.84 * a - 0.32));
  if (!isRed) y += 57 * sm(10.2, 11.8, t);
  const rot = ([u, v, w]) => {
    const h = v * cos(B) - w * sin(B),
      j = w * cos(B) + v * sin(B);
    const i = u * cos(A) + j * sin(A),
      z = j * cos(A) - u * sin(A);
    return [i * cos(R) - h * sin(R), i * sin(R) + h * cos(R), z];
  };
  const proj = ([u, v, w]) => {
    const f = (s * 1818) / (1818 - w * s);
    return [x + u * f, y - v * f, w];
  };
  const end = (side, g, k = 0) => {
    const phi = tailBeat + side * 0.033 + 0.048 * sin(a * 0.5);
    const h = cos(phi) * g - k * sin(phi),
      v = sin(phi) * g + k * cos(phi);
    return [v, side * h];
  };
  const tip = (side) => [-166 - 14 * sin(a - 0.94), ...end(side, 364)];
  return { x, y, s, rot, proj, tip, stroke, end, a, isRed };
}
function folded(c, b, t, red) {
  if (!b) return;
  const { s, rot, proj, tip, stroke, end, a } = b;
  const palettes = red
    ? [
        ['#8a0b1a', '#cf1d16', '#f14829'],
        ['#6c0917', '#b20a13', '#ff7644'],
        ['#610817', '#980819', '#dc2e22'],
        ['#ae1a13', '#e62917', '#ff8660'],
      ]
    : [
        ['#996656', '#f1d7af', '#fffef1'],
        ['#977363', '#ffd8a6', '#fff8df'],
        ['#a85c37', '#db8d54', '#ffe7ab'],
        ['#d8a98b', '#fff0d0', '#ffffff'],
      ];
  function face(pts, G = 0, edge = 0.5, pattern = false) {
    const data = pts.map(rot);
    const loc = data.map(proj);
    const [dx, dy, dz] = orient(...data);
    const light = lim((-0.41 * dx + 0.78 * dy + 0.49 * dz + 0.27) * 0.8, 0.02, 0.99);
    const [d, m, h] = Array.isArray(G) ? G : palettes[G];
    const from = loc[0],
      to = loc[2];
    const g = grad(c, from[0], from[1], to[0], to[1], [d, m, h]);
    polygon(c, loc, g, red ? '#920c1378' : '#ab633832', 1.1 * s);
    c.save();
    c.globalAlpha *= abs(light - 0.41) * (light > 0.41 && red ? 0.37 : 0.82);
    c.fillStyle = light < 0.41 ? '#421a1e' : '#fffdeb';
    c.fill();
    c.restore();
    if (pattern) {
      const [[x0, y0], [x1, y1], [x2, y2]] = loc;
      c.save();
      c.clip();
      c.transform((x1 - x0) / 180, (y1 - y0) / 180, (x2 - x0) / 330, (y2 - y0) / 330, x0, y0);
      c.globalAlpha *= 0.98;
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 5; i++) {
          const x = i * 31 - (j % 2 ? 14 : 0),
            y = 90 + 15.2 * j;
          c.strokeStyle = red ? '#ffeb94db' : '#cb733fde';
          c.lineWidth = 1.68;
          for (const k of [4.7, 8.4, 11.7, 15.2]) {
            c.beginPath();
            c.arc(x, y, k, Math.PI, TAU);
            c.stroke();
          }
        }
      for (const [u, v, r] of wingFoil) disc(c, u * 156, v * 211 + 119, r, '#ffeb8a');
      c.restore();
    }
    if (edge) {
      const ink = foil(c, from[0], from[1], (to[0] - from[0]) * 0.89, (to[1] - from[1]) * 0.89);
      line(c, loc, ink, max(0.62, edge * s));
    }
  }
  const P = [87, 6, 0],
    Q = [-99, 7, 0],
    K = [-5, -90, 0],
    H = [-7, 58, 0];
  const throat = [54, -38, 6],
    tail = [-52, -52, 3];
  const beakBase = [213, 145 + 7 * sin(a - 0.73), 5],
    chin = [180, 139 + 6 * sin(a - 0.93), -2],
    neck = [143, 105, 31];
  const tipBeak = [272, 85 + 6 * sin(a - 0.93), 3];
  const tailTip = [-261, 162 + 8 * sin(a - 0.84), 0];
  const accent = ['#5d1513', '#c91b18', '#f04717'];
  const metal = ['#8c421d', '#d38d2d', '#fff0a7'];
  function sail(side) {
    const v = side * 0.021;
    const pivot = (x, k, j) => [
      x,
      sin(stroke + v) * k + j * cos(stroke),
      side * (cos(stroke + v) * k - j * sin(stroke)),
    ];
    const root1 = [-93, 4, side * 9],
      root2 = [76, 3, side * 9];
    const root3 = [-21, -26, side * 29];
    const edge = tip(side),
      fold = [-36, ...end(side, 112, 28)];
    const point = pivot(-61, 162, 5);
    face([root1, root3, point], 2, 1.1);
    face([root3, root2, fold], 1, 1.6);
    face([root3, fold, point], 2, 1);
    face([root1, point, edge], 1, 1.43);
    face([point, fold, edge], 3, 1.43);
    face([fold, root2, edge], 0, 2.2, true);
    const dx = edge[0] - root2[0],
      dy = edge[1] - root2[1],
      dz = edge[2] - root2[2];
    const strip = [root2[0] + dx * 0.32 - 7, root2[1] + dy * 0.32, root2[2] + dz * 0.32 - side * 4];
    face([strip, root2, edge], metal, 0.36);
  }
  sail(-1);
  face([Q, tail, tailTip], 2, 1.6);
  face([[-84, 7, 13], [-134, 36, 30], tailTip], 3, 1.35);
  face([tail, [-134, 36, 30], tailTip], 1, 1.7);
  face([[18, 9, 1], throat, chin], 0, 1.17);
  face([throat, chin, beakBase], 1, 1.2);
  face([P, chin, neck], 2, 1.7);
  face([throat, neck, beakBase], 3, 1.61);
  face([chin, beakBase, tipBeak], red ? metal : accent, 1.45);
  face([chin, [224, 94 + 6 * sin(a - 0.93), 13], tipBeak], red ? metal : accent, 0.9);
  face([Q, K, H], 1, 1.9);
  face([K, P, H], 3, 1.6);
  face([Q, K, [-44, -13, 34]], 2, 1.0);
  face([P, K, [-44, -13, 34]], 1, 1.4);
  const right = [-10, -31, 31];
  face([H, Q, right], 0, 2.3);
  face([right, P, H], 3, 2.1);
  sail(1);
}
function ribbon(c, t, red, routes) {
  const at = red ? 7.63 : 5.49;
  const n = red ? 39 : 49;
  for (const side of [-1, 1]) {
    const trail = [];
    for (let i = 0; i < n; i++) {
      const time = t - i * 0.021;
      if (time < 0 || (time < at && t >= at)) break;
      const u = skein(time, red, routes);
      if (!u) break;
      const pt = u.proj(u.rot(u.tip(side)));
      const v = i / n;
      trail.push([
        pt[0] - v * (red ? 235 : 354),
        pt[1] + v * v * 46 + 5 * v * sin(1.91 * i + time * 2),
      ]);
    }
    if (trail.length < 2) continue;
    const q = trail[0],
      h = trail[trail.length - 1];
    const g = grad(c, q[0], q[1], h[0], h[1], ['#fff5cd', '#ffb343de', '#e49f3224', '#a9602300']);
    c.save();
    c.globalAlpha = 0.74;
    line(c, trail, g, 2.26);
    const v = rng(831 + side);
    for (let j = 0; j < n; j++) {
      const p = mod(v() + t * (0.73 + v() * 0.46), 1),
        u = trail[floorIndex(p * (n - 1))];
      if (!u) continue;
      const x = u[0] + (v() - 0.5) * 59 * p,
        y = u[1] + (v() - 0.5) * 108 * p;
      c.globalAlpha = (1 - p) ** 1.25 * 0.86;
      if (j % 7 === 0) sparkle(c, x, y, 3 + 4.6 * (1 - p), '#fff7ac', p * 3);
      else disc(c, x, y, 1.5 + v() * 1.74, j % 2 ? '#ffcf60' : '#fffbd3');
    }
    c.restore();
  }
}
const floorIndex = Math.floor;
export function cranes(c, t, sprig, routes = null) {
  const white = skein(t, false, routes),
    red = skein(t, true, routes);
  const actors = [
    [white, false],
    [red, true],
  ].sort((a, b) => (a[0]?.s || 0) - (b[0]?.s || 0));
  for (const [b, colour] of actors) {
    if (!b) continue;
    ribbon(c, t, colour, routes);
    folded(c, b, t, colour);
    if (!colour && t >= 5.49) {
      const [x, y] = b.proj(b.rot([255, 91 + 6 * sin(b.a - 0.93), 6]));
      sprig(c, t, x, y, b.s, -0.39 + 0.21 * sin(b.a - 0.6));
    }
  }
}
