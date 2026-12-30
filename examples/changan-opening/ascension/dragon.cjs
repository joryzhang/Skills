// Skeleton in projected coordinates: x, y, apparent size (inverse camera depth).
// The first two points fix the base of the skull and the angle of the neck.
const { TAU, ramp, smooth, random, linear, radial, dot, light, paint, glint } = require('../ink.cjs');
const { Path2D } = require('@napi-rs/canvas');
const { sin, cos, atan2, hypot, PI, abs, pow, exp, min, max } = Math;
const mix = (a, b, u) => a + (b - a) * u;
const cloud = [
  [525, 416, 0.29],
  [358, 474, 0.26],
  [185, 669, 0.234],
  [305, 849, 0.216],
  [617, 803, 0.183],
  [818, 597, 0.157],
  [800, 397, 0.133],
  [786, 275, 0.119],
  [586, 212, 0.102],
  [342, 233, 0.084],
  [613, 196, 0.065],
  [728, 330, 0.045],
  [603, 471, 0.034],
  [480, 462, 0.022],
];
const rush = [
  [419, 567, 0.607],
  [65, 589, 0.562],
  [-230, 803, 0.52],
  [-260, 1152, 0.478],
  [151, 1283, 0.445],
  [723, 1010, 0.379],
  [1186, 706, 0.28],
  [1167, 353, 0.213],
  [816, 319, 0.18],
  [338, 417, 0.139],
  [198, 269, 0.104],
  [310, 129, 0.085],
  [574, 85, 0.052],
  [830, 257, 0.026],
];
const stream = [
  [0, 0, 0.715],
  [-376, 96, 0.672],
  [-738, 266, 0.632],
  [-1119, 254, 0.604],
  [-1537, -105, 0.54],
  [-1865, -199, 0.511],
  [-2255, -48, 0.459],
  [-2527, 207, 0.424],
  [-2778, 287, 0.39],
  [-3143, 168, 0.37],
  [-3442, -90, 0.319],
  [-3753, -178, 0.293],
  [-3941, -150, 0.264],
  [-4164, 10, 0.211],
];
const finale = [
  [584, 493, 0.236],
  [449, 460, 0.223],
  [291, 515, 0.209],
  [222, 631, 0.204],
  [91, 658, 0.188],
  [62, 530, 0.162],
  [175, 401, 0.148],
  [309, 406, 0.123],
  [369, 580, 0.102],
  [542, 648, 0.085],
  [755, 602, 0.069],
  [880, 538, 0.062],
  [911, 576, 0.05],
  [860, 610, 0.04],
];
function controls(t, city) {
  const fly = smooth(7.82, 9.26, t),
    pass = smooth(9.28, 10.55, t);
  const w = city ? 1 : smooth(6.23, 7.48, t);
  // Follow the head during the dolly, then let the creature overtake the camera.
  const speed = max(0, t - 9.31),
    dx = 2190 * (speed - 0.175 * (1 - exp(-speed / 0.175)));
  const arrive = smooth(12.24, 15.67, t);
  const drift = city ? 1 - arrive : 0;
  const off = sin(3.75 * (t - 6.4));
  return cloud.map((p, i) => {
    let [x, y, s] = p;
    if (city) {
      x = mix(1260 - i * 203, finale[i][0], arrive) - 1610 * drift ** 2;
      y = mix(525 + 139 * sin(i * 1.2 + t * 3.2), finale[i][1], arrive);
      s = mix(0.14, finale[i][2], arrive);
      x += (12 + drift * 94) * sin((t - 11) * 2.8 - i * 0.57);
      y += (17 + i * 1.1 + drift * 28) * cos(t * 3.5 - i * 0.83) - 52 * sin(arrive * PI);
      s *= 1 + 0.053 * sin(t * 3 - i * 0.37);
    } else {
      // As the camera flies through the loop, the far side clears the top and
      // bottom of the viewport. Reset only the off-screen joints for the flyby.
      const enter = smooth(9.23, 9.73, t);
      const late = i < 2 ? smooth(9.28, 9.99, t) : i === 2 ? smooth(9.71, 9.94, t) : Number(t >= 9.73);
      x = mix(x, rush[i][0], fly);
      y = mix(y, rush[i][1], fly);
      s = mix(mix(s * (0.79 + 0.21 * w), rush[i][2], fly), stream[i][2], late);
      if (i >= 3 && t < 9.73) {
        x += (x - 480) * enter * 1.8;
        y += (y - 614) * enter * 2.4;
      }
      x = mix(x, 410 + stream[i][0], late) + dx * (i < 2 ? 1 : late);
      y = mix(y, 530 + stream[i][1], late);
      // A travelling compression wave passes from the throat to the tip.
      y += (46 + pass * 106 + i * 2) * sin(3.96 * t - i * 0.945) + 36 * cos(2.03 * t - i * 0.74);
      x += (43 + 8 * i) * sin(t * 3 - i * 0.53);
      const open = 0.07 + w * 0.93;
      const roll = (1 - w) * 1.23,
        a = x - 480,
        b = y - 450;
      x = 480 + open * (a * cos(roll) - b * sin(roll)) - 156 * sin(w * PI);
      y = 450 + open * (b * cos(roll) + a * sin(roll)) + 238 * sin(w * PI) + off * 13;
      s *= open;
    }
    return [x, y, s];
  });
}

