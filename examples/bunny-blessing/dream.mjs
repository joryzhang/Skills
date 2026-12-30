// Velvet, gold thread and moonlight. All motion is sampled from the scene clock.
const { PI, sin, cos, exp, abs, max, min, sqrt, floor } = Math;
const W = 960,
  H = 1280,
  horizon = 840,
  TAU = PI * 2;
function seeded(n) {
  return () => (n = (1664525 * n + 1013904223) >>> 0) / 4294967296;
}
const clamp = (x) => max(0, min(1, x));
function ease(u) {
  const x = clamp(u);
  return x * x * (3 - 2 * x);
}
function surface(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  if (draw) draw(canvas.getContext('2d'), w, h);
  return canvas;
}
function gradient(g, colors) {
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
function glow(...colors) {
  return surface(96, 96, (c) => {
    c.fillStyle = gradient(c.createRadialGradient(48, 48, 0, 48, 48, 48), colors);
    c.fillRect(0, 0, 96, 96);
  });
}
function dab(c, brush, x, y, w, h, alpha) {
  if (alpha <= 0.005) return;
  c.globalAlpha = min(1, alpha);
  c.drawImage(brush, x - w, y - h, 2 * w, 2 * h);
}
function noiseField(r) {
  const values = Float32Array.from({ length: 65536 }, () => r() - 0.5);
  const at = (x, y) => values[(x & 255) + ((y & 255) << 8)];
  return (x, y) => {
    const ix = floor(x),
      iy = floor(y),
      fx = ease(x - ix),
      fy = ease(y - iy);
    const a = at(ix, iy) * (1 - fx) + at(ix + 1, iy) * fx;
    const b = at(ix, iy + 1) * (1 - fx) + at(ix + 1, iy + 1) * fx;
    return a * (1 - fy) + b * fy;
  };
}

// A gilded moon seen through thin clouds, softly eroded at the lower rim.
function moon(c, w, h) {
  const rand = seeded(4722),
    noise = noiseField(rand);
  const img = c.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const a = (x - w * 0.5) / (w * 0.472),
        b = (y - h * 0.5) / (h * 0.472);
      const d = sqrt(a * a + b * b);
      if (d > 1.03) continue;
      const cloud =
        noise(a * 2.3, b * 3.7) +
        0.49 * noise(a * 6, b * 9) +
        0.34 * noise(a * 15, b * 28) +
        0.22 * noise(a * 42, b * 46) +
        0.08 * noise(a * 106, b * 101);
      const fog = noise(a * 1.8, b * 13) + 0.45 * noise(a * 4, b * 21);
      const v = clamp(0.53 - 0.38 * b - 0.26 * a + 0.28 * cloud + 0.08 * rand() + 0.1 * fog);
      const edge = exp(-((d - 0.978) ** 2) * 1500);
      const i = (x + y * w) * 4;
      img.data[i] = 179 + 95 * v + 32 * edge;
      img.data[i + 1] = 67 + 115 * v + 34 * edge;
      img.data[i + 2] = 24 + 82 * v + 23 * edge;
      img.data[i + 3] = 232 * ease((1.017 - d) * 18) * clamp(0.97 - 0.23 * b + 0.24 * fog);
    }
  c.putImageData(img, 0, 0);
}

