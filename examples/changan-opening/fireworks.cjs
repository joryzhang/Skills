// Directly sample each trajectory at video time, including when seeking backwards.
const TAU = 2 * Math.PI;
const { sin, cos, exp, abs, max, min } = Math;
const clamp = (x) => min(1, max(0, x));
function ramp(a, b, t) {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
}
let seed = 0x8af306;
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}

const gold = 0,
  amber = 1,
  red = 2,
  jade = 3,
  rose = 4;
const colors = ['#ffca63', '#ff852a', '#ff4130', '#45ebc4', '#ff8473'];
const cores = ['#fff4b7', '#ffe384', '#ffb076', '#aaffdc', '#ffead2'];
// Precompute the glow at each squared radius. Accumulate into one light pass,
// avoiding thousands of small canvas resizes or Gaussian blurs per frame.
const glow = colors.map((color, i) => {
  const rgb = (s) => s.match(/../g).map((pair) => parseInt(pair, 16));
  const stops = [
    [0, 'fffde7ff'],
    [0.09, cores[i].slice(1) + 'ff'],
    [0.15, color.slice(1) + 'b0'],
    [0.29, color.slice(1) + '47'],
    [0.54, color.slice(1) + '19'],
    [1, color.slice(1) + '00'],
  ];
  const lut = new Float32Array(1024 * 3);
  for (let j = 1; j < stops.length; j++) {
    const [r0, a] = stops[j - 1],
      [r1, b] = stops[j];
    const lo = rgb(a),
      hi = rgb(b);
    for (let n = Math.ceil(r0 * r0 * 1024); n < r1 * r1 * 1024; n++) {
      const f = (Math.sqrt(n / 1024) - r0) / (r1 - r0);
      const energy = (lo[3] * (1 - f) + hi[3] * f) / 255;
      for (let k = 0; k < 3; k++) lut[3 * n + k] = energy * (lo[k] * (1 - f) + hi[k] * f);
    }
  }
  return lut;
});
let layer, image;
function light(x, y, radius, color, strength) {
  if (strength < 0.025) return;
  const lut = glow[color],
    data = image.data;
  const x0 = max(0, Math.floor(x - radius)),
    end = min(960, x + radius);
  const scale = 1024 / (radius * radius);
  strength = min(1, strength);
  for (let j = max(0, Math.floor(y - radius)); j < min(840, y + radius); j++) {
    const dy2 = (j + 0.5 - y) ** 2;
    let off = (j * 960 + x0) * 4;
    for (let i = x0; i < end; i++, off += 4) {
      const n = Math.floor(((i + 0.5 - x) ** 2 + dy2) * scale) * 3;
      if (n >= lut.length) continue;
      data[off] += lut[n] * strength;
      data[off + 1] += lut[n + 1] * strength;
      data[off + 2] += lut[n + 2] * strength;
    }
  }
}

// Under linear drag, distance from the launch velocity approaches a limit.
// Meanwhile the star is carried by wind and falls towards terminal velocity.
function position(s, t) {
  const d = 1 - exp(-s.drag * t);
  const fall = t - d / s.drag;
  const curl = (sin(s.phase + 7 * t) - sin(s.phase)) * s.curl * d;
  return [s.x + s.dx * d + s.wind * fall + curl, s.y + s.dy * d + s.gravity * fall + curl * 0.45];
}

const stars = [];
function star(start, x, y, angle, distance, color, life, size, trail, drag) {
  const s = {
    start,
    x,
    y,
    dx: cos(angle) * distance,
    dy: sin(angle) * distance,
    color,
    life,
    size,
    trail,
    drag,
    wind: 28 * random() - 7,
    gravity: 45 + random() * 52,
    phase: TAU * random(),
    curl: 3 * random(),
    flicker: 17 + 15 * random(),
    sparks: [],
  };
  // Shed short-lived hot particles from different points along the arc.
  for (let u = 0.08; u < trail * 1.6; u += 0.055 + 0.09 * random()) {
    const [px, py] = position(s, u);
    s.sparks.push([u, px, py, random() * 30 - 14, random() * 27, 0.2 + random() * 0.48]);
  }
  stars.push(s);
  return s;
}

const shells = [
  // Time, centre, radius, launch x, flight time, outer and inner colours.
  [3.5, 230, 310, 250, 112, 0.64, amber, red],
  [4.13, 720, 220, 220, 805, 0.71, gold, jade],
  [4.92, 480, 310, 345, 288, 0.68, gold, amber],
  [5.48, 136, 422, 145, 56, 0.48, rose, gold],
  [5.53, 820, 402, 157, 903, 0.5, rose, gold],
];
for (const [at, x, y, radius, , , outer, inner] of shells) {
  const finale = radius > 300,
    flank = radius < 170;
  // Vary apparent length by projecting the stars of a spherical shell.
  for (let i = 0; i < radius * 0.57; i++) {
    const core = i % 4 === 0;
    const a = i * 2.39996 + random() * 0.12;
    const r = radius * (core ? 0.46 : 1) * (0.9 + random() * 0.19) * Math.sqrt(1 - (random() * 0.96) ** 2);
    const dye = core ? inner : random() < 0.35 ? gold : outer;
    star(
      at + random() * 0.045 + (core ? 0.055 : 0),
      x,
      y,
      a,
      r,
      dye,
      (core ? 0.67 : flank ? 1.4 : 1.06) + random() * (flank ? 1.2 : 0.85),
      0.7 + random() * 0.8,
      core ? 0.21 : 0.22 + random() * 0.41,
      2.2 + random() * 1.3
    );
  }
  // Long grouped willow streamers. Some tips break into miniature bouquets.
  const branches = finale ? 23 : flank ? 8 : 14;
  for (let i = 0; i < branches; i++) {
    const a = (TAU * (i + 0.55 * random())) / branches;
    const head = star(at, x, y, a, radius * 1.045, gold, 1.6 + random() * 0.6, 1.65, 0.74, 2.25);
    for (let j = 0; j < (finale ? 3 : 1); j++) {
      star(
        at,
        x,
        y,
        a + random() * 0.066 - 0.033,
        radius * (0.76 + random() * 0.31),
        j === 0 ? amber : gold,
        0.83 + random() * 0.8,
        0.95,
        0.51,
        2.3
      );
    }
    if (i % 3 === 0) {
      const delay = 0.47 + random() * 0.3;
      const [px, py] = position(head, delay);
      for (let j = 0; j < 13; j++) {
        star(
          at + delay,
          px,
          py,
          random() * TAU,
          11 + random() * 32,
          j % 3 ? gold : outer,
          0.25 + random() * 0.43,
          0.8,
          0.09,
          5
        );
      }
    }
  }
}