// Cubic spline sampling, then resample in scale-adjusted arc length.
// This keeps the plates attached while the spine coils and recedes into depth.
function bones(t, city) {
  const joints = controls(t, city);
  const line = [],
    last = joints.length - 1;
  for (let i = 0; i < last; i++) {
    const a = joints[max(i - 1, 0)],
      b = joints[i],
      d = joints[i + 1],
      e = joints[min(last, i + 2)];
    for (let j = 0; j < 30; j++) {
      const u = j / 30;
      const [x, y, s] = b.map(
        (v, k) =>
          v +
          0.5 *
            u *
            (d[k] - a[k] + u * (2 * a[k] - 5 * v + 4 * d[k] - e[k] + u * (3 * (v - d[k]) + e[k] - a[k])))
      );
      const prev = line.at(-1);
      const l = prev ? prev.l + (hypot(x - prev.x, y - prev.y) * 2) / (s + prev.s) : 0;
      line.push({ x, y, s, l });
    }
  }
  const out = [];
  let j = 1;
  // End of the tail narrows as it moves back along the spine.
  const length = min(line.at(-1).l, city ? 12200 : 13200);
  for (let d = 0; d < length; d += 47) {
    while (line[j].l < d) j++;
    const a = line[j - 1],
      b = line[j],
      u = ramp(a.l, b.l, d);
    const x = mix(a.x, b.x, u),
      y = mix(a.y, b.y, u),
      s = mix(a.s, b.s, u);
    const thickness = 1 - 0.88 * smooth(0.6, 1, d / length);
    const r = s * 173 * thickness * (0.932 + 0.058 * cos(d * 0.002 - t * 2.2) + 0.14 * exp(-d * 0.00084));
    out.push({ x, y, s, r, d });
  }
  for (let i = 0; i < out.length; i++) {
    const a = out[max(0, i - 1)],
      b = out[min(out.length - 1, i + 1)];
    const angle = atan2(a.y - b.y, a.x - b.x);
    Object.assign(out[i], { angle, nx: -sin(angle), ny: cos(angle) });
  }
  return out;
}
function plume(c, n, t) {
  c.save();
  c.translate(n.x, n.y);
  c.rotate(n.angle);
  c.scale(n.s, n.s);
  light(c, -202, 0, 368, 0.44, '#ff8721');
  for (let j = -3; j <= 3; j++) {
    const q = sin(t * 6 + j * 0.74);
    const d = 548 - abs(j) * 80 + 47 * q;
    c.save();
    c.rotate(j * 0.17 + 0.11 * sin(t * 4.7));
    const quill = new Path2D();
    quill.moveTo(32, 0);
    quill.bezierCurveTo(-113, -51, -169, -119 + q * 68, -d * 0.67, -21 + 32 * q);
    quill.quadraticCurveTo(-d * 0.81, 4, -d, 56 * q);
    quill.bezierCurveTo(-d * 0.66, 100 + 33 * q, -177, 9 + 22 * q, 0, 26);
    const dye = linear(c, 0, 0, -d, 0, '#ffc149', '#921400', '#e32200', '#ff8234', '#fffbc3');
    paint(c, quill, dye, '#ffce6a', 5);
    const strand = new Path2D();
    strand.moveTo(27, 4);
    strand.quadraticCurveTo(-149, -72 + q * 42, -d * 0.69, 5 + 38 * q);
    strand.quadraticCurveTo(-d * 0.8, 19, -d * 1.34, 74 * q);
    paint(c, strand, null, '#ffde78', 4);
    c.restore();
  }
  c.restore();
}
function flame(c, n, t) {
  // Serrated, vermilion dorsal fringe, with scalloped gold leaf at the roots.
  const h = 1 + 0.27 * sin(t * 6 - n.d * 0.006);
  c.save();
  c.translate(n.x, n.y);
  c.rotate(n.angle);
  c.scale(n.r / 100, n.r / 100);
  c.translate(0, -68);
  const v = sin(8 * t - n.d * 0.005);
  c.scale(1, h);
  const path =
    'M38 4 C3 -46 -30 -76 -94 -62 Q-124 -57 -171 ' + (-86 - 24 * v) + ' C-132 -29 -67 -64 -48 -3 L-23 24Z';
  paint(c, path, linear(c, 0, -81, 0, 10, '#ffce48', '#e63918', '#890612', '#470411'), '#ffc062', 2.1);
  paint(c, 'M20 3 Q-24 -61 -101 -50 Q-54 -46 -34 -9 Q-64 -36 -104 -35 Q-41 -14 -28 11Z', '#ff711a');
  paint(
    c,
    'M40 8 Q-5 -39 -70 -43 Q-38 -29 -24 4L-37 29Z',
    linear(c, 0, -35, 0, 3, '#ffe59a', '#c76c12', '#761a05'),
    '#fff1a8',
    1.8
  );
  c.restore();
}

