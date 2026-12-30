// Resolve the four calligraphic silhouettes into timed ink strokes only once.
const { createCanvas } = require('@napi-rs/canvas');
const { TAU, clamp, smooth, random, light, glint, linear, paint } = require('../ink.cjs');
const { sin, cos, min, max, abs, sqrt, exp } = Math;
const W = 960,
  H = 375;
const layout = [
  // x, y, size, rotation, brush contact, duration
  [187, 147, 223, -0.055, 14.99, 0.44],
  [375, 151, 210, -0.022, 15.19, 0.46],
  [567, 145, 223, -0.048, 15.42, 0.46],
  [756, 144, 224, 0.022, 15.68, 0.35],
];
const strokes = [
  // Coordinates are local to the 300 px squares of words.png.
  [
    [132, 35, 104, 78, 81, 100],
    [112, 75, 168, 66, 126, 118],
    [90, 127, 99, 211],
    [88, 129, 139, 115, 196, 124, 192, 180, 166, 212],
    [102, 164, 164, 151],
    [140, 125, 139, 194],
    [102, 202, 176, 193],
    [49, 258, 139, 242, 250, 243],
  ],
  [
    [68, 64, 79, 123],
    [68, 68, 115, 60, 104, 100, 79, 109],
    [97, 134, 92, 201],
    [99, 162, 140, 149],
    [58, 154, 66, 213],
    [35, 229, 111, 194, 139, 178],
    [202, 65, 141, 101],
    [137, 135, 222, 125, 235, 143],
    [180, 103, 173, 153, 159, 196, 110, 238],
    [176, 154, 206, 203, 261, 241],
  ],
  [
    [72, 112, 126, 102, 197, 103],
    [129, 46, 111, 123, 90, 191, 40, 254],
    [139, 140, 138, 196, 145, 225, 173, 240, 225, 236, 249, 218, 246, 190],
    [176, 148, 141, 194, 107, 234],
    [163, 49, 190, 72],
  ],
  [
    [97, 38, 122, 67],
    [82, 91, 72, 220],
    [139, 61, 206, 55, 223, 69, 224, 221, 214, 250, 170, 227],
  ],
];
const geometry = strokes.map((paths) => {
  let length = 0;
  const segments = [];
  for (const path of paths) {
    for (let i = 2; i < path.length; i += 2) {
      const x = path[i - 2],
        y = path[i - 1];
      const dx = path[i] - x,
        dy = path[i + 1] - y;
      const d = Math.hypot(dx, dy);
      segments.push({ x, y, dx, dy, d, offset: length });
      length += d;
    }
    length += 9;
  }
  return { segments, length };
});
function brushTime(index, x, y) {
  const { segments, length } = geometry[index];
  let best = Infinity,
    u = 0;
  for (const s of segments) {
    const dx = x - s.x,
      dy = y - s.y;
    const f = clamp((dx * s.dx + dy * s.dy) / (s.d * s.d));
    const dist = (dx - f * s.dx) ** 2 + (dy - f * s.dy) ** 2;
    if (dist < best) {
      best = dist;
      u = s.offset + f * s.d;
    }
  }
  return (u + 0.55 * sqrt(best)) / length;
}

function prepare(brush) {
  const canvas = createCanvas(W, H),
    c = canvas.getContext('2d');
  const r = random(2943),
    dust = [],
    ink = [];
  const when = new Float32Array(W * H);
  for (let i = 0; i < 8; i++) {
    const [x, y, d, angle] = i < 4 ? layout[i] : [480 + (i - 5.5) * 84, 305, 76, 0];
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.drawImage(brush, (i % 4) * 300, i < 4 ? 0 : 300, 300, 300, -d / 2, -d / 2, d, d);
    c.restore();
  }
  const base = c.getImageData(0, 0, W, H).data;
  for (let p = 0; p < W * H; p++) {
    const off = 4 * p,
      a = base[off + 3];
    if (!a) continue;
    const x = p % W,
      y = (p / W) | 0,
      main = y < 256;
    if (main) {
      const i = x < 279 ? 0 : x < 470 ? 1 : x < 661 ? 2 : 3;
      const [cx, cy, size, angle, start, duration] = layout[i];
      const dx = ((x - cx) * 300) / size,
        dy = ((y - cy) * 300) / size;
      const f = brushTime(
        i,
        150 + dx * cos(angle) + dy * sin(angle),
        150 - dx * sin(angle) + dy * cos(angle)
      );
      when[p] = start + duration * f + r() * 0.018;
    } else {
      when[p] = 15.76 + (0.31 * (x - 320)) / 320 + (0.043 * (y - 274)) / 63 + 0.018 * r();
    }
    ink.push(p);
    // Fine rim on the upper edge, warm occlusion along the lower edge.
    const bevel = (base[off + 4 * W + 3] - base[off - 4 * W + 3]) / 255;
    base[off] += bevel * 65;
    base[off + 1] += bevel * 81;
    base[off + 2] += bevel * 67;
    if (a > 150 && r() < (main ? 0.037 : 0.055)) {
      dust.push({
        x,
        y,
        time: when[p],
        phase: r() * TAU,
        size: 0.7 + r() ** 3 * 2.8,
        dx: -25 - 145 * r(),
        dy: 146 * (r() - 0.5),
        flight: 0.16 + 0.24 * r(),
      });
    }
  }
  return { brush, canvas, c, ink, base, when, dust, frame: c.createImageData(W, H) };
}

