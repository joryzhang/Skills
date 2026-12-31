// Individually cut plum petals, buds and gold stamens. A blossom has its own
// opening time and remains attached to the branch when the wind rotates it.
import { TAU, lim, mix, range, mod, rng, grad, line, disc, sm, bell, sparkle } from './common.mjs';
import { foil, polygon } from './scroll.mjs';
const { cos, sin, sqrt, hypot, atan2, floor, max, min, PI } = Math;
function petal(c, ink, shade, hue, brass) {
  const shape = () => {
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-19, -8, -39, -34, -22, -54);
    c.bezierCurveTo(-13, -65, -5, -59, 0, -58);
    c.bezierCurveTo(9, -64, 24, -59, 28, -46);
    c.bezierCurveTo(34, -29, 14, -9, 0, 0);
  };
  shape();
  c.fillStyle = grad(c, -13, -2, 5, -60, [shade, ink, hue]);
  c.fill();
  c.strokeStyle = brass;
  c.lineWidth = 1.55;
  c.stroke();
  c.beginPath();
  c.moveTo(1, -2);
  c.bezierCurveTo(3, -20, -5, -43, 0, -58);
  c.bezierCurveTo(13, -54, 16, -23, 1, -2);
  c.fillStyle = '#ffc6814e';
  c.fill();
  for (let i = 0; i < 6; i++) {
    const dx = (i - 3) * 5.4;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(dx, -24, dx * 1.31, -47 + 2 * sin(i * 32));
    c.strokeStyle = '#ffdda15c';
    c.lineWidth = 0.84;
    c.stroke();
  }
}
const swatches = [
  ['#df1221', '#690723', '#ff6c4f'],
  ['#a50927', '#470c22', '#ef2b24'],
  ['#ff6140', '#ad1426', '#ffd6a3'],
  ['#f5bf92', '#d55136', '#fffde1'],
];
function flower(make, index) {
  const sheet = make(166, 166),
    c = sheet.getContext('2d');
  const colour = swatches[index],
    r = rng(index + 102);
  c.translate(83, 83);
  const metal = foil(c, -63, -45, 120, 83);
  for (let j = 0; j < 5; j++) {
    c.save();
    c.rotate((TAU * j) / 5 + r() * 0.12);
    c.translate(1, -5);
    c.scale(1.18, 1);
    petal(c, ...colour, metal);
    c.restore();
  }
  for (let j = 0; j < 5; j++) {
    c.save();
    c.rotate((TAU * (j + 0.37)) / 5);
    c.scale(0.59, 0.55);
    petal(c, ...colour, '#df8623b3');
    c.restore();
  }
  for (let k = 0; k < 29; k++) {
    const a = (TAU * (k + r() * 0.54)) / 29,
      x = (11 + 20 * r()) * cos(a),
      y = (11 + 20 * r()) * sin(a);
    line(
      c,
      [
        [0, 0],
        [x, y],
      ],
      '#ffd16d',
      0.89,
    );
    disc(c, x, y, 1.32 + r() * 1.14, k % 3 === 0 ? '#fff4b1' : '#ffb932');
  }
  disc(c, 0, 0, 8.41, metal);
  for (let i = 0; i < 9; i++) disc(c, r() * 12 - 6, r() * 12 - 6, 1.58, '#fffcab');
  return sheet;
}
// x, y and branch diameter in the local cutting plane.
const trees = [
  [
    [
      [-103, 94, 78],
      [54, 152, 51],
      [121, 127, 33],
      [213, 144, 26],
      [266, 121, 20],
      [368, 136, 14],
      [456, 81, 9],
      [543, 79, 5],
      [633, 33, 0.1],
    ],
    [
      [64, 147, 32],
      [101, 90, 18],
      [192, 71, 13],
      [242, 36, 9],
      [305, 22, 5],
      [339, -29, 0.2],
    ],
    [
      [194, 137, 21],
      [233, 193, 14],
      [293, 214, 9],
      [339, 260, 5],
      [387, 276, 0.2],
    ],
    [
      [337, 127, 14],
      [374, 183, 8],
      [488, 191, 5],
      [511, 227, 0.1],
    ],
    [
      [435, 96, 9],
      [456, 29, 5],
      [510, -8, 0.3],
    ],
    [
      [-27, 141, 22],
      [40, 244, 16],
      [122, 293, 8],
      [128, 362, 3],
      [191, 384, 0.1],
    ],
    [
      [67, 260, 16],
      [147, 236, 8],
      [195, 253, 5],
      [285, 249, 0.1],
    ],
    [
      [404, 188, 7],
      [413, 242, 5],
      [494, 284, 0.1],
    ],
    [
      [508, 81, 5],
      [552, 131, 3],
      [601, 128, 0.1],
    ],
  ],
  [
    [
      [-140, 411, 139],
      [99, 375, 93],
      [223, 264, 63],
      [309, 235, 41],
      [477, 148, 26],
      [550, 73, 16],
      [638, 61, 9],
      [721, -31, 5],
      [732, -63, 0.1],
    ],
    [
      [137, 346, 46],
      [130, 206, 27],
      [197, 141, 19],
      [196, 85, 12],
      [252, 6, 5],
      [317, 1, 0.2],
    ],
    [
      [188, 141, 20],
      [277, 126, 12],
      [330, 82, 7],
      [389, 64, 0.1],
    ],
    [
      [280, 239, 34],
      [346, 301, 25],
      [459, 272, 14],
      [605, 309, 10],
      [727, 259, 5],
      [781, 251, 0.1],
    ],
    [
      [374, 293, 18],
      [433, 206, 9],
      [525, 186, 6],
      [585, 144, 0.1],
    ],
    [
      [534, 89, 15],
      [521, 29, 8],
      [544, -41, 4],
      [541, -99, 0.1],
    ],
    [
      [620, 296, 12],
      [646, 350, 7],
      [732, 374, 4],
      [755, 434, 0.1],
    ],
    [
      [691, 284, 9],
      [716, 200, 5],
      [760, 160, 0.2],
    ],
    [
      [104, 257, 22],
      [41, 211, 14],
      [-9, 125, 6],
      [-8, 19, 0.1],
    ],
    [
      [182, 334, 32],
      [288, 362, 24],
      [379, 428, 11],
      [501, 421, 6],
      [608, 490, 0.1],
    ],
  ],
  [
    [
      [-82, 429, 87],
      [54, 335, 53],
      [85, 228, 30],
      [151, 175, 19],
      [230, 174, 14],
      [272, 138, 8],
      [346, 123, 5],
      [383, 66, 0.1],
    ],
    [
      [79, 232, 25],
      [61, 140, 17],
      [68, 83, 12],
      [123, 2, 8],
      [182, -51, 0.1],
    ],
    [
      [68, 134, 18],
      [127, 113, 11],
      [187, 47, 5],
      [276, 29, 0.1],
    ],
    [
      [155, 172, 13],
      [161, 221, 11],
      [228, 257, 7],
      [287, 240, 0.1],
    ],
    [
      [88, 290, 17],
      [151, 303, 11],
      [194, 375, 0.2],
    ],
    [
      [263, 140, 7],
      [282, 87, 4],
      [331, 35, 0.2],
    ],
  ],
];
function branch(make, index, petals) {
  const c0 = make(1024, 775),
    c = c0.getContext('2d'),
    r = rng(9912 + index),
    buds = [];
  const lines = trees[index];
  c.translate(128, 156);
  for (const [j, points] of lines.entries()) {
    for (let i = 1; i < points.length; i++) {
      const [x0, y0, w0] = points[i - 1],
        [x1, y1, w1] = points[i];
      const theta = atan2(y1 - y0, x1 - x0),
        d = hypot(x1 - x0, y1 - y0);
      c.save();
      c.translate(x0, y0);
      c.rotate(theta);
      const skin = grad(c, 0, -w0 * 0.5, 0, w0 * 0.5, ['#7f3e25', '#491421', '#2d1924', '#160e18']);
      const cut = [
        [-w0 * 0.24, -w0 * 0.44],
        [d * 0.11, -w0 * 0.55],
        [d * 0.48, -(w0 + w1) * 0.29],
        [d, -0.54 * w1],
        [d + w1 * 0.28, 0.3 * w1],
        [d * 0.61, 0.25 * (w0 + w1)],
        [-w0 * 0.14, 0.52 * w0],
      ];
      polygon(c, cut, skin);
      line(c, cut.slice(0, 4), foil(c, 0, 0, d, 16), max(0.94, w0 * 0.052));
      for (let u = 0; u < w0 * 0.4; u++) {
        const x = r() * d,
          w = mix(w0, w1, x / d),
          y = (r() - 0.5) * w * 0.96;
        line(
          c,
          [
            [x, y],
            [x + 4 + r() * 9, y - 1.3 + r() * 3],
          ],
          u % 3 ? '#e890443b' : '#ffbb5891',
          r() * 2 + 0.5,
        );
      }
      c.restore();
      if (w1 > 0.5) disc(c, x1, y1, w1 * 0.53, '#341421');
      if (w0 > 31 && i === 1) continue;
      const n = w0 > 31 ? 1 : 2 + floor(r() * 2.1);
      for (let k = 0; k < n; k++) {
        const f = 0.11 + ((k + 1) * 0.78) / n + r() * 0.09;
        const x = mix(x0, x1, f),
          y = mix(y0, y1, f),
          rot = theta + (k % 2 ? 1 : -1) * (0.52 + r() * 1.2),
          s = r();
        const d = 7 + r() * (w0 < 7 ? 24 : 46);
        const sx = x + cos(rot) * d,
          sy = y + sin(rot) * d;
        line(
          c,
          [
            [x, y],
            [sx, sy],
          ],
          '#521727',
          2.6 + 2 * s,
        );
        const size = (w0 > 16 ? 38 : 18) + s ** 2 * (w0 > 11 ? 40 : 30);
        const bud = (k === n - 1 && r() < 0.42) || r() < 0.15;
        const hue = Math.floor(r() ** 1.48 * 4);
        const length = max(0, x) * 0.011;
        const delay =
          index === 0
            ? length - 6.8 + r() * 3
            : index === 1
              ? length * 0.92 + 3.4 + r() * 4
              : length + 4.8 + r() * 6;
        buds.push({
          x: sx,
          y: sy,
          size: bud ? size * 0.38 : size,
          hue,
          rotation: r() * TAU,
          aspect: 0.58 + 0.42 * r(),
          open: !bud,
          delay,
        });
      }
    }
  }
  buds.sort((a, b) => a.size - b.size);
  function draw(c, t) {
    c.save();
    if (index === 0) {
      c.translate(-39 - 4.6 * t, -28);
      c.rotate(0.014 * sin(2.3 * t));
    }
    if (index === 1) {
      c.translate(-95 - 6.2 * t, 1582);
      c.rotate(0.024 * sin(t * 1.22 + 0.91) - 0.018);
    }
    if (index === 2) {
      c.translate(1220 - 4.6 * t, 1507);
      c.scale(-0.87, 0.87);
      c.rotate(0.035 * cos(1.41 * t));
    }
    c.drawImage(c0, -128, -156);
    for (const { x, y, size, hue, rotation, aspect, open, delay } of buds) {
      const u = open ? sm(delay, delay + 0.89, t) : 0;
      const k = size * (0.26 + u * 0.74) * (1 + 0.035 * bell(t, delay + 0.74, 0.18));
      c.save();
      c.translate(x, y);
      c.rotate(rotation + 0.1 * sin(1.53 * t + 0.01 * x) + 0.36 * (u - 1));
      c.scale(1, aspect * (0.78 + 0.22 * u));
      if (u < 0.3) {
        disc(c, 0, 0, k * 0.86, '#fcbf4e');
        disc(c, 0, 0.7, k * 0.73, hue === 1 ? '#99071c' : '#d41517');
        disc(c, k * 0.25, -k * 0.37, k * 0.21, '#ff9a58');
      }
      if (u > 0.01) {
        c.globalAlpha *= lim(u * 4);
        c.drawImage(petals[hue], -k, -k, 2 * k, 2 * k);
      }
      c.restore();
    }
    c.restore();
  }
  return draw;
}
export function plum(make, wide = false) {
  const buds = range(4, (i) => flower(make, i)),
    branches = range(3, (i) => branch(make, i, buds)),
    r = rng(937);
  const driftWidth = wide ? 2735 : 1511;
  const flies = range(wide ? 267 : 127, () => [
    r() * driftWidth,
    r() * 2200,
    0.23 + r(),
    r() * TAU,
    r(),
    r(),
  ]);
  const shapes = swatches.map((cols) => {
    const bitmap = make(96, 96),
      c = bitmap.getContext('2d');
    c.translate(48, 77);
    petal(c, ...cols, foil(c, -30, -51, 72, 61));
    return bitmap;
  });
  function flakes(c, t, near = false) {
    for (const [x, y, s, phi, k, a] of flies) {
      if (s > 0.81 !== near) continue;
      const u = t * (0.88 + 0.41 * s) + phi;
      const v = mod(y + (74 + 55 * k + 68 * s) * t + sin(u) * 27, 2148) - 118;
      const h =
        mod(x + 38 * sin(u * 1.2) + 55 * cos(phi + u * 0.49) - t * (37 + 89 * s + 12 * a), driftWidth) -
        217;
      if (h < -90 || h > driftWidth - 341) continue;
      c.save();
      c.translate(h, v);
      c.rotate(0.53 * u + sin(u * 1.1));
      c.globalAlpha = (s > 0.81 ? 0.91 : 0.63) * (1 - 0.7 * sm(10.5, 12, t) * sm(613, 317, v));
      if (a > 0.74) {
        const k = s * (4.3 + 1.64 * sin(u));
        sparkle(c, 0, 0, k * 1.77, '#fff4be', u * 0.3);
        disc(c, 0, 0, k * 0.69, '#e9a139');
      } else {
        const sz = 24 * s * s + 4;
        c.scale(0.27 + 0.73 * cos(u * 2), 1);
        c.drawImage(shapes[floor(k * 3.95)], -sz * 0.5, -sz * 0.5, sz, sz);
      }
      c.restore();
    }
  }
  function sprig(c, t, x, y, s, angle) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.rotate(angle);
    const branch = [
      [-35, 25],
      [-28, 14],
      [0, 0],
      [18, -14],
      [33, -14],
      [51, -28],
    ];
    line(c, branch, '#4c1719', 3.7);
    line(c, branch, '#f2a840', 0.94);
    line(
      c,
      [
        [-18, 7],
        [-24, -9],
      ],
      '#652123',
      2.13,
    );
    c.drawImage(buds[0], -59, 0, 48, 48);
    c.drawImage(buds[1], 28, -48, 43, 43);
    c.drawImage(buds[2], 11, -23, 20, 20);
    disc(c, -24, -9, 5.1, '#ce1124');
    c.restore();
  }
  return {
    sprig,
    back(c, t) {
      flakes(c, t);
      c.save();
      if (wide) {
        c.translate(2463, 399);
        c.scale(-1, 1);
      }
      branches[0](c, t);
      c.restore();
    },
    front(c, t) {
      c.save();
      if (wide) c.translate(1190, -276);
      branches[2](c, t);
      c.restore();
      c.save();
      if (wide) c.translate(74, -391);
      branches[1](c, t);
      c.restore();
      flakes(c, t, true);
    },
  };
}