function limb(c, n, t, back, hind) {
  const kick = sin(4 * t + (hind ? 2.8 : 0) + (back ? 1.5 : 0)),
    k = n.r / 100;
  c.save();
  c.translate(n.x, n.y);
  c.rotate(n.angle + (hind ? -0.27 : -0.38) + (back ? -0.53 : 0.19));
  c.scale(k, k);
  // A bent upper arm, wrist and separate hooked talons.
  const e = -87 + kick * 36,
    w = (hind ? -42 : 58) + kick * 48,
    h = 248 + 31 * kick;
  function tube(x, y, tx, ty, r) {
    c.save();
    c.translate(x, y);
    c.rotate(atan2(ty - y, tx - x));
    const len = hypot(tx - x, ty - y);
    c.lineCap = 'round';
    const p = new Path2D();
    p.moveTo(0, 0);
    p.lineTo(len, 0);
    paint(c, p, null, '#581505', r * 2 + 5);
    paint(c, p, null, linear(c, 0, -r, 0, r, '#ffc84e', '#b95207', '#fff094', '#de8d1e', '#771506'), r * 2);
    for (let i = 23; i < len; i += 24) {
      const ring = new Path2D();
      ring.moveTo(i, -r + 2);
      ring.quadraticCurveTo(i - 17, 0, i, r - 2);
      paint(c, ring, null, '#883706', 5);
      paint(c, ring, null, '#ffe390', 2.5);
    }
    c.restore();
  }
  tube(0, 25, e, 146, 42);
  c.save();
  c.translate(e, 146);
  c.rotate(0.4 + 0.32 * kick);
  const plume = linear(c, -186, 0, 8, 0, '#ffbd2a', '#e65b13', '#9d1605', '#ffc138');
  paint(
    c,
    'M0 -42 Q-75 -79 -132 -47 Q-77 -55 -99 -16 Q-157 -25 -189 12 Q-124 0 -84 27 Q-36 57 10 7Z',
    plume,
    '#ffd365',
    3
  );
  paint(
    c,
    'M-10 -34 Q-59 -52 -101 -46 Q-63 -42 -62 -7 Q-107 -27 -154 2 Q-97 -13 -62 15 Q-33 32 -12 17 Q-54 8 -32 -15Z',
    '#ffbc3b',
    '#8f1803',
    2.5
  );
  paint(c, 'M-21 -29 Q-55 -42 -76 -41 M-34 13 Q-61 -18 -109 -12 M-8 26 Q-46 21 -48 16', null, '#fff7ab', 2);
  c.restore();
  tube(e, 146, w, h, 28);
  c.translate(w, h);
  c.rotate(0.18 * kick);
  dot(c, 0, 0, 40, radial(c, 3, -7, 42, '#fff191', '#d47b11', '#761904'));
  for (let j = -1; j <= 2; j++) {
    c.save();
    c.rotate(j * 0.724 + 0.36 + kick * 0.2);
    paint(
      c,
      'M-2 -13 Q43 -35 67 -12 L77 8 Q49 1 35 15 L-9 19Z',
      linear(c, 5, -21, 5, 20, '#fff4a9', '#e28816', '#631304'),
      '#ffdc6f',
      2.1
    );
    paint(
      c,
      'M62 -12 Q99 0 104 44 Q91 22 62 14Z',
      linear(c, 60, 0, 97, 25, '#fff', '#ffdc9a', '#bd7d22'),
      '#823304',
      2
    );
    c.restore();
  }
  c.restore();
}

