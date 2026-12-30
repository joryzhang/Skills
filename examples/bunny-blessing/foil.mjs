// Red velvet, pressed gold and individually timed calligraphy. All positions are
// in texture pixels. Static layers are cached once and playback never accumulates state.
const TAU = Math.PI * 2;
const { sin, cos, abs, max, min, exp, sqrt, hypot } = Math;
const clamp = (u) => min(1, max(0, u));
function smooth(a, b, t) {
  const f = clamp((t - a) / (b - a));
  return f * f * (3 - 2 * f);
}
function noise(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function surface(w, h, readback = false) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext('2d', { willReadFrequently: readback });
}
function stops(g, colors) {
  colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s));
  return g;
}
function linear(c, x, y, xx, yy, ...colors) {
  return stops(c.createLinearGradient(x, y, xx, yy), colors);
}
function radial(c, x, y, r, ...colors) {
  return stops(c.createRadialGradient(x, y, 0, x, y, r), colors);
}
function leaf(c, x, y, w, h) {
  return linear(
    c,
    x,
    y,
    x + w,
    y + h,
    '#b9510a',
    '#ffd889',
    '#fff4bf',
    '#ffbd42',
    '#c15c0d',
    '#ffdb7b',
    '#fff4c8',
    '#ee9524',
    '#9d390a'
  );
}
function paint(c, shape, fill, stroke, line = 1) {
  const path = typeof shape === 'string' ? new Path2D(shape) : shape;
  if (fill) {
    c.fillStyle = fill;
    c.fill(path);
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = line;
    c.stroke(path);
  }
}
function disk(c, x, y, r, fill, stroke, line) {
  const p = new Path2D();
  p.arc(x, y, r, 0, TAU);
  paint(c, p, fill, stroke, line);
}
function shadow(c, color, blur, y) {
  c.shadowColor = color;
  c.shadowBlur = blur;
  c.shadowOffsetY = y;
}
function glow(c, x, y, radius, color = '#ffcd62') {
  if (radius <= 0) return;
  const g = radial(c, x, y, radius, color, color + '52', color + '11', color + '00');
  c.fillStyle = g;
  c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
}
function star(c, x, y, r, angle = 0) {
  if (r < 0.4) return;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(r, r);
  glow(c, 0, 0, 1.8);
  paint(c, 'M0 -1Q.04 -.05 .83 0Q.04 .05 0 1Q-.04 .05 -.83 0Q-.04 -.05 0 -1', '#fffce3');
  c.restore();
}
// Each opaque/transparent run is a pair. Antialiased edge values stay literal.
function mask(char) {
  const [n, data] = masks[char];
  const c = surface(n, n),
    pixels = c.createImageData(n, n);
  const src = atob(data);
  for (let i = 0, p = 3; i < src.length; i++) {
    const alpha = src.charCodeAt(i);
    let count = alpha === 255 || alpha === 0 ? src.charCodeAt(++i) : 1;
    for (; count; count--, p += 4) pixels.data[p] = alpha;
  }
  c.putImageData(pixels, 0, 0);
  return c.canvas;
}
function pressed(c, char, x, y, d, color, rim, depth) {
  const a = mask(char),
    g = a.getContext('2d');
  g.globalCompositeOperation = 'source-in';
  const ink = (shade, dy) => {
    g.fillStyle = shade;
    g.fillRect(0, 0, a.width, a.height);
    c.drawImage(a, x - d / 2, y - d / 2 + dy, d, d);
  };
  c.save();
  shadow(c, '#560508a8', depth * 1.7, depth);
  ink(rim, depth);
  c.restore();
  ink(color(g, a.width), 0);
}
function blossom(c, x, y, r, turn, light = true) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(r, r);
  const petal = light
    ? linear(c, 0, -0.97, 0, -0.12, '#fff2b5', '#ffc962', '#e16a22')
    : linear(c, 0, -0.97, 0, -0.12, '#ffb276', '#ff6343', '#a00c18');
  for (let i = 0; i < 5; i++) {
    paint(
      c,
      'M0 0C-.17 -.02 -.55 -.26 -.46 -.68C-.392 -.98 -.18 -1.08 0 -.92C.19 -1.11 .49 -.91 .47 -.63C.45 -.27 .2 -.04 0 0Z',
      petal,
      '#fff0b4',
      0.028
    );
    paint(c, 'M0 0L-.04 -.68L.045 -.32Z', '#a71e1044');
    c.rotate(TAU / 5);
  }
  disk(c, 0, 0, 0.2, '#bc2912');
  for (let i = 0; i < 10; i++) {
    const a = (TAU * i) / 10,
      q = i % 2 ? 0.31 : 0.43;
    paint(c, 'M0 0L' + q * sin(a) + ' ' + q * cos(a), null, '#ffdb72', 0.027);
    disk(c, q * sin(a), q * cos(a), 0.048, '#fff7c3');
  }
  disk(c, 0, 0, 0.12, '#ffdb70');
  c.restore();
}
function makeCoin(back) {
  const c = surface(256, 256);
  c.translate(128, 128);
  const rim = leaf(c, -90, -102, 170, 208);
  disk(c, 0, 0, 115, rim, '#ad4906', 2);
  disk(c, 0, 0, 111, null, '#ffecad', 2);
  disk(c, 0, 0, 106, linear(c, -72, -83, 75, 87, '#e59623', '#9b3504', '#ffc961', '#bc4805'), rim, 3);
  // Coin edge with alternating paired petals, cut into a chased ring.
  for (let i = 0; i < 64; i++) {
    const a = (i * TAU) / 64;
    c.save();
    c.rotate(a);
    paint(c, 'M0 -104L2.6 -99L0 -94L-2.6 -99Z', i % 2 ? '#ffe78a' : '#ffbd40');
    c.restore();
  }
  disk(c, 0, 0, 94, rim, '#923907', 1.8);
  disk(
    c,
    0,
    0,
    89,
    linear(c, -44, -87, 44, 90, '#ffdf87', '#fff5b7', '#ffd962', '#ee9124', '#ffca51', '#fff0ac'),
    '#a95509',
    1.8
  );
  disk(c, 0, 0, 86, null, '#fff8cd', 2);
  const r = noise(3721);
  for (let i = 0; i < 4500; i++) {
    const a = TAU * r(),
      d = sqrt(r()) * 84;
    c.fillStyle = i % 2 ? '#fffdd340' : '#8c340816';
    c.fillRect(cos(a) * d, sin(a) * d, 1.5, 1);
  }
  if (back) {
    disk(c, 0, 0, 71, '#c20d13', rim, 4);
    blossom(c, 0, 0, 62, -0.1);
  } else {
    pressed(
      c,
      '开',
      0,
      -3,
      119,
      (g, d) => linear(g, 0, 0, d * 0.1, d, '#8c3006', '#9d3103', '#c95206', '#7a2203'),
      '#ffdf87',
      1.7
    );
  }
  return c.canvas;
}
function opening(c, t, assets) {
  const fall = smooth(0.32, 1.2, t),
    lift = smooth(0.06, 0.42, t);
  const y = 1146 + fall * 410 - lift * 55 + 8 * sin(Math.PI * smooth(0, 0.17, t));
  c.save();
  c.save();
  c.translate(0, 420 * fall);
  const seam = 'M-10 1034 Q480 1260 970 1034';
  const sat = linear(c, 0, 1053, 37, 1310, '#3e0409', '#83171b', '#af2420', '#701016', '#47040d');
  shadow(c, '#26000be0', 34, 1);
  paint(c, seam + ' V1300 H-10 Z', sat, leaf(c, 0, 1120, 960, 0), 5);
  shadow(c, '#0000', 0, 0);
  c.translate(0, 9);
  paint(c, seam, null, '#ffdfa2ad', 1.2);
  c.restore();
  const a = 1.85 * Math.PI * smooth(0.1, 0.87, t);
  const pulse = sin(Math.PI * smooth(0, 0.85, t)) ** 2;
  const size = 0.748 - 0.08 * sin(Math.PI * smooth(0, 0.16, t)) + 0.15 * pulse;
  const front = cos(a) >= 0,
    halfEdge = sin(a) * 10;
  const squeeze = max(0.012, abs(cos(a)));
  glow(c, 480, y, 145 + 128 * pulse, '#ffab25');
  if (pulse > 0.001) {
    c.save();
    c.translate(480, y);
    c.rotate(t * 0.25);
    for (let i = 0; i < 24; i++) {
      c.rotate(TAU / 24);
      c.globalAlpha = pulse * (i % 3 === 0 ? 0.28 : 0.14);
      c.fillStyle = linear(c, 0, 0, 0, -262, '#fff997', '#ffbf56', '#ffb03200');
      c.beginPath();
      c.moveTo(0, 20);
      c.lineTo(-9, -262);
      c.lineTo(10, -262);
      c.fill();
    }
    c.restore();
  }
  c.save();
  c.translate(480, y);
  c.scale(size, size);
  c.rotate(0.15 * sin(a) * pulse);
  c.save();
  shadow(c, '#690008bf', 23, 16);
  c.scale(squeeze + 0.09, 1);
  disk(c, 0, 0, 111, '#8a3b0b');
  c.restore();
  // Horizontal foreshortening plus a visible milled brass edge during the flip.
  const edge = linear(c, 0, -116, 0, 116, '#983701', '#ffdf68', '#ffffc3', '#c26a08', '#ffcd55', '#893206');
  for (let i = 0; i <= 12; i++) {
    c.save();
    c.translate(halfEdge * (i / 6 - 1), 0);
    c.scale(squeeze, 1);
    disk(c, 0, 0, 115, edge);
    c.restore();
  }
  c.translate(halfEdge, 0);
  c.scale(squeeze, 1);
  c.drawImage(front ? assets.face : assets.back, -128, -128);
  if (t > 0 && t < 0.6) {
    c.beginPath();
    c.arc(0, 0, 113, 0, TAU);
    c.clip();
    const q = -190 + 415 * smooth(0.04, 0.5, t);
    c.fillStyle = linear(c, q - 64, -26, q + 64, 26, '#fffade00', '#fff7c4ba', '#fffade00');
    c.fillRect(-120, -120, 240, 240);
  }
  c.restore();
  star(c, 480 - 71 * squeeze * size, y - 83 * size, 13 + pulse * 16, 0.23 + t);
  star(c, 480 + 79 * squeeze * size, y + 69 * size, 7 + pulse * 19, 0.2 - t * 0.8);
  const r = noise(722);
  for (let i = 0; i < 128; i++) {
    const angle = r() * TAU,
      u = (t - 0.11 - 0.23 * r()) / (0.57 + 0.37 * r());
    const speed = 93 + 308 * r(),
      rad = 1 + 3.8 * r() ** 3;
    if (u <= 0 || u >= 1) continue;
    const d = 102 + speed * (1 - (1 - u) ** 2);
    const x = 480 + cos(angle) * d,
      yy = 1146 + sin(angle) * d * 0.46 - 198 * u + 115 * u * u;
    c.globalAlpha = smooth(0, 0.12, u) * (1 - smooth(0.19, 1, u));
    if (i % 10 === 0) star(c, x, yy, rad * 3, angle + u);
    else {
      c.fillStyle = i % 3 === 0 ? '#ffbb47' : '#fff2a3';
      c.fillRect(x, yy, rad, rad);
    }
  }
  c.restore();
}
// Brush paths in the local 300 px glyph squares. The brush travels along each
// polyline in order. Nearest-stroke projection preserves the ragged ink edge.
const words = [
  [
    '喜',
    192,
    146,
    184,
    169,
    -0.046,
    12.22,
    0.59,
    [
      [80, 58, 134, 44, 202, 45],
      [140, 7, 141, 40, 126, 86],
      [107, 89, 145, 78, 178, 80],
      [103, 116, 116, 152],
      [106, 119, 152, 103, 187, 109, 159, 143],
      [117, 147, 164, 138],
      [90, 165, 110, 216],
      [190, 153, 138, 217],
      [20, 200, 88, 177, 162, 173, 231, 169, 276, 174],
      [94, 239, 115, 283],
      [100, 237, 141, 222, 185, 223, 205, 227, 174, 264],
      [111, 287, 156, 272, 187, 277],
    ],
  ],
  [
    '乐',
    380,
    149,
    216,
    168,
    0.025,
    12.71,
    0.44,
    [
      [165, 8, 150, 29, 88, 61],
      [89, 65, 91, 94, 77, 151, 99, 140, 164, 125, 218, 122],
      [146, 69, 153, 122, 151, 235, 136, 278, 85, 249],
      [92, 175, 64, 222],
      [184, 181, 227, 205, 238, 228],
    ],
  ],
  [
    '常',
    567,
    146,
    214,
    172,
    -0.042,
    13.08,
    0.61,
    [
      [93, 37, 109, 61],
      [130, 6, 138, 28, 130, 87],
      [190, 14, 151, 59],
      [72, 86, 52, 127],
      [69, 91, 129, 73, 198, 77, 244, 94, 201, 112],
      [105, 113, 115, 153],
      [105, 114, 138, 101, 172, 106, 159, 143],
      [115, 151, 163, 144],
      [74, 181, 90, 234],
      [81, 188, 136, 174, 193, 179, 210, 193, 193, 235, 179, 241, 157, 221],
      [134, 154, 138, 198, 132, 281],
    ],
  ],
  [
    '在',
    759,
    147,
    187,
    167,
    0.032,
    13.58,
    0.49,
    [
      [76, 78, 118, 69, 193, 62, 232, 70],
      [137, 7, 151, 22, 133, 73, 97, 139, 26, 216],
      [106, 152, 111, 164, 101, 220, 100, 292],
      [148, 176, 184, 161, 219, 163],
      [172, 106, 186, 117, 185, 170, 178, 230],
      [107, 246, 174, 234, 260, 240],
    ],
  ],
];
function strokeClock(paths) {
  let length = 0;
  const lines = [];
  for (const xy of paths) {
    for (let i = 2; i < xy.length; i += 2) {
      const x = xy[i - 2],
        y = xy[i - 1],
        dx = xy[i] - x,
        dy = xy[i + 1] - y,
        d = hypot(dx, dy);
      lines.push({ x, y, dx, dy, d, at: length });
      length += d;
    }
    length += 10;
  }
  return (x, y) => {
    let nearest = Infinity,
      offset = 0,
      first = Infinity;
    for (const line of lines) {
      const xx = x - line.x,
        yy = y - line.y;
      const u = clamp((xx * line.dx + yy * line.dy) / (line.d * line.d));
      const dist = (xx - u * line.dx) ** 2 + (yy - u * line.dy) ** 2;
      // A crossing stroke lays down its full width before the next one starts.
      if (dist < 105) first = min(first, line.at + u * line.d + 0.65 * sqrt(dist));
      if (dist < nearest) {
        nearest = dist;
        offset = line.at + u * line.d;
      }
    }
    return min(first, offset + 0.65 * sqrt(nearest)) / length;
  };
}
function makeTitle() {
  const w = 960,
    h = 266,
    c = surface(w, h, true),
    rand = noise(617);
  const guide = words.map(([char, x, y, sw, sh, angle, start, duration, paths]) => {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.drawImage(mask(char), -sw / 2, -sh / 2, sw, sh);
    c.restore();
    return { x, y, sw, sh, angle, start, duration, clock: strokeClock(paths) };
  });
  const base = c.getImageData(0, 0, w, h).data,
    layer = c.createImageData(w, h);
  const times = new Float32Array(w * h),
    ink = [],
    sparks = [];
  const finish = linear(
    c,
    0,
    51,
    13,
    240,
    '#ffaf35',
    '#fff5ae',
    '#ffdb69',
    '#ffb33a',
    '#fff3a0',
    '#f89621',
    '#ffe490'
  );
  c.fillStyle = finish;
  c.fillRect(0, 0, w, h);
  const color = c.getImageData(0, 0, w, h).data;
  for (let i = 0; i < w * h; i++) {
    const p = 4 * i,
      alpha = base[p + 3];
    if (!alpha) continue;
    const x = i % w,
      y = (i / w) | 0,
      g = guide[x < 287 ? 0 : x < 472 ? 1 : x < 663 ? 2 : 3];
    const dx = x - g.x,
      dy = y - g.y;
    const u = 150 + (300 * (cos(g.angle) * dx + sin(g.angle) * dy)) / g.sw;
    const v = 150 + (300 * (cos(g.angle) * dy - sin(g.angle) * dx)) / g.sh;
    times[i] = g.start + g.duration * g.clock(u, v) + rand() * 0.009;
    ink.push(i);
    const rim = (base[p + 4 * w + 3] - base[p - 4 * w + 3]) / 255;
    const grain = (rand() - 0.5) * 28 + (rand() > 0.955 ? 53 : 0);
    color[p] += grain + rim * 73;
    color[p + 1] += grain + rim * 83;
    color[p + 2] += grain + rim * 68;
    color[p + 3] = alpha;
    if (alpha > 145 && rand() < 0.016) {
      sparks.push({
        x,
        y,
        born: times[i],
        angle: rand() * TAU,
        speed: 14 + 44 * rand(),
        d: 0.19 + rand() * 0.26,
        r: 0.8 + 2.4 * rand() ** 4,
      });
    }
  }
  return { c, layer, ink, times, color, sparks };
}
function drawTitle(c, t, data) {
  const { layer, times, color } = data,
    pixels = layer.data;
  const sweep = -95 + 1190 * smooth(14.6, 15.78, t);
  for (const i of data.ink) {
    const age = t - times[i],
      j = i * 4;
    if (age <= 0) {
      pixels[j + 3] = 0;
      continue;
    }
    const x = i % 960,
      y = (i / 960) | 0;
    const shine = abs(x + 0.4 * (y - 146) - sweep);
    const flash = max(0, 1 - age * 8) ** 2 + max(0, 1 - shine / 82) ** 2;
    pixels[j] = color[j] + 68 * flash;
    pixels[j + 1] = color[j + 1] + 101 * flash;
    pixels[j + 2] = color[j + 2] + 169 * flash;
    pixels[j + 3] = color[j + 3] * smooth(0, 0.037, age);
  }
  data.c.putImageData(layer, 0, 0);
  c.save();
  shadow(c, '#630208c9', 9, 5);
  c.drawImage(data.c.canvas, 0, 0);
  c.restore();
  c.save();
  for (const p of data.sparks) {
    const u = (t - p.born) / p.d;
    if (u <= -0.13 || u >= 1) continue;
    const dist = (1 - (1 - u) ** 2) * p.speed;
    const x = p.x + cos(p.angle) * dist,
      y = p.y + sin(p.angle) * dist * 0.45 - 32 * u;
    c.globalAlpha = smooth(-0.13, 0.06, u) * (1 - smooth(0.16, 1, u));
    c.fillStyle = p.r > 1.5 ? '#fffaca' : '#ffd569';
    c.fillRect(x, y, p.r, p.r);
  }
  c.restore();
  for (const [x, y] of [
    [168, 92],
    [228, 157],
    [388, 133],
    [538, 118],
    [574, 164],
    [798, 100],
    [747, 192],
  ]) {
    star(c, x, y, 21 * exp(-((x + 0.4 * (y - 146) - sweep) ** 2) / 1760), 0.2);
  }
}
function makeSeal() {
  const c = surface(128, 128);
  disk(c, 64, 64, 61, '#ff4326', '#ffcf69', 4);
  disk(c, 64, 64, 55, null, '#ffefaa', 2);
  pressed(c, '福', 64, 64, 84, () => '#fff0ac', '#af0b08', 2);
  return c.canvas;
}
function printSeal(c, t, seal) {
  const u = t - 14.4,
    arrival = smooth(-0.22, 0, u);
  if (!arrival) return;
  const size = 53 + 86 * (1 - arrival) + (u > 0 ? 10 * sin(42 * u) * exp(-16 * u) : 0);
  c.save();
  c.translate(876 + 18 * (1 - arrival), 203);
  c.rotate(-0.15 - 0.3 * (1 - arrival));
  c.globalAlpha = arrival;
  c.drawImage(seal, -size / 2, -size / 2, size, size);
  if (u >= 0 && u < 0.4) {
    const rand = noise(953),
      fade = (1 - u / 0.4) ** 2;
    c.globalAlpha = fade * 0.78;
    glow(c, 0, 0, 86);
    disk(c, 0, 0, 26 + 44 * (1 - fade), null, '#ffdb6a', 1.45);
    c.globalAlpha = fade;
    for (let i = 0; i < 44; i++) {
      const a = TAU * rand(),
        r = 21 + (1 - fade) * (21 + 69 * rand()),
        s = 1 + 2.7 * rand();
      c.fillStyle = i % 2 ? '#fff29e' : '#ffac2f';
      c.fillRect(cos(a) * r, sin(a) * r, s, s);
    }
  }
  c.restore();
}

