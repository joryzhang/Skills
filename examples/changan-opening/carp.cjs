// Articulated lantern carp. Each body ring, fin ray, silk tassel and trail is
// positioned on every frame, independently of the printed cover artwork.
const { Path2D } = require('@napi-rs/canvas');
const { TAU, smooth, linear, radial, paint, dot, light, glint, random } = require('./ink.cjs');
const { sin, cos, PI, pow, max } = Math;
const gold = '#ffdb78';
const red = '#a11918';

function flower(c, x, y, scale) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  for (let i = 0; i < 6; i++) {
    c.rotate(TAU / 6);
    paint(c, 'M0 0 C-3 -8 -23 -20 -12 -30 Q-6 -37 0 -33 Q6 -37 12 -30 C23 -20 3 -8 0 0', '#f35e25', gold, 2);
    paint(c, 'M-1 -4 Q-12 -21 -6 -26 M1 -4 Q12 -21 6 -26', null, '#ffad45', 1.6);
  }
  dot(c, 0, 0, 9, gold);
  dot(c, 0, 0, 5, red);
  c.restore();
}

// A travelling bend, integrated along the backbone so the link lengths
// remain constant. The flex grows toward the caudal peduncle.
function backbone(p) {
  const links = [[0, 0, 0]];
  for (let i = 1; i <= 120; i++) {
    const [x, y] = links[i - 1],
      u = i / 105;
    const a = 0.1 * cos(u * 5.2 - 1.2) + (0.018 + 0.49 * u * u) * sin(p - 4.7 * u);
    links.push([x - 4 * cos(a), y + 4 * sin(a), a]);
  }
  function bone(s) {
    const d = s / 4,
      i = Math.floor(d),
      a = links[i],
      b = links[i + 1];
    return [a[0] + (b[0] - a[0]) * (d - i), a[1] + (b[1] - a[1]) * (d - i), a[2] + (b[2] - a[2]) * (d - i)];
  }
  function point(s, h = 0) {
    const [x, y, a] = bone(s);
    return [x + h * sin(a), y + h * cos(a)];
  }
  function attach(c, s, h = 0) {
    c.translate(...point(s, h));
    c.rotate(-bone(s)[2]);
  }
  return { point, attach };
}