// Each row of gilded scales is lit according to the tangent, a moving key light
// and the normal around the section of the body. Draw the far end first.
function armor(c, spine, t) {
  for (let i = spine.length - 2; i >= 0; i--) {
    const n = spine[i],
      b = spine[i + 1];
    if (n.x < -4 * n.r || n.x > 960 + 4 * n.r || n.y < -4 * n.r || n.y > 1280 + 4 * n.r) continue;
    if (i === spine.length - 2) plume(c, n, t);
    const joint = i === 22 || i === 133;
    if (joint) limb(c, n, t, true, i > 100);
    if (i % 2 === 0 && i < spine.length - 20) flame(c, n, t);
    c.save();
    c.translate(n.x, n.y);
    c.rotate(n.angle);
    const r = n.r,
      q = hypot(n.x - b.x, n.y - b.y);
    const a = atan2(sin(b.angle - n.angle), cos(b.angle - n.angle));
    c.scale(1, r);
    c.transform(1, 0, -sin(a) * r * 0.5, 1, 0, 0);
    const sheen = pow(0.5 + 0.5 * cos(t * 6 - n.d * 0.0035), 5);
    const glow = sin(n.angle * 2 + t * 0.7);
    c.fillStyle = linear(
      c,
      0,
      -1,
      0,
      1,
      '#550711',
      '#b3310b',
      '#ef8811',
      '#a93a07',
      '#5e1409',
      '#b66113',
      '#ffed98'
    );
    c.fillRect(-q * 1.72, -1, q * 2.51, 2);
    // Smooth ventral armor.
    c.fillStyle = linear(c, 0, 0.47, 0, 1, '#823006', '#ffc655', '#fff0b4', '#b96117');
    c.beginPath();
    c.moveTo(-q * 1.55, 0.58);
    c.lineTo(q * 0.66, 0.58);
    c.quadraticCurveTo(-q * 0.12, 0.92, -q * 0.69, 1.012);
    c.lineTo(-q * 1.56, 1.012);
    c.fill();
    c.strokeStyle = '#712507';
    c.lineWidth = 0.055;
    c.beginPath();
    c.moveTo(q * 0.65, 0.65);
    c.lineTo(-q * 0.63, 0.995);
    c.stroke();
    c.restore();
    // Layered scales meet at alternating half-pitch offsets.
    c.save();
    c.translate(n.x, n.y);
    c.rotate(n.angle);
    c.transform(1, 0, -sin(a) * 0.53, 1, 0, 0);
    const bands = 8;
    for (let j = 0; j < bands; j++) {
      const u = (j + 0.5) / bands;
      const y = sin(-1.28 + 2.08 * u);
      const shine = pow(max(0, 1 - abs(y + 0.33 - 0.18 * glow)), 3);
      const h = (0.119 + 0.105 * cos(y * 1.7)) * r,
        l = (1 + 0.18 * glow * y) * q;
      const x = j % 2 ? -q * 0.35 : q * 0.15;
      const cy = y * r;
      const face = new Path2D();
      face.moveTo(x, cy - h);
      face.quadraticCurveTo(x - 0.93 * l, cy - h * 1.13, x - 1.51 * l, cy);
      face.quadraticCurveTo(x - 1.03 * l, cy + h * 1.04, x, cy + h);
      face.quadraticCurveTo(x + l * 0.92, cy, x, cy - h);
      const shade = shine + sheen * 0.37;
      const metal =
        j === 0
          ? '#8e100a'
          : j === 6 && i % 5 === 1
            ? '#03716d'
            : shade > 0.84
              ? '#fff7b3'
              : shade > 0.58
                ? '#ffdc6d'
                : shade > 0.35
                  ? '#ffac24'
                  : j > 4
                    ? '#b45608'
                    : '#d2660b';
      const gradient = linear(c, x, cy - h, x, cy + h, '#6d1603', metal, j < 2 ? '#b92904' : '#863007');
      paint(c, face, gradient, shade > 0.6 ? '#fffcc6' : '#ffd256', max(0.63, r * 0.024));
      if (r > 19) {
        c.beginPath();
        c.moveTo(x - 0.26 * l, cy - h * 0.76);
        c.quadraticCurveTo(x - 0.86 * l, cy - h * 0.7, x - 1.16 * l, cy);
        c.lineTo(x - 0.73 * l, cy + 0.29 * h);
        c.lineWidth = r * 0.022;
        c.strokeStyle = j === 6 ? '#ffeb92' : '#963507b0';
        c.stroke();
      }
    }
    c.restore();
    if (i === 22 || i === 133) limb(c, n, t, false, i > 100);
    if (i % 11 === 0) glint(c, n.x - n.nx * n.r * 0.73, n.y - n.ny * n.r * 0.73, n.r * 0.83 * sheen, 0.82);
  }
}