export function foil() {
  const assets = { face: makeCoin(false), back: makeCoin(true) };
  const scroll = surface(960, 266);
  const title = makeTitle(),
    seal = makeSeal();
  function overlay(ctx, t) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, 960, 1280);
    if (t >= 0 && t < 1.32) opening(ctx, t, assets);
    if (t > 12.22) {
      scroll.clearRect(0, 0, 960, 266);
      drawTitle(scroll, t, title);
      // Put the greeting beside the upright ear, never over the fur.
      const boundaries = [0, 287, 472, 663, 960];
      const x = 844;
      for (const [i, word] of words.entries()) {
        const left = boundaries[i],
          width = boundaries[i + 1] - left,
          scale = 0.443;
        ctx.drawImage(
          scroll.canvas,
          left,
          0,
          width,
          266,
          x + (left - word[1]) * scale,
          44 + 86 * i,
          width * scale,
          266 * scale
        );
      }
      ctx.translate(x, 422);
      ctx.scale(0.76, 0.76);
      ctx.translate(-876, -203);
      printSeal(ctx, t, seal);
    }
    ctx.restore();
  }
  return overlay;
}

// Brush silhouettes rasterized from Ma Shan Zheng (SIL OFL 1.1).
const masks = {
  喜: [
    300,
    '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',
  ],
  乐: [
    300,
    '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',
  ],
  常: [
    300,
    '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',
  ],
  在: [
    300,
    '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',
  ],
  福: [
    400,
    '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',
  ],
  开: [
    300,
    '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',
  ],
};