// A low-frequency field for the pile of the velvet. Shift the curved folds and
// their grazing highlights independently so it breathes as the camera moves.
function velvet() {
  const w = 148,
    h = 130;
  const canvas = surface(w, h),
    ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h),
    p = img.data;
  const warp = new Float32Array(w * h),
    light = new Float32Array(w * h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const u = i / w,
        v = j / h;
      warp[i + j * w] = 0.59 * cos(u * 3.6 + v * 6) + 0.29 * sin(5 * u - 7 * v) + 0.11 * sin(8 * u + 12 * v);
      light[i + j * w] = 0.32 + 0.68 * (0.48 + 0.52 * cos((u - 0.54) * 6.1)) * (0.57 + 0.43 * sin(3.87 * v));
    }
  return (c, t, pan) => {
    const time = t * 0.31;
    for (let j = 0, k = 0; j < h; j++) {
      const v = j / h;
      const fold = 5.9 * v + 2 * sin(3.8 * v + time * 0.76) + pan * 4.65;
      const bend = 0.65 + 0.32 * sin(6.3 * v + time);
      const ground = v ** 4;
      for (let i = 0; i < w; i++, k++) {
        const x = i / w;
        const a = 11.7 * x + fold + 2.93 * warp[k];
        const b = a + bend * sin(0.8 * a - time) + 0.31 * sin(a * 1.68 + 2.5 * v);
        const facing = 0.5 + 0.5 * sin(b);
        const nap = 0.5 + 0.5 * sin(b * 1.84 + 0.67 * time + 0.48 * sin(3.2 * b));
        const highlight = 0.5 + 0.5 * cos(b * 2.26 - 1.5 - warp[k]);
        const hh = highlight * highlight,
          rim = hh * hh * hh * hh;
        const shade = (0.21 + 0.79 * facing) * (0.28 + 0.43 * nap + 0.78 * rim);
        const q = 4 * k,
          lit = (0.53 + 0.47 * light[k]) * shade * (1 - 0.62 * v * v);
        p[q] = 16 + 19 * light[k] + 80 * lit + 83 * ground;
        p[q + 1] = 2 + 1.5 * light[k] + 8.2 * lit + 20 * ground;
        p[q + 2] = 8 + 3 * light[k] + 7 * lit + 10 * ground;
        p[q + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    c.drawImage(canvas, 0, 0, W, horizon + 2);
  };
}

// Each silk edge has a translucent body, then a loose bundle of filaments.
// The half-hidden layers travel at different speeds to convey depth.
const travel = [475, 915, 1370, 2120];
function ridge(c, t, level, shine) {
  const width = W + Math.ceil(travel[level] / 6) * 6;
  const step = 6,
    count = width / step + 1;
  const root = [605, 688, 768, 1214][level];
  const hem = level === 3;
  const phase = 2.32 * level;
  const py = new Float32Array(count),
    twist = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const x = i * step;
    const a = x * 0.0061 + phase + t * 0.21;
    const k = 0.44 * sin(0.004 * x - t * 0.38) + 0.12 * cos(0.011 * x + t * 0.31);
    py[i] =
      root +
      (hem ? 84 : 46 - level * 6) * sin(a + k) +
      23 * sin(1.63 * a - 0.62 * t) +
      15 * cos(0.0145 * x + phase + 0.29 * t) +
      (hem ? 35 * cos((i / count - 0.5) * PI * 2) : 0);
    twist[i] = sin(a * 1.26 + k * 2.5 - t * 0.81);
  }
  const bottom = hem ? H : horizon;
  const fill = c.createLinearGradient(0, root - 71, 0, bottom);
  c.fillStyle = gradient(
    fill,
    [
      ['#6e1422aa', '#5a091a80', '#27041150'],
      ['#701121e8', '#430817ca', '#20051286'],
      ['#590412e6', '#3e0311dd', '#17040e'],
      ['#6f0a16c9', '#38030bf7', '#170008'],
    ][level]
  );
  c.globalAlpha = 1;
  c.beginPath();
  c.moveTo(0, bottom);
  for (let i = 0; i < count; i++) c.lineTo(i * step, py[i]);
  c.lineTo(width, bottom);
  c.fill();
  c.save();
  c.globalCompositeOperation = 'lighter';
  // Fine threads fan apart at the crests, then cross back into the seam.
  const color = c.createLinearGradient(0, 0, width, 0);
  c.strokeStyle = gradient(color, [
    '#ffb65a',
    '#9e4d1f',
    '#ffd27c',
    '#b74518',
    '#ffbd68',
    '#894414',
    '#ffec9c',
    '#cd6016',
    '#ffcf8a',
  ]);
  for (let k = -2; k <= 16; k++) {
    c.globalAlpha = (level === 0 ? 0.55 : 1) * (k === 0 ? 0.69 : 0.27 / (1 + abs(k) * 0.26));
    c.lineWidth = k === 0 ? 1.1 : 0.62;
    c.beginPath();
    for (let i = 0; i < count; i++) {
      const y = py[i] + k * (1.4 + 2.05 * twist[i]) + 0.034 * k * k * sin(i * 0.048 + phase + t * 0.57);
      c.lineTo(i * step, y);
    }
    c.stroke();
  }
  const rand = seeded(1179 + level);

  for (let k = 0; k < width * 0.3; k++) {
    const x = rand() * width,
      p = x / step,
      i = p | 0;
    const f = (rand() - 0.5) * rand();
    const y = py[i] + (py[i + 1] - py[i]) * (p - i) + f * (6 + 17 * abs(twist[i]));
    const ray = (0.5 + 0.5 * cos(p * 0.089 + phase + t * 0.87)) ** 3;
    const intensity = rand() * (0.2 + 0.74 * ray) * (level === 0 ? 0.5 : 1);
    c.globalAlpha = intensity;
    c.fillStyle = '#ffc564';
    const size = 0.44 + 1.25 * rand() ** 3;
    c.fillRect(x, y, size, size);
    if (intensity > 0.7 && size > 1) dab(c, shine, x, y, 13, 6, intensity * 0.39);
  }
  c.restore();
}

function water(c, t, pan, mx, reflection, shine) {
  c.save();
  c.translate(0, horizon);
  const height = H - horizon;
  c.fillStyle = gradient(c.createLinearGradient(0, 0, 0, height), [
    '#701d18',
    '#450813',
    '#350513',
    '#240310',
    '#12030a',
  ]);
  c.fillRect(0, 0, W, height);
  c.drawImage(reflection, 0, 7, 474, 178, mx - 474, 0, 948, 355);
  c.globalCompositeOperation = 'lighter';
  const rand = seeded(2641);
  for (let i = 0; i < 410; i++) {
    const z = rand() ** 1.8,
      y = z * height;
    const wave = sin(y * 0.091 + t * 1.49) + 0.59 * cos(y * 0.142 - t * 0.76);
    const phase = y * 2.1 + rand() * TAU;
    const flicker = 0.5 + 0.5 * sin(phase + t * (1.92 + z));
    const x = mx + (rand() + rand() - 1) * (143 + 214 * z) + 23 * wave * z;
    const a = (0.1 + 0.9 * rand() ** 2) * (0.17 + 0.83 * flicker ** 2) * (0.9 - 0.72 * z);
    const w = (1 + z * 7) * (2 + 13 * rand() ** 3);
    c.fillStyle = i % 5 ? '#ff8329' : '#ffcd74';
    c.globalAlpha = a * 0.85;
    c.fillRect(x - w * 0.5, y + wave * z, w, 0.48 + rand() * (0.55 + z));
    if (a > 0.38) dab(c, shine, x, y, w * 1.3 + 3, 3 + z * 2, a * 0.31);
  }
  for (let j = 0; j < 92; j++) {
    const y = height * rand() ** 1.5;
    const x = rand() * 1300 - 164;
    const a = sin(0.012 * x + y * 1.559 - t * 0.82 + pan * 12);
    const l = 42 + 140 * rand();
    c.globalAlpha = 0.038 + 0.072 * a * a;
    c.fillStyle = '#ea3d17';
    c.fillRect(x - 38 * a, y, l, 0.8 + 1.3 * rand());
  }
  c.restore();
}

export function dream() {
  const cloth = velvet();
  const orb = surface(296, 296, moon);
  const warm = glow('#ff9d43', '#ff78298c', '#f85a194a', '#d9361312', '#e8300d00');
  const shine = glow('#ffefac', '#ffae4297', '#ff962c32', '#ff782812', '#ff632500');
  const reflection = surface(474, 185, (c) => {
    c.scale(0.5, 0.5);
    c.globalCompositeOperation = 'lighter';
    dab(c, warm, 474, 67, 362, 300, 0.23);
    dab(c, warm, 474, 28, 173, 216, 0.28);
    dab(c, shine, 474, 18, 474, 14, 0.29);
  });
  const lens = glow('#ffd98a', '#ffa344da', '#ff983da9', '#ff8d329d', '#ff851f00');
  const vignette = surface(480, 640, (c) => {
    c.fillStyle = gradient(c.createRadialGradient(240, 290, 115, 240, 290, 422), [
      '#10000d00',
      '#13000d09',
      '#16010d3a',
      '#09000ba5',
    ]);
    c.fillRect(0, 0, 480, 640);
  });
  const fuzz = surface(256, 256, (c, w, h) => {
    const rand = seeded(889),
      img = c.createImageData(w, h);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = rand() + rand() - 1;
      img.data[i] = n > 0 ? 255 : 10;
      img.data[i + 1] = n > 0 ? 140 : 2;
      img.data[i + 2] = n > 0 ? 85 : 0;
      img.data[i + 3] = abs(n) * 9;
    }
    c.putImageData(img, 0, 0);
  });
  const rand = seeded(734);
  const dust = Array.from({ length: 179 }, (_, i) => ({
    x: rand() * 1360,
    y: 125 + rand() * 713,
    d: rand(),
    a: rand() * TAU,
    b: rand() * TAU,
    size: i < 38 ? 3 + rand() ** 2 * 21 : 0.53 + 1.11 * rand() ** 2,
    soft: i < 38,
  }));
  const finish = surface(W, H, (c) => {
    c.drawImage(vignette, 0, 0, W, H);
    c.fillStyle = c.createPattern(fuzz, 'repeat');
    c.fillRect(0, 0, W, H);
  });
  // Bake four long independent silk strips. The camera sees a narrow window
  // in each, with the nearest fold moving the furthest.
  const ridges = travel.map((distance, i) => {
    const base = i === 3 ? H : horizon,
      h = [378, 281, 183, 245][i];
    const strip = surface(W + distance, h, (c) => {
      c.translate(0, h - base);
      ridge(c, 3.1, i, shine);
    });
    return (c, t, pan) => {
      const breath = 1 + 0.052 * sin(0.87 * t + i * 1.52);
      c.drawImage(strip, distance * pan, 0, W, h, 0, base - h * breath, W, h * breath);
    };
  });
  return function draw(c, t) {
    c.save();
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    // Accelerate into the lateral track. Ease to rest at the final landing.
    const q = clamp((t - 4) / 7),
      a = 0.146;
    const pan =
      (q < a ? (q * q) / (2 * a) : q > 1 - a ? 1 - a - (1 - q) ** 2 / (2 * a) : q - a * 0.5) / (1 - a);
    const mx = 688 - pan * 278,
      my = 229 + cos(t * 0.42) * 7;
    cloth(c, t, pan);
    dab(c, warm, mx, my, 387, 392, 0.3);
    dab(c, shine, mx, my, 221, 196, 0.12);
    c.globalCompositeOperation = 'source-over';
    dab(c, orb, mx, my, 118, 118, 0.83);
    c.globalAlpha = 1;
    for (let i = 0; i < 3; i++) ridges[i](c, t, pan);
    water(c, t, pan, mx, reflection, shine);
    ridges[3](c, t, pan);
    c.globalCompositeOperation = 'lighter';
    for (const s of dust) {
      const x = ((s.x + 5440 - pan * (391 + s.d ** 2 * 1573) + 22 * sin(s.a + t * 0.54)) % 1360) - 200;
      if (x < -60 || x > 1020) continue;
      const y = s.y - 28 * cos(s.b + t * (0.24 + 0.53 * s.d)) - 6.4 * (t - 7) * s.d;
      const pulse = (0.5 + 0.5 * sin(s.b + t * (0.67 + 1.41 * s.d))) ** 3;
      const brightness = (0.21 + 0.76 * pulse) * (0.45 + 0.55 * s.d);
      if (s.soft) {
        dab(c, warm, x, y, s.size * 4.9, s.size * 4.9, 0.22 * brightness);
        dab(c, lens, x, y, s.size, 0.94 * s.size, 0.34 * brightness);
      } else {
        c.globalAlpha = brightness;
        c.fillStyle = '#ffd180';
        c.beginPath();
        c.arc(x, y, s.size, 0, TAU);
        c.fill();
        if (brightness > 0.34) dab(c, shine, x, y, 11 * s.size, 11 * s.size, 0.48 * brightness);
      }
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    c.drawImage(finish, 0, 0);
    c.restore();
  };
}