module.exports = function fireworks(ctx, t) {
  if (t < 2.86 || t >= 8) return;
  layer ||= new ctx.canvas.constructor(960, 840).getContext('2d');
  image ||= layer.createImageData(960, 840);
  image.data.fill(0);
  ctx.save();
  const alpha = ctx.globalAlpha * (1 - ramp(7.55, 8, t));
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  function flare(x, y, r, c, strength) {
    if (strength < 0.025) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, cores[c]);
    g.addColorStop(0.15, colors[c] + 'b0');
    g.addColorStop(0.4, colors[c] + '2a');
    g.addColorStop(1, colors[c] + '00');
    ctx.fillStyle = g;
    ctx.globalAlpha = alpha * strength;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function line(x, y, x2, y2, width, color, strength) {
    if (strength < 0.025) return;
    ctx.globalAlpha = alpha * min(1, strength);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  for (const [at, x, y, r, from, flight, dye] of shells) {
    const age = t - at;
    if (age < -flight || age > 0.95) continue;
    const u = 1 + age / flight;
    let last;
    for (let i = 0; i < 55; i++) {
      const a = u - i * 0.012;
      if (a < 0 || a > 1) continue;
      const px = from + (x - from) * a + sin(a * Math.PI) * (x < from ? -20 : 20);
      const py = y + (795 - y) * (1 - a) ** 1.34;
      const fade = (1 - i / 55) ** 2;
      if (last) line(...last, px, py, 0.6 + 1.9 * fade, cores[amber], fade);
      light(px + sin(125 * a) * (i / 6), py, 12 * fade + 3, amber, fade * 0.84);
      if (!i) {
        light(px, py, 68, amber, 0.47);
        light(px, py, 38, gold, 1);
      }
      last = [px, py];
    }
    if (age < 0) continue;
    const flash = exp(-age * 12);
    flare(x, y, r * 1.58, dye, 0.65 * exp(-age * 3.9));
    flare(x, y, r * 0.69, amber, flash);
    flare(x, y, 0.4 * r, gold, flash);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + 0.09;
      const span = r * (i % 3 ? 0.17 : 0.56) * flash;
      line(x, y, x + cos(a) * span, y + sin(a) * span, 1.4, cores[gold], flash);
    }
  }

  for (const s of stars) {
    const age = t - s.start;
    if (age <= 0 || age >= s.life) continue;
    const [x, y] = position(s, age);
    const space = ramp(5.62, 6.03, t) * (1 - ramp(240, 330, abs(x - 480)));
    const intensity =
      (1 - space) * (1 - ramp(560, 632, y)) * (1 - ramp(0.55, 1, age / s.life)) * ramp(0, 0.082, age);
    if (intensity < 0.02 || x < -50 || x > 1010) continue;
    const pulse = (0.5 + 0.5 * sin(s.phase + age * s.flicker)) ** 5;
    const hot = intensity * (0.67 + 0.68 * pulse);
    const tail = min(age * 0.84, s.trail);
    let last = [x, y];
    for (let i = 1; i <= 4; i++) {
      const p = position(s, age - (tail * i) / 4);
      const fade = 1 - (i - 1) / 4;
      line(
        ...last,
        ...p,
        s.size * (0.6 + 0.8 * fade),
        colors[s.color],
        fade ** 2 * intensity * (0.93 - 0.55 * ramp(0.55, 1.3, age))
      );
      last = p;
    }
    light(x, y, s.size * (9 + 4 * pulse), s.color, hot);
    if (pulse > 0.73) light(x, y, 26 * s.size, s.color, pulse * intensity * 0.46);
    for (const [born, px, py, vx, vy, life] of s.sparks) {
      const dt = age - born;
      if (dt < 0 || dt > life) continue;
      const f = dt / life;
      light(
        px + dt * vx,
        py + dt * (vy + 36 * dt),
        5 + 2 * sin(dt * 35),
        s.color === jade ? jade : gold,
        (0.85 - 0.75 * f) * intensity
      );
    }
  }
  // Convert additive intensities to straight RGBA, retaining transparency.
  const pixels = image.data;
  for (let i = 0; i < pixels.length; i += 4) {
    const a = max(pixels[i], pixels[i + 1], pixels[i + 2]);
    if (!a) continue;
    pixels[i + 3] = a;
    pixels[i] *= 255 / a;
    pixels[i + 1] *= 255 / a;
    pixels[i + 2] *= 255 / a;
  }
  layer.putImageData(image, 0, 0);
  ctx.globalAlpha = alpha;
  ctx.drawImage(layer.canvas, 0, 0);
  ctx.restore();
};
