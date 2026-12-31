// Paper relief for the dawn scene. Continuous overlapping ridges run behind the
// water line. The tonal cuts, edge grain, trees and embossing move with each sheet.
import { TAU, rng, range, grad, disc, line, sm, mod, mix, lim, sparkle } from './common.mjs';
const { sin, cos, abs, max, min, floor, exp, PI, sqrt } = Math;
const water = 1306;
const gold = ['#ad5a25', '#fdd975', '#fff5bd', '#e99a45', '#ffe89b', '#b1682e', '#f0b653'];
export function foil(c, x, y, dx = 380, dy = 190) {
  return grad(c, x, y, x + dx, y + dy, gold);
}
export function polygon(c, xy, fill, stroke, lw = 1) {
  c.beginPath();
  for (const [x, y] of xy) c.lineTo(x, y);
  c.closePath();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.stroke();
  }
}
function ring(c, x, y, r, ink, lw = 1, u = 0, v = TAU) {
  c.beginPath();
  c.arc(x, y, r, u, v);
  c.strokeStyle = ink;
  c.lineWidth = lw;
  c.stroke();
}
function foliage(c, x, y, s, rng, ink) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.rotate(0.47 * (rng() - 0.54));
  line(
    c,
    [
      [0, 0],
      [-0.8, -17],
      [0.7, -27],
      [0.3, -41],
    ],
    ink,
    2.1,
  );
  for (let k = 0; k < 7; k++) {
    const y = -11 - 4.95 * k,
      d = (13 - 1.67 * k) * (0.81 + 0.41 * rng());
    polygon(
      c,
      [
        [-d, y + 3.3],
        [-d * 0.43, y - 1],
        [-0.7, y - 6],
        [d * 0.6, y],
        [d, y + 2],
        [d * 0.35, y + 2],
        [0, y + 1.7],
        [-d * 0.75, y + 3.8],
      ],
      ink,
    );
  }
  c.restore();
}
function pagoda(c, x, y, s, ink) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = ink;
  c.fillRect(-35, -6, 70, 11);
  const brass = foil(c, -32, -60, 60, 9);
  for (let j = 0; j < 5; j++) {
    const width = 36 - 3.3 * j,
      top = -15 - j * 19;
    c.fillStyle = ink;
    c.fillRect(-width * 0.62, top - 6, 1.24 * width, 21);
    for (let k = -2; k <= 2; k++) {
      c.fillStyle = k === -2 ? '#fa9240' : '#ffe6a3';
      c.fillRect(k * width * 0.203 - 1.6, top + 1, 3.2, 7);
    }
    const roof = [
      [-width * 1.2, top - 5],
      [-width * 0.92, top - 3],
      [-width * 0.49, top - 8],
      [0, top - 24],
      [width * 0.5, top - 8],
      [width * 0.97, top - 3],
      [width * 1.2, top - 5],
      [width * 0.97, top],
      [0, top - 2],
      [-width * 0.92, top],
    ];
    polygon(c, roof, ink);
    line(c, roof.slice(0, 7), brass, 1.42);
    line(
      c,
      [
        [-width * 0.94, top],
        [width * 0.95, top],
      ],
      '#ffe098',
      1.48,
    );
  }
  line(
    c,
    [
      [0, -108],
      [0, -134],
    ],
    ink,
    2.5,
  );
  for (let i = 0; i < 4; i++) disc(c, 0, -116 - i * 5, 3 - i * 0.41, i === 3 ? '#ffcf70' : ink);
  c.restore();
}
function relieflayer(make, n, W) {
  const wide = W > 1080,
    center = wide ? 1261 : 535,
    terrace = wide ? 1953 : 945;
  const r = rng(9402 + n),
    spare = 570,
    w = W + 2 * spare,
    top = 647,
    h = water - top + 6;
  const layer = make(w, h),
    c = layer.getContext('2d');
  const families = [
    ['#da8569', '#ffc08e', '#ffe7b1', '#bb5e47'],
    ['#b57466', '#f3a378', '#ffdfa8', '#ab534a'],
    ['#7b605f', '#d58c6b', '#ffe0a4', '#805252'],
    ['#38555c', '#82a095', '#f6d796', '#385461'],
    ['#133b44', '#377674', '#f9c667', '#1e4b50'],
    ['#0a2730', '#164549', '#f9c667', '#103037'],
  ][n];
  const [rock, slope, lip, trees] = families;
  const noise = range(1098, () => r() - 0.5);
  function sample(x) {
    const z = floor(x);
    return mix(noise[mod(z, noise.length)], noise[mod(z + 1, noise.length)], sm(z, z + 1, x));
  }
  function height(x) {
    const a = x - spare,
      q = abs(a - center);
    const ridge =
      0.64 * abs(sin(a * 0.0052 + 1.46 * n)) +
      0.29 * cos(a * 0.016 + n) +
      0.14 * sin(a * 0.054 + 11 * n) +
      0.096 * sin(a * 0.102 + 3 * n);
    const detail =
      28 * sample(x * 0.027) + 13 * sample(x * 0.076) + 7 * sample(x * 0.25) + 2.64 * sample(x * 0.52);
    const rise = [0.18, 0.19, 0.269, 0.3, 0.32, 0.38][n] * min(q, 740);
    const summit = n === 4 ? 128 * exp(-(((a - terrace + 65) / 138) ** 2)) : 0;
    const slopeY = 1032 + n * 69 + max(0, n - 3) * 22 - rise - 56 * ridge + detail - summit;
    // Leave a small level terrace for the pagoda and its plinth.
    return n === 4 ? mix(1065, slopeY, sm(44, 111, abs(a - terrace))) : slopeY;
  }
  c.translate(0, -top);
  const p = range(Math.floor(w / 2) + 1, (i) => [i * 2, height(i * 2)]);
  const bottom = water + 16;
  c.save();
  c.beginPath();
  for (const a of p) c.lineTo(...a);
  c.lineTo(w, bottom);
  c.lineTo(0, bottom);
  c.closePath();
  c.clip();
  c.fillStyle = grad(c, 0, 789 + n * 60, 0, bottom, [rock, slope, n <= 3 ? '#ffe6b1' : slope]);
  c.fillRect(0, top, w, h);
  // Build narrow facets along steep faces, then the smaller parallel tool marks.
  for (let j = 0; j < (wide ? 328 : 220); j++) {
    const x = r() * w,
      y = height(x),
      s = 8 + 47 * r() ** 2,
      d = 29 + 166 * r(),
      skew = sin(0.008 * x + 0.64 * n) * d * 0.57;
    c.globalAlpha = r() * 0.15 + 0.03;
    polygon(
      c,
      [
        [x - s * 0.15, y - 3],
        [x + s * 0.33, y - 12],
        [x + skew * 0.5 + s, y + d * 0.59],
        [x + skew + s * 0.67, y + d],
        [x + skew * 0.5, y + d * 0.32],
      ],
      j % 3 ? lip : trees,
    );
    for (let i = 0; i < 7; i++) {
      const u = x + r() * s;
      c.lineWidth = 0.5 + r() * 2.1;
      c.strokeStyle = i % 3 ? trees : lip;
      c.globalAlpha = r() * 0.19;
      c.beginPath();
      c.moveTo(u, y);
      c.bezierCurveTo(
        u + skew * 0.3 - 9,
        y + d * 0.36,
        u + skew * 0.61 + 8,
        y + d * 0.42,
        u + skew * 0.92,
        y + d,
      );
      c.stroke();
    }
  }
  c.globalAlpha = 1;
  const wash = c.createLinearGradient(0, 955 + n * 44, 0, 1322);
  wash.addColorStop(0, '#fff3c000');
  wash.addColorStop(1, n > 3 ? '#f9e19d0d' : '#fff3c0cf');
  c.fillStyle = wash;
  c.fillRect(0, top, w, h);
  for (let j = 0; j < (wide ? 1483 : 950); j++) {
    const x = r() * w,
      y = height(x) + 108 * r() ** 2;
    disc(c, x, y, 0.25 + 1.38 * r() ** 2, j % 4 ? '#ffedbe67' : '#54272561');
  }
  c.restore();
  if (n > 2) {
    for (let j = 0; j < (wide ? 166 : 100) + 34 * n; j++) {
      const x = r() * w;
      if (n === 4 && abs(x - spare - terrace) < 44) continue;
      if (height(x) < 1294) foliage(c, x, height(x) + 4, 0.11 + (0.34 + 0.05 * n) * r() ** 2, r, trees);
    }
    if (n === 4) {
      pagoda(c, spare + terrace, 1062, 1.04, '#37232b');
      line(
        c,
        [
          [spare + terrace - 41, 1062],
          [spare + terrace + 41, 1062],
        ],
        '#f5c674',
        2.3,
      );
    }
  }
  // A thin foil edge catches the sun only on a cut that faces the camera.
  line(c, p, foil(c, 125, 903, 1742, 266), 1.37 + n * 0.31);
  for (let j = 2; j < p.length - 23; j += 13)
    if (r() < 0.31) {
      const sub = p.slice(j, j + 17).map(([x, y]) => [x, y + 5.4]);
      line(c, sub, '#ffe5a175', 0.94);
    }
  return { layer, top, spare };
}
function vapor(c, x, y, scale, alpha, mirror = 1) {
  c.save();
  c.translate(x, y);
  c.scale(scale * mirror, scale);
  c.globalAlpha *= alpha;
  const ink = foil(c, -270, -32, 524, 68);
  c.beginPath();
  c.moveTo(-283, 3);
  c.lineTo(-113, 2);
  c.bezierCurveTo(-132, -27, -96, -47, -76, -38);
  c.bezierCurveTo(-69, -105, 31, -119, 51, -58);
  c.bezierCurveTo(86, -78, 135, -49, 122, -15);
  c.bezierCurveTo(144, -22, 175, -16, 166, -2);
  c.lineTo(283, -2);
  c.bezierCurveTo(185, 5, 132, 6, 120, 16);
  c.lineTo(-191, 16);
  c.lineTo(-171, 11);
  c.lineTo(-304, 11);
  c.closePath();
  c.fillStyle = '#fff0c7';
  c.fill();
  c.strokeStyle = ink;
  c.lineWidth = 2.4;
  c.stroke();
  c.beginPath();
  c.moveTo(-174, -10);
  c.lineTo(-62, -10);
  c.bezierCurveTo(-1, -10, -30, -63, -48, -42);
  c.bezierCurveTo(-60, -23, -35, -23, -37, -32);
  c.moveTo(-62, -50);
  c.bezierCurveTo(-41, -109, 25, -83, 16, -52);
  c.bezierCurveTo(8, -23, -25, -48, -7, -58);
  c.bezierCurveTo(2, -62, 4, -51, 0, -49);
  c.moveTo(8, 1);
  c.bezierCurveTo(82, 1, 73, -56, 46, -40);
  c.bezierCurveTo(31, -26, 51, -17, 51, -31);
  c.moveTo(64, -47);
  c.bezierCurveTo(89, -65, 126, -34, 91, -13);
  c.stroke();
  line(
    c,
    [
      [-134, 27],
      [58, 27],
    ],
    ink,
    2.34,
  );
  line(
    c,
    [
      [-168, 38],
      [-89, 38],
    ],
    ink,
    1.36,
  );
  c.restore();
}
function sunrise(c, x, y, r, t) {
  c.save();
  c.translate(x, y);
  const g = c.createRadialGradient(0, 0, r * 0.98, 0, 0, r * 2.52);
  g.addColorStop(0, '#fff2a4b3');
  g.addColorStop(0.52, '#ffcf7528');
  g.addColorStop(1, '#fff0b100');
  disc(c, 0, 0, r * 2.52, g);
  const ink = foil(c, -r, -r, 2 * r, 2 * r);
  for (const [size, alpha] of [
    [1.08, 0.72],
    [1.13, 0.34],
    [1.42, 0.37],
    [1.46, 0.29],
  ]) {
    c.globalAlpha = alpha;
    ring(c, 0, 0, r * size, ink, 1.93);
  }
  c.globalAlpha = 1;
  c.save();
  c.rotate(t * 0.023);
  for (let i = 0; i < 120; i++) {
    c.rotate(TAU / 120);
    const major = i % 10 === 0;
    c.fillStyle = major ? '#c78532a5' : '#f8a838bd';
    c.fillRect(-1, r * 1.08, 2, major ? 17 : 6);
    if (major)
      polygon(
        c,
        [
          [0, r * 1.15],
          [-3, r * 1.18],
          [0, r * 1.21],
          [3, r * 1.18],
        ],
        ink,
      );
  }
  c.restore();
  disc(c, 0, 0, r, grad(c, 0, -r, 0, r, ['#bc1f1b', '#ea3b1a', '#ff632b', '#ff9437', '#ffcc72']));
  c.save();
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.clip();
  for (let i = 0; i < 29; i++) {
    const k = i / 28;
    c.fillStyle = '#ffe69b44';
    c.fillRect(-r, r * (-0.62 + 1.6 * k), r * 2, 0.6 + 5 * k ** 3);
  }
  const fn = rng(818);
  for (let j = 0; j < 385; j++) {
    const u = TAU * fn(),
      d = r * fn() ** 0.43;
    disc(c, cos(u) * d, sin(u) * d, fn() ** 3 * 3 + 0.19, '#ffdf8096');
  }
  c.restore();
  ring(c, 0, 0, r, '#fff5c0', 6);
  ring(c, 0, 0, r + 2, ink, 3.6);
  c.restore();
}
function boat(c, x, y, s, r) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const dark = '#492735',
    ink = foil(c, -46, -94, 87, 80);
  polygon(
    c,
    [
      [-58, -11],
      [-38, -7],
      [47, -8],
      [65, -16],
      [54, -4],
      [29, 1],
      [-34, 0],
    ],
    dark,
    ink,
    1.6,
  );
  c.fillStyle = '#271e28';
  c.fillRect(-7, -100, 3.3, 97);
  polygon(
    c,
    [
      [-7, -97],
      [-21, -76],
      [-32, -49],
      [-36, -23],
      [-7, -17],
    ],
    grad(c, -39, 0, 0, 0, ['#80121a', '#dc401b', '#ffac48']),
    ink,
    1.2,
  );
  polygon(
    c,
    [
      [-3, -89],
      [11, -74],
      [27, -47],
      [33, -16],
      [-3, -18],
    ],
    grad(c, -3, 0, 36, 0, ['#ad221a', '#ee4b1d', '#ffb851']),
    ink,
    1.32,
  );
  for (let i = 0; i < 5; i++) {
    const t = i / 5,
      w = 14 + 20 * t ** 0.76,
      y = -76 + 59 * t;
    line(
      c,
      [
        [-w - 3, y - 1],
        [-10, y + 3],
        [w - 5, y + 2],
      ],
      '#721826',
      0.94,
    );
  }
  c.globalAlpha *= 0.41;
  c.fillStyle = dark;
  for (let j = 0; j < 8; j++) c.fillRect(-40 + r() * 8, j * 2.5, 80 - r() * 21, 1);
  c.restore();
}
export function scroll(make, wide = false) {
  const W = wide ? 2304 : 1080,
    H = wide ? 1640 : 1920;
  const layers = range(6, (n) => relieflayer(make, n, W));
  const paper = make(W, H),
    q = paper.getContext('2d'),
    r = rng(1430);
  q.fillStyle = grad(q, 0, 0, 0, 1450, ['#f29b68', '#ffdba1', '#fff2c6', '#ffe3ab', '#fbb777']);
  q.fillRect(0, 0, W, H);
  for (let j = 0; j < (wide ? 18100 : 8900); j++) {
    const x = r() * W,
      y = r() * 1360,
      l = r() ** 5 * 89;
    line(
      q,
      [
        [x, y],
        [x + l, y + 2.2 * r()],
      ],
      j % 2 ? '#e9974824' : '#ffffcf50',
      0.43 + 1.1 * r(),
    );
  }
  const silk = make(W, H),
    p = silk.getContext('2d');
  const tex = p.createImageData(W, H),
    a = tex.data;
  for (let j = 0; j < a.length; j += 4) {
    const mix = (r() + r() + r()) / 3;
    a[j] = mix > 0.5 ? 255 : 64;
    a[j + 1] = mix > 0.5 ? 225 : 8;
    a[j + 2] = mix > 0.5 ? 154 : 7;
    a[j + 3] = floor(abs(mix - 0.5) * 41);
  }
  p.putImageData(tex, 0, 0);
  for (let j = 0; j < (wide ? 30700 : 16600); j++) {
    const x = r() * W,
      y = r() * H,
      u = r() * TAU,
      s = r() ** 3 * 15;
    line(
      p,
      [
        [x, y],
        [x + cos(u) * s, y + (sin(u) + 0.45) * s],
      ],
      j % 3 ? '#81291713' : '#fff6cd35',
      0.43 + r() * 0.65,
    );
  }
  const ripples = range(wide ? 1536 : 644, () => [r() * W, r() ** 1.73, r(), r(), r()]);
  const paint = (c, t) => {
    const progress = t / 18,
      pan = progress - 0.5,
      sx = wide ? 1478 - 232 * progress : 656 - 141 * progress,
      sy = wide ? 983 - 150 * sm(-1.8, 13.7, t) : 986 - 217 * sm(-1.8, 13.7, t);
    c.drawImage(paper, 0, 0);
    sunrise(c, sx, sy, (wide ? 295 : 247) + 11 * sin(0.29 * t), t);
    if (wide) {
      vapor(c, 1927 - 10 * t, 699, 0.88, 0.73, -1);
      vapor(c, 997 - 15 * t, 575, 0.49, 0.81);
      vapor(c, 254 + 10 * t, 913, 1.17, 0.59);
      vapor(c, 1764 - 31 * t, 1001, 0.69, 0.82, -1);
      vapor(c, 1394 - 8 * t, 1061, 0.55, 0.7);
      vapor(c, 2463 - 19 * t, 839, 0.73, 0.49, -1);
    } else {
      vapor(c, 99 - 12 * t, 552 + 0.2 * t, 0.85, 0.86);
      vapor(c, 1080 - 7 * t, 362, 0.71, 0.86, -1);
      vapor(c, 23 + 13 * t, 963, 0.81, 0.58, 1);
      vapor(c, 1145 - 18 * t, 806, 0.97, 0.74, -1);
      vapor(c, 379 - 8 * t, 1103, 0.52, 0.81);
    }
    const offsets = [];
    for (const [i, l] of layers.entries()) {
      const k = i ** 1.45 * 38 + 75,
        dx = -l.spare - pan * k + sin(t * 0.29) * i * 3;
      offsets.push(dx);
      c.drawImage(l.layer, dx, l.top);
    }
    c.save();
    c.beginPath();
    c.rect(0, water, W, H - water);
    c.clip();
    c.fillStyle = grad(c, 0, water, 0, H, ['#ffe7ae', '#efb36e', '#63a7a0', '#164952', '#082a38']);
    c.fillRect(0, water, W, H - water);
    c.save();
    c.scale(1, -0.67);
    c.globalAlpha = 0.24;
    for (let i = 2; i < layers.length; i++)
      c.drawImage(layers[i].layer, offsets[i], layers[i].top - water - water / 0.67);
    c.restore();
    c.save();
    c.translate(sx, water);
    c.scale(0.46, 1);
    const light = c.createRadialGradient(0, 0, 0, 0, 0, 511);
    for (const [i, col] of ['#fff4b7d2', '#ffdf81ad', '#ffdc7055', '#ffdc702c', '#ffe5a000'].entries())
      light.addColorStop(i * 0.25, col);
    c.fillStyle = light;
    c.fillRect(-512, 0, 1024, H - water);
    c.restore();
    for (const [u, v, d, alpha, q] of ripples) {
      const x = mod(u + 5 * sin(11 * v + 2.4 * t) - (6 + 17 * v) * t, W + 120) - 54;
      const y = water + v * (wide ? 330 : 485);
      const z = exp(-(((x - sx) / 141) ** 2)),
        length = 3 + 60 * d * d + z * 19;
      c.globalAlpha = (0.32 + 0.27 * sin(t * (1 + q * 2.1) + v * 33)) * (0.34 + 0.61 * alpha);
      c.fillStyle = z > 0.23 ? '#fffbd0' : q > 0.41 ? '#ffffdb' : '#9c5936';
      c.fillRect(x, y, length, (1 + 2.21 * v) * (0.36 + q));
    }
    c.restore();
    line(
      c,
      [
        [0, water],
        [W, water],
      ],
      '#fffbcf',
      2,
    );
    for (let j = 0; j < 3; j++)
      boat(
        c,
        (wide ? [1137, 1751, 1423] : [398, 705, 595])[j] - t * (wide ? [22, 18, 9] : [9, 16, 6])[j],
        water + [117, 164, 46][j] + 1.3 * sin(2.4 * t + j),
        [0.91, 1.11, 0.52][j],
        rng(j + 24),
      );
  };
  return { paint, silk };
}