function head(c, n, t, art, city) {
  const breath = city ? 0.15 : exp(-11 * (t - 9.23) ** 2);
  const pitch = city ? -0.05 + 0.12 * sin(t * 3.5) : -0.19 + 0.21 * sin(t * 3.86) + 0.19 * breath;
  c.save();
  c.translate(n.x, n.y);
  c.rotate(pitch);
  c.scale(n.s, n.s);
  // The pearl lifts away from the jaws and casts a warm moving light.
  const px = 947 + 74 * sin(t * 5.8),
    py = 85 + 172 * cos(t * 4.7);
  light(c, px, py, 590, 0.48, '#ff891a');
  light(c, -287, 30, 1005, 0.39, '#ff700f');
  c.translate(-810, -514);
  c.drawImage(art, 0, 0, 1536, 1024);
  light(c, 1122, 416, 90, 0.46 + breath * 0.41, '#36ffff');
  glint(c, 1122, 415, 12 + 36 * pow(0.5 + 0.5 * sin(9 * t), 4));
  light(c, 1322, 602, 236, 0.21 + breath * 0.7, '#ff7021');
  // Free whiskers and silk gusts trail behind the sculpted mane.
  c.translate(810, 514);
  for (let i = 0; i < 3; i++) {
    const x = i === 2 ? 201 : 596,
      y = i === 2 ? 240 : 42 + i * 35;
    const curve = new Path2D();
    curve.moveTo(x, y);
    const v = sin(t * 5.7 + i * 2.4);
    curve.bezierCurveTo(x - 121, y + 76, x - 230, y - 46 + 82 * v, x - 420, y + 85);
    curve.bezierCurveTo(-97, y + 305 + v * 140, -309, 215 + v * 72, -488, 236 + v * 104);
    curve.bezierCurveTo(-729, 314 + 111 * v, -810, 208 + 176 * v, -996 - i * 86, 197 + 215 * v);
    paint(
      c,
      curve,
      null,
      linear(c, -974, 0, x, 0, '#ffb02400', '#ffdf96', '#b3600a', '#ffe9a2'),
      i === 2 ? 5 : 3
    );
  }
  // Chasing the pearl is a continuous action across both shots.
  c.translate(px, py);
  const radius = 68 + 9 * sin(t * 6.1);
  light(c, 0, 0, 265, 0.89, '#ffb527');
  dot(c, 0, 0, radius + 1, '#fff7e0');
  dot(
    c,
    0,
    0,
    radius - 3,
    radial(c, -16, -20, radius * 1.29, '#ffffe6', '#ffea8a', '#ffa515', '#fc5801', '#fecd58')
  );
  glint(c, -28, -31, 61);
  c.rotate(t * 4);
  for (let i = 0; i < 3; i++) {
    c.rotate(TAU / 3);
    const a = new Path2D();
    a.moveTo(64, 9);
    a.bezierCurveTo(81, -12, 77, -48, 22, -99);
    a.quadraticCurveTo(68, -80, 67, -66);
    a.quadraticCurveTo(67, -116, 23, -152);
    a.quadraticCurveTo(132, -88, 73, 5);
    paint(c, a, linear(c, 0, 0, 0, -116, '#fff9c7', '#ffc036', '#ff5b0d22'), '#ffefad', 2);
  }
  c.restore();
}
function contrails(c, path, t) {
  const r = random(136);
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 9; k++) {
    c.beginPath();
    for (let i = 0; i < path.length; i++) {
      const n = path[i];
      const v = (1.82 + sin(n.d * 0.00165 - t * 5.1 + k * 0.27) * 0.49 + k * 0.16) * ((k % 2) * 2 - 1) * n.r;
      const x = n.x + v * n.nx,
        y = n.y + v * n.ny;
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    }
    c.strokeStyle = k % 3 === 0 ? '#71fbe925' : '#ffba3a49';
    c.lineWidth = (k % 4 === 2 ? 2.6 : 1.3) * min(1, path[0].s * 2.5);
    c.stroke();
  }
  for (let j = 0; j < 640; j++) {
    const i = Math.floor(((r() + t * (0.12 + r() * 0.22)) % 1) * (path.length - 1)),
      n = path[i],
      v = (r() - 0.5) * 8.9 * n.r;
    const x = n.x + n.nx * v + (r() - 0.5) * n.r,
      y = n.y + n.ny * v;
    const size = (0.013 + 0.073 * pow(r(), 3)) * n.r;
    const pulse = pow(0.5 + 0.5 * sin(10 * t + j), 2);
    if (x < -50 || x > 1010 || y < 0 || y > 1300) continue;
    if (j % 16 === 1) glint(c, x, y, size * 4, pulse);
    else {
      c.globalAlpha = 0.31 + 0.56 * pulse;
      dot(c, x, y, size, j % 7 === 1 ? '#74fff2' : '#ffcd55');
    }
  }
  c.restore();
  for (let j = 2; j < path.length; j += 12) {
    const n = path[j];
    light(c, n.x, n.y, 6.73 * n.r, 0.23, '#ff720c');
  }
}
module.exports = function dragon(c, t, img, city = false) {
  const path = bones(t, city);
  if (!path.length) return;
  contrails(c, path, t);
  armor(c, path, t);
  head(c, path[0], t, img.dragon, city);
};