function calligraphy(c, t, data) {
  const { frame, base, when } = data;
  const offset = -180 + 1320 * smooth(16.32, 17.69, t);
  const out = frame.data;
  for (const p of data.ink) {
    const d = t - when[p],
      j = p * 4;
    if (d <= 0) {
      out[j + 3] = 0;
      continue;
    }
    const x = p % W,
      y = (p / W) | 0;
    const shine = abs(x + 0.39 * (y - 145) - offset);
    const flash = max(0, 1 - d * 8) ** 2 + max(0, 1 - shine / 95) ** 2;
    out[j] = base[j] + 65 * flash;
    out[j + 1] = base[j + 1] + 103 * flash;
    out[j + 2] = base[j + 2] + 147 * flash;
    out[j + 3] = base[j + 3] * smooth(0, 0.046, d);
  }
  data.c.putImageData(frame, 0, 0);
  c.drawImage(data.canvas, 0, 0);
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (const p of data.dust) {
    const u = (t - p.time) / p.flight;
    if (u <= -1 || u >= 0.85) continue;
    const f = min(0, u) ** 2,
      scatter = max(u, 0);
    const x = p.x + f * p.dx + sin(p.phase) * 29 * scatter;
    const y = p.y + f * p.dy + 19 * f * sin(p.phase + 6 * u) - 44 * scatter;
    c.globalAlpha = smooth(-1, -0.18, u) * (1 - smooth(0, 0.85, u));
    c.fillStyle = p.size > 2.5 ? '#fff3b8' : '#ffb23f';
    c.fillRect(x, y, p.size * (1 + f * 2), p.size);
  }
  c.restore();
  // These highlights sit directly on illuminated strokes.
  for (const [x, y] of [
    [182, 83],
    [382, 142],
    [515, 121],
    [622, 213],
    [801, 85],
  ]) {
    glint(c, x, y, 21 * exp(-((x + 0.39 * (y - 145) - offset) ** 2) / 3100));
  }
}

function filigree(c, t) {
  const a = smooth(15.94, 16.51, t);
  if (!a) return;
  for (const direction of [-1, 1]) {
    c.save();
    c.translate(480 + 177 * direction, 305);
    c.scale(direction * a, 1);
    c.globalAlpha = a;
    const ink = linear(c, 0, 0, 178, 0, '#ffbc4c', '#ffe7a4', '#e99b3b');
    paint(
      c,
      'M0 0 L82 0 C106 0 109 -18 98 -18 C87 -18 87 0 110 0 H163 M61 0 C88 0 92 13 83 13 C76 13 76 5 80 5 M101 -4 Q108 -17 119 -10 Q129 -3 143 -5',
      null,
      ink,
      1.65
    );
    paint(c, 'M156 0L170 -5L181 0L170 5Z', ink);
    glint(c, 170, 0, 6 + 12 * exp(-130 * (t - 16.55) ** 2));
    c.restore();
  }
}

function stamp(c, t, packet) {
  const impact = 16.22,
    u = t - impact,
    press = smooth(-0.2, 0, u);
  if (!press) return;
  c.save();
  c.translate(866, 206);
  const d = 55 + 85 * (1 - press) + (u > 0 ? 6 * sin(41 * u) * exp(-20 * u) : 0);
  c.save();
  c.rotate(-0.12 - 0.32 * (1 - press));
  c.globalAlpha = press;
  c.beginPath();
  c.arc(0, 0, d * 0.492, 0, TAU);
  c.clip();
  c.drawImage(packet, 350, 52, 78, 78, -d / 2, -d / 2, d, d);
  c.restore();
  if (u >= 0 && u < 0.42) {
    const r = random(993),
      pulse = (1 - u / 0.42) ** 2;
    light(c, 0, 0, 104, 0.6 * pulse, '#ff9632');
    c.globalAlpha = pulse;
    c.strokeStyle = '#ffd875';
    c.beginPath();
    c.arc(0, 0, 27 + 44 * (1 - pulse), 0, TAU);
    c.stroke();
    for (let i = 0; i < 45; i++) {
      const a = TAU * r(),
        radius = 28 + (1 - pulse) * (18 + r() * 54);
      c.fillStyle = '#ffdd73';
      c.fillRect(cos(a) * radius, sin(a) * radius + 91 * u * u, 2, 2);
    }
  }
  c.restore();
}

let cached;
module.exports = function title(c, t, img) {
  if (t < 14.7) return;
  if (cached?.brush !== img.brush) cached = prepare(img.brush);
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  c.globalAlpha *= smooth(14.7, 15.32, t);
  c.fillStyle = linear(c, 0, 0, 0, H, '#00182222', '#00131d68', '#00131d52', '#00131d00');
  c.fillRect(0, 0, W, H);
  for (const [x, y, size, , at, duration] of layout) {
    const f = smooth(at - 0.15, at + 0.09, t);
    const brush = exp(-56 * (t - at - duration * 0.53) ** 2);
    light(c, x, y, size * 0.94, 0.12 * f + 0.4 * brush, '#ff982b');
  }
  calligraphy(c, t, cached);
  filigree(c, t);
  stamp(c, t, img.packet);
  c.restore();
};