// Fan of flexible silk ribs swept into a pointed fin. The tip lags the root.
function fin(c, phase, length, rise, breadth, teal = false) {
  const ridge = (u, v) => {
    const arch = sin(PI * u);
    const flow = sin(phase - 4 * u) * u * 0.2 + 0.16 * arch * sin(6 * u - 0.65 * phase);
    const width = pow(max(0, arch), 0.83) * breadth * (0.6 + u * 0.7);
    return [-length * u + width * v * 0.33 * sin(4 * u), rise * (u + flow) + width * v];
  };
  function side(path, v, reverse = false) {
    for (let i = 0; i <= 32; i++) path.lineTo(...ridge(reverse ? 1 - i / 32 : i / 32, v));
  }
  const outline = new Path2D();
  outline.moveTo(0, 0);
  side(outline, 1);
  side(outline, -1, true);
  outline.closePath();
  const pigment = teal
    ? ['#ffae44', '#25837a', '#165756', '#df6d21']
    : ['#ffbd44', '#f25418', '#be1614', '#ff7823'];
  paint(c, outline, linear(c, 0, 0, -length, rise, ...pigment), gold, 1.9);
  for (let i = -4; i <= 4; i++) {
    const path = new Path2D();
    path.moveTo(0, 0);
    side(path, i * 0.2);
    paint(c, path, null, i % 3 === 0 ? '#ffdf87b5' : '#fcad52ad', i % 3 === 0 ? 1.5 : 0.8);
  }
  const vein = new Path2D();
  vein.moveTo(...ridge(0.21, 0));
  for (let i = 21; i <= 100; i++) vein.lineTo(...ridge(i / 100, -0.77));
  for (let i = 100; i >= 21; i--) vein.lineTo(...ridge(i / 100, -0.48 * sin(((i - 21) / 79) * PI)));
  paint(c, vein, '#ffd47149');
}
function tail(c, p) {
  c.rotate(0.075 * sin(p - 3.7));
  fin(c, p - 1, 337, -144, 52);
  fin(c, p + 1, 303, 75, 51);
  fin(c, p, 260, -26, 37, true);
  c.save();
  c.rotate(0.3 * sin(p + 0.75));
  fin(c, p + 0.2, 235, -114, 48);
  flower(c, -127, -65 - 18 * sin(p - 2), 0.66);
  c.restore();
  fin(c, p + 1, 197, 54, 35);
  flower(c, -99, 26 + 10 * sin(p - 1), 0.51);
}
function tassel(c, x, y, p) {
  c.save();
  c.translate(x, y);
  c.rotate(0.62 + 0.25 * sin(p));
  paint(
    c,
    'M0 0 L0 36 M0 14 Q-13 24 0 29 Q13 24 0 14 M0 17 Q-10 11 -9 18 Q-8 24 0 18 Q8 24 9 18 Q10 11 0 17',
    null,
    gold,
    1.8
  );
  dot(c, 0, 32, 5.2, '#a6340f');
  dot(c, 0, 31, 3.7, '#fff390');
  c.translate(0, 36);
  c.rotate(0.33 * sin(p - 0.7));
  for (let i = -8; i <= 8; i++) {
    const x = -12 + 1.65 * i + 6 * sin(p - i * 0.04),
      y = 76 + 0.55 * i + 5 * cos(p - i * 0.05);
    const path = new Path2D();
    path.moveTo(i * 0.35, 0);
    path.bezierCurveTo(i * 0.6, 28, x + 17, 55, x, y);
    paint(c, path, null, i % 4 === 0 ? '#ff9851' : i % 2 === 0 ? '#ff4010' : '#cf2210', 1.55);
  }
  c.restore();
}
function head(c, p) {
  // Lacquer mask, gilt cheek scrolls, whiskers and glass eye.
  const face = radial(c, -67, 43, 135, '#ffce46', '#ff7524', '#de200e', '#a0090b', '#fd6421');
  paint(
    c,
    'M-151 -62 Q-61 -69 -12 -17 Q7 -13 -5 6 C-13 29 -67 60 -132 68 Q-158 61 -159 49 C-117 27 -114 -22 -151 -62 Z',
    face,
    gold,
    2.8
  );
  paint(
    c,
    'M-151 -61 C-99 -20 -118 34 -143 47 C-96 61 -35 27 -8 8 C-26 40 -92 70 -133 67 Q-157 61 -159 49 C-118 28 -114 -22 -151 -61',
    '#ffcf4c89',
    '#ffc551',
    2
  );
  paint(c, 'M-13 -9 Q6 -21 2 -10 L-7 0 Q5 -3 1 6 Q-1 10 -22 15 Q-28 6 -13 -9', '#fc8c2d', '#ffea81', 2);
  paint(c, 'M-24 10 Q-15 3 1 -5', null, '#9c1d0c', 3);
  paint(
    c,
    'M-135 -37 C-120 -52 -92 -45 -104 -32 C-108 -27 -116 -35 -110 -39 M-115 -43 Q-99 -43 -96 -49 Q-104 -26 -84 -38 M-70 27 C-86 45 -114 38 -111 20 Q-104 4 -95 18 Q-100 10 -105 20 C-106 28 -89 35 -70 27',
    null,
    '#ffd56a',
    2.4
  );
  flower(c, -112, 10, 0.49);
  paint(
    c,
    'M-93 24 Q-86 13 -68 14 Q-82 30 -93 24 M-97 31 Q-84 45 -68 32 Q-89 52 -97 31',
    '#1e8176',
    gold,
    1.3
  );
  dot(c, -56, -12, 23, '#b12611');
  dot(c, -56, -12, 21, '#ffe783');
  dot(c, -56, -12, 18, '#7c270b');
  dot(c, -56, -12, 15.9, '#ffc541');
  dot(c, -52, -13, 13.3, '#190f15');
  dot(c, -47, -19, 4.4, '#fff7cb');
  dot(c, -59, -7, 1.8, '#ffab50');
  for (let i = 0; i < 2; i++) {
    const path = new Path2D(),
      d = sin(p - i) * 12;
    path.moveTo(-10, 8);
    path.bezierCurveTo(9, 44 + i * 23, -58, 57 + i * 22, -74, 73 + i * 32 + d);
    path.bezierCurveTo(-103, 103 + i * 34 + d, -130, 66 + i * 19, -151, 91 + i * 18 + d);
    paint(c, path, null, i ? '#ffb12a' : '#ffe293', 1.6);
  }
}
function carp(c, x, y, size, angle, p) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(size, size);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const { point, attach } = backbone(p);
  const thick = (s) =>
    (17 + 68 * pow(max(0, sin((PI * (s - 28)) / 400)), 1.16)) * (1 - 0.76 * smooth(364, 415, s));
  light(c, ...point(218), 340, 0.29, '#ff6415', 0.72);
  c.save();
  attach(c, 392);
  tail(c, p);
  c.restore();
  c.save();
  attach(c, 282, 32);
  fin(c, p, 146, 81, 31, true);
  c.restore();
  c.save();
  attach(c, 145, -45);
  fin(c, p - 0.4, 192, -93, 35);
  c.restore();
  c.save();
  attach(c, 250, -65);
  fin(c, p + 1.2, 139, -30, 21, true);
  c.restore();
  c.save();
  attach(c, 301, 34);
  fin(c, p - 0.8, 179, 97, 32);
  c.restore();
  c.save();
  attach(c, 143, 43);
  fin(c, p + 1.8, 115, 112, 28);
  c.restore();
  tassel(c, -67, 43, p - 0.5);
  tassel(c, -122, 53, p + 0.12);
  const body = new Path2D();
  body.moveTo(...point(82, -thick(82)));
  for (let s = 82; s <= 410; s += 4) body.lineTo(...point(s, -thick(s)));
  for (let s = 410; s >= 82; s -= 4) body.lineTo(...point(s, thick(s)));
  body.closePath();
  const [bx, by] = point(215, 0);
  const silk = linear(c, bx, by - 88, bx, by + 93, '#9c0d11', '#ed2711', '#ff7e0a', '#fff68b', '#ff9e19');
  paint(c, body, silk, gold, 3);
  c.save();
  c.clip(body);
  // Staggered scales are projected onto cross sections of the lit paper body.
  for (let j = 10; j >= 0; j--) {
    const base = 105 + 31 * j;
    for (let k = -3; k < 4; k++) {
      const s = base + (k % 2 ? 15 : 0);
      const lat = k * 0.48 + 0.05 * sin(p);
      const at = (ds, h) => point(s + ds, thick(s + ds) * sin(lat + h));
      const scale = new Path2D();
      scale.moveTo(...at(-8, -0.25));
      scale.bezierCurveTo(...at(36, -0.32), ...at(36, 0.32), ...at(-8, 0.25));
      const warm = lat < 0 ? '#ffc144' : '#fffbad';
      paint(
        c,
        scale,
        linear(c, ...at(-8, 0), ...at(26, 0), '#8b070a33', '#eb4a0d20', '#ffdd685b'),
        warm,
        1.8
      );
      const inset = new Path2D();
      inset.moveTo(...at(5, -0.16));
      inset.quadraticCurveTo(...at(26, 0), ...at(6, 0.17));
      paint(c, inset, null, '#f97a2075', 1.4);
    }
  }
  const rand = random(963);
  for (let i = 0; i < 420; i++) {
    const s = 107 + rand() * 298;
    const h = thick(s) * (2 * rand() - 1);
    dot(c, ...point(s, h), rand() * 0.98, i % 2 ? '#ffe59591' : '#bc261c7a');
  }
  for (let k = -1; k <= 1; k++) {
    const rib = new Path2D();
    for (let j = 82; j <= 410; j += 4) rib.lineTo(...point(j, thick(j) * (0.18 + 0.49 * k)));
    paint(c, rib, null, '#b0360a8c', 1.5);
  }
  c.restore();
  light(c, ...point(223, 29), 165, 0.41, '#ffad32', 0.37);
  c.save();
  attach(c, 394);
  paint(c, 'M4 -11 Q-12 -4 -30 0 Q-12 4 4 11 Q-4 0 4 -11', '#f78517', gold, 1.6);
  c.restore();
  head(c, p);
  c.save();
  attach(c, 150, 43);
  c.rotate(0.13 * cos(p - 0.55));
  fin(c, p + 1, 182, 92, 32);
  c.restore();
  for (let i = 0; i < 9; i++) {
    const s = 141 + i * 32,
      a = pow(max(0, sin(2.2 * p + i * 4)), 8);
    glint(c, ...point(s, cos(i * 7) * thick(s) * 0.56), a * 13);
  }
  c.restore();
}
module.exports = carp;
