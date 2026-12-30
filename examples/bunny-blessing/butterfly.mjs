// Four articulated wings. Design coordinates are measured on the open insect,
// facing up, with the thorax at (0,0) and 800 units from wingtip to wingtip.
const { PI, sin, cos, abs, max, min, pow, hypot } = Math;
const tau = PI * 2;
function noise(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function tile(x, y, w, h, scale = 2) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w * scale);
  canvas.height = Math.ceil(h * scale);
  const c = canvas.getContext('2d');
  c.setTransform(
    canvas.width / w,
    0,
    0,
    canvas.height / h,
    (-x * canvas.width) / w,
    (-y * canvas.height) / h
  );
  c.lineCap = 'round';
  c.lineJoin = 'round';
  return { c, canvas, x, y, w, h };
}
// Downsample before rotating. This keeps subpixel threads visible in long shots
// without flicker as the wings pass through an edge-on pose.
function mipmaps(art) {
  const levels = [art];
  for (let i = 1; i < 5; i++) {
    const prev = levels[i - 1],
      next = tile(art.x, art.y, art.w, art.h, 2 ** (1 - i));
    next.c.imageSmoothingQuality = 'high';
    blit(next.c, prev);
    levels.push(next);
  }
  return levels;
}
function blit(c, art) {
  c.drawImage(art.canvas, art.x, art.y, art.w, art.h);
}
function shades(g, colors) {
  colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s));
  return g;
}
const linear = (c, x, y, X, Y, ...colors) => shades(c.createLinearGradient(x, y, X, Y), colors);
const halo = (c, x, y, r, ...colors) => shades(c.createRadialGradient(x, y, 0, x, y, r), colors);
function wire(c, path, w, ink) {
  c.lineWidth = w;
  c.strokeStyle = ink;
  c.stroke(path);
}
function oval(c, x, y, w, h, color, turn = 0) {
  c.beginPath();
  c.ellipse(x, y, w, h, turn, 0, tau);
  c.fillStyle = color;
  c.fill();
}
function jewel(c, x, y, r, shade = '#c96617') {
  const g = halo(c, x - r * 0.29, y - r * 0.42, r * 1.55, '#fffdeb', '#ffe59d', shade, '#6c2b0a', '#ffc66c');
  oval(c, x, y, r, r, g);
  if (r > 1.8) oval(c, x - 0.33 * r, y - 0.37 * r, r * 0.27, r * 0.18, '#ffffe5', -0.55);
}
function gold(c, x, y, X, Y) {
  return linear(
    c,
    x,
    y,
    X,
    Y,
    '#bb641d',
    '#fff4bf',
    '#fbb151',
    '#ca6b19',
    '#ffe18b',
    '#fffee5',
    '#ffc162',
    '#984610',
    '#ed9738',
    '#fff9ce',
    '#f6b641',
    '#c06010'
  );
}
// Each raised wire has a dark lip, a warm reflection, and a hairline catchlight.
function engrave(c, path, w, metal) {
  if (typeof path === 'string') path = new Path2D(path);
  wire(c, path, w * 1.38, '#64210ab0');
  wire(c, path, w * 1.14, '#e5993b');
  wire(c, path, w, metal);
  c.save();
  c.translate(-w * 0.14, -w * 0.24);
  wire(c, path, w * 0.19, '#fff9d8d8');
  c.restore();
}
const fore = {
  top: -347,
  bottom: 67,
  edge: 'M7 -13C73 -118 164 -218 290 -295C342 -327 377 -339 392 -304C404 -276 394 -242 389 -228C391 -201 387 -178 375 -157C381 -134 372 -106 358 -93C365 -65 342 -35 322 -32C315 -13 304 0 279 4C254 27 214 35 184 29C134 43 59 28 9 10Z',
  veins: [
    'M9 -10C92 -119 202 -244 336 -299Q368 -313 390 -285',
    'M7 -8Q82 -99 154 -140C191 -163 235 -165 241 -133C233 -95 169 -64 131 -53Q66 -33 7 3',
    'M99 -95Q153 -164 228 -200C265 -219 323 -231 355 -280L369 -320',
    'M169 -163Q188 -217 260 -255Q337 -289 352 -316',
    'M232 -149C279 -181 341 -173 389 -228',
    'M240 -128C279 -134 327 -132 375 -157',
    'M222 -103C273 -109 330 -80 358 -93',
    'M177 -71C210 -57 246 -62 272 -52Q293 -42 322 -32',
    'M11 5C64 -13 119 -45 165 -31Q218 -29 279 4',
    'M13 9Q57 -3 107 4Q153 10 185 29',
  ],
  traces: [
    'M53 -49Q145 -123 177 -144Q206 -157 225 -140Q245 -117 178 -81Q95 -57 53 -31',
    'M73 -47Q189 -153 212 -134Q228 -118 174 -95Q127 -78 73 -47Z',
    'M73 -43C111 -62 181 -119 200 -121C211 -122 194 -110 180 -105Z',
    'M16 -3C69 -34 136 -57 184 -59Q207 -55 243 -54M78 -31Q130 -42 182 -36',
    'M45 6Q109 21 160 19M46 -2Q124 -26 143 -14L211 22',
    'M161 -59Q192 -49 215 -34C223 -15 248 -11 249 15M173 -55Q192 -50 208 -33',
    'M195 -77C238 -99 242 -71 270 -78Q282 -79 297 -64Q318 -49 337 -40',
    'M199 -77C234 -65 248 -56 266 -62Q284 -65 292 -51',
    'M245 -122Q222 -98 272 -101Q309 -102 320 -126M283 -99Q299 -118 337 -105Q358 -100 369 -124',
    'M244 -141Q286 -142 305 -170M256 -137Q292 -134 323 -155Q339 -172 369 -161',
    'M211 -160C203 -185 276 -191 266 -167L243 -151M242 -168Q229 -170 229 -155',
    'M187 -161Q210 -188 239 -192C294 -195 296 -233 331 -222Q350 -213 376 -252',
    'M205 -205Q230 -215 245 -242M215 -210Q271 -216 288 -254Q314 -260 336 -290',
    'M298 -221Q330 -264 347 -256Q372 -244 380 -273M319 -236L307 -253',
    'M274 -180Q316 -202 345 -202Q369 -204 386 -224',
    'M271 -169C292 -172 328 -187 306 -209M173 -167L155 -142M138 -143L112 -100',
    'M66 -75Q117 -137 175 -190Q215 -227 270 -250',
    'M81 -30Q117 -32 154 -42M89 1Q109 -11 138 -5L168 13',
  ],
  // Small openwork cells just inside the scalloped rim, measured tip to root.
  rim: [
    [346, -304, 36, 12, -0.6],
    [376, -278, 44, 14, -1.75],
    [375, -226, 45, 15, -1.36],
    [363, -180, 41, 13, -1.25],
    [359, -139, 38, 14, -1.41],
    [342, -100, 35, 13, -1.07],
    [326, -65, 35, 14, -0.65],
    [296, -33, 33, 13, -0.45],
    [263, -14, 36, 12, -0.2],
    [224, 6, 34, 12, -0.18],
    [182, 13, 34, 9, 0.06],
  ],
  beads: [
    [169, -163],
    [232, -149],
    [222, -103],
    [177, -71],
    [109, 4],
    [237, -131],
    [270, -78],
    [301, -178],
    [345, -202],
    [274, -51],
    [157, -141],
  ],
  points: [
    [342, -312],
    [385, -213],
    [240, -135],
    [174, -73],
    [279, 4],
    [82, -54],
    [364, -148],
  ],
};
const hind = {
  top: -44,
  bottom: 299,
  edge: 'M6 0C69 -11 263 -39 293 30Q330 43 323 91C347 131 317 164 301 168C312 201 276 228 250 224C243 254 209 267 182 255C150 278 119 272 103 249C74 239 62 215 64 191C40 170 40 133 37 105Q24 62 6 25Z',
  veins: [
    'M8 9Q116 -17 192 12Q238 23 294 31',
    'M8 7C65 7 150 26 175 71Q188 127 131 132C90 119 59 68 9 18',
    'M168 62Q221 43 258 64Q278 74 323 91',
    'M176 99Q233 91 300 168',
    'M162 120Q213 149 251 224',
    'M131 132Q133 172 161 202Q179 221 182 255',
    'M13 24Q80 116 81 151Q88 203 105 249',
    'M19 28Q52 118 64 191',
  ],
  traces: [
    'M42 19Q122 34 156 72Q170 107 126 118Q95 104 44 39',
    'M38 23Q110 56 142 80Q156 97 121 103Q71 55 38 23Z',
    'M96 19Q131 11 152 31Q176 54 190 44Q240 24 294 55',
    'M157 46Q169 31 187 33Q205 23 208 17M218 40L244 28',
    'M181 73Q203 49 228 74Q246 89 283 91L304 109M179 91Q238 75 260 97L307 141',
    'M180 102Q212 127 240 133Q261 136 280 164M235 132L221 150L237 171L275 181',
    'M167 115Q204 126 217 158M146 126C142 165 175 173 189 199Q205 232 197 247',
    'M156 131Q177 142 178 161Q206 167 219 191Q224 214 212 231',
    'M102 119Q117 148 114 182Q109 211 127 236M118 130Q128 168 143 205L158 243',
    'M79 115Q108 141 99 172L92 190M52 100L80 148M57 141L76 175',
  ],
  rim: [
    [301, 61, 31, 12, 0.98],
    [307, 105, 39, 13, 1.27],
    [301, 148, 37, 14, 1.95],
    [279, 183, 33, 15, 2.24],
    [252, 207, 34, 14, 2.72],
    [215, 226, 37, 13, 2.61],
    [173, 241, 35, 14, 3.22],
    [133, 242, 33, 14, 3.04],
    [102, 216, 29, 12, 4.1],
    [78, 174, 30, 11, 4.29],
  ],
  beads: [
    [175, 71],
    [131, 132],
    [162, 120],
    [176, 99],
    [258, 64],
    [109, 129],
    [114, 182],
    [161, 202],
    [240, 133],
    [191, 14],
  ],
  points: [
    [298, 31],
    [306, 121],
    [251, 224],
    [129, 263],
    [132, 131],
    [176, 99],
    [70, 86],
  ],
};
function openCell(c, x, y, w, h, a, metal) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  const path = new Path2D();
  path.moveTo(-w, 0);
  path.bezierCurveTo(-w * 0.18, -h * 1.23, w * 0.44, -h * 1.34, w, 0);
  path.bezierCurveTo(w * 0.2, h * 1.56, -w * 0.3, h * 0.86, -w, 0);
  engrave(c, path, 1.93, metal);
  const turn = new Path2D();
  turn.moveTo(-0.97 * w, -0.04 * h);
  turn.bezierCurveTo(-0.18 * w, -1.01 * h, 0.88 * w, -0.74 * h, 0.48 * w, 0.19 * h);
  turn.bezierCurveTo(0.28 * w, 0.71 * h, -0.2 * w, 0.22 * h, 0.2 * w, -0.09 * h);
  wire(c, turn, 1.12, '#ffe79e');
  jewel(c, 0.2 * w, -0.09 * h, 1.6);
  c.restore();
}
function lace(geometry, rear) {
  const art = tile(-8, geometry.top, 416, geometry.bottom - geometry.top);
  const { c } = art,
    rng = noise(rear ? 871 : 271);
  const edge = new Path2D(geometry.edge);
  const metal = gold(c, 3, 0, 386, rear ? 143 : -195);
  c.save();
  c.clip(edge);
  c.fillStyle = halo(c, 8, 0, 415, '#ffba429c', '#f7a44356', '#ea884821', '#ffcf6920', '#ffad3e4e');
  c.fillRect(-8, -350, 418, 700);
  // Transparent radial silk filaments, underlaid with very fine cross-stitches.
  for (let i = 0; i < 254; i++) {
    const a = (rear ? 0.045 : -0.915) + rng() * (rear ? 1.28 : 1.039);
    const d = 185 + 315 * rng(),
      x = d * cos(a),
      y = d * sin(a);
    const bend = rng() * 24 - 10;
    c.beginPath();
    c.moveTo(7, 2);
    c.bezierCurveTo(x * 0.27 + bend, y * 0.23 - bend, x * 0.69, y * 0.72 + bend, x, y);
    c.strokeStyle = i % 3 ? '#ffdb8424' : '#fff8c72c';
    c.lineWidth = 0.38 + rng() * 0.68;
    c.stroke();
  }
  const stitch = new Path2D();
  for (let i = 21; i < 507; i += 5.4) {
    stitch.moveTo(i, 0);
    stitch.arc(0, 0, i, 0, tau);
  }
  wire(c, stitch, 0.63, '#ffc9691c');
  for (let i = 0; i < 3800; i++) {
    const x = 395 * rng(),
      y = geometry.top + art.h * rng(),
      size = 0.4 + 1.45 * rng() ** 5;
    c.fillStyle = i % 3 ? '#ffd4856b' : '#fff2bbc4';
    c.fillRect(x, y, size, size * 0.76);
  }
  for (const path of geometry.traces) engrave(c, path, 1.43, metal);
  for (const path of geometry.veins) engrave(c, path, 3.18, metal);
  for (const spec of geometry.rim) openCell(c, ...spec, metal);
  for (const [x, y] of geometry.beads) jewel(c, x, y, 2.4 + rng() * 1.8);
  c.save();
  c.translate(2, 0);
  c.scale(0.973, 0.968);
  wire(c, edge, 1.59, '#ffe4a1');
  c.restore();
  c.restore();
  engrave(c, edge, 5.2, metal);
  return art;
}
function body() {
  const art = tile(-43, -91, 86, 247, 3);
  const { c } = art;
  const metal = gold(c, -9, -62, 26, 133);
  const patina = linear(c, -19, 0, 17, 0, '#a44a0a', '#ffe79d', '#cf731d', '#732908', '#441905', '#ec972c');
  // Separate tapered abdominal plates and a raised central ridge.
  const tail = new Path2D('M-12 15Q-16 87 -4 127Q0 142 4 127Q16 87 12 15Z');
  c.fillStyle = patina;
  c.fill(tail);
  wire(c, tail, 2.6, metal);
  for (let i = 0; i < 7; i++) {
    const q = i / 7,
      y = 35 + i * 13.65,
      w = 13 - 8 * q * q;
    const p = new Path2D();
    p.moveTo(-w, y);
    p.quadraticCurveTo(-2, y + 8, w, y - 1);
    engrave(c, p, 2.1, metal);
  }
  jewel(c, 0, 130, 3.9);
  oval(c, 0, -5, 19, 45, patina);
  const shell = new Path2D('M0 -47C-33 -46 -21 30 0 39C21 30 33 -46 0 -47Z');
  engrave(c, shell, 3.5, metal);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    engrave(c, 'M0 -40Q28 -25 6 22Q2 34 0 37M16 -20L4 -10', 2.45, metal);
    for (let j = 0; j < 7; j++) jewel(c, 14 - j * 0.83, -19 + j * 6, 1.4);
    c.restore();
  }
  oval(c, -1, -11, 7.8, 20, halo(c, -4, -22, 33, '#fff4b2', '#d57217', '#833211', '#f2a140'));
  oval(c, -4, -20, 1.7, 6.5, '#fff4b6', 0.1);
  jewel(c, 0, -54, 16.5, '#a95511');
  for (const s of [-1, 1]) {
    oval(
      c,
      13 * s,
      -56,
      5.5,
      9.3,
      halo(c, 13 * s - 2, -61, 14, '#ffe281', '#9a4510', '#511907', '#f6ad3f'),
      s * -0.18
    );
    oval(c, 13 * s - 1.6, -60.4, 1.1, 1.7, '#fffad9');
  }
  return art;
}
function appendages(c, t, bank, foreshorten) {
  c.save();
  c.scale(1, foreshorten);
  const goldThread = linear(c, -15, -215, 35, 91, '#ffbd40', '#fff9bc', '#ca690b', '#fff3b3', '#b9540d');
  for (const side of [-1, 1]) {
    const reach = side * (0.98 - 0.4 * abs(bank)),
      sway = 7 * sin(7.1 * t + 0.7 * side) + 2 * sin(14 * t);
    const x = reach * (78 + sway) - bank * 19,
      y = -218 + side * bank * 16 + 5 * sin(4 * t + side);
    const wirePath = new Path2D();
    wirePath.moveTo(side * 8, -61);
    wirePath.bezierCurveTo(17 * reach, -96, 52 * reach - 12 * bank, -181 + sway, x, y);
    engrave(c, wirePath, 2.65, goldThread);
    oval(c, x, y, 3.8, 9.8, halo(c, x - 1, y - 4, 13, '#ffffdc', '#ffcf52', '#9e4a09'), reach * 0.67);
    for (let j = 0; j < 3; j++) {
      const bend = side * (26 + j * 4) + bank * 9;
      const foot = side * (50 + j * 9) + bank * 30 + sway * 0.69;
      const leg = new Path2D();
      leg.moveTo(8 * side, -24 + j * 18);
      leg.quadraticCurveTo(bend, -24 + j * 19, bend, -16 + j * 24);
      leg.lineTo(foot * 0.92, 4 + j * 31);
      leg.quadraticCurveTo(foot, 7 + j * 33, foot + side * 3, 13 + j * 35);
      engrave(c, leg, 2.04, goldThread);
    }
  }
  c.restore();
}
function sparkle(c, x, y, r) {
  if (r < 0.81) return;
  const g = halo(c, x, y, r, '#fffef2', '#ffe798b7', '#ffb63c34', '#ff9c1400');
  oval(c, x, y, r, r, g);
  oval(c, x, y, 0.44 * r, 0.07 * r, '#fffceb', -0.24);
}
// Projection of the spanwise hinge into the image plane. Around the body axis,
// wing elevation and body roll add on one side and subtract on the other.
// A slight viewing pitch keeps the wings separated even when seen edge-on.
function projection(side, rear, phase, roll, pitch) {
  const p = phase - (rear ? 0.45 : 0) + 0.02 * side;
  const elevation = 0.663 + 0.64 * cos(p) + 0.048 * sin(2 * p - 0.18) - (rear ? 0.065 : 0);
  const a = elevation + side * roll;
  const sx = side * cos(a),
    z = sin(a);
  const sy = -sin(pitch) * z,
    yy = cos(pitch);
  const twist = 0.058 * sin(p) + 0.027 * sin(2 * p - 0.51) + (rear ? 0.045 : -0.025);
  const ct = cos(twist),
    st = sin(twist);
  // The near pair subtends a slightly greater angle at the camera.
  const scale = 1 + z * 0.087;
  return {
    side,
    rear,
    z,
    sx,
    a: sx * ct * scale,
    b: (sy * ct + yy * st) * scale,
    c: -sx * st * scale,
    d: (yy * ct - sy * st) * scale,
    e: side * 5,
    f: rear ? 8 : -4,
    phase: p,
  };
}

export function makeButterfly() {
  const upper = mipmaps(lace(fore, false)),
    lower = mipmaps(lace(hind, true)),
    abdomen = mipmaps(body());
  return function render(c, t, x, y, span, angle = 0, bank = 0, perched = 0) {
    if (!(span > 0)) return;
    bank = max(-1, min(1, bank));
    // The fundamental, second harmonic and slow frequency modulation avoid
    // metronomic reversals. The mirrored pairs remain coupled at the thorax.
    const free = 0.825 + tau * (3.06 * t + 0.055 * sin(3.81 * t) + 0.028 * sin(8.3 * t));
    // Settle the wings over the abdomen without winding a whole turn in reverse.
    const phase =
      free + 0.36 * sin(2.7 * perched) + 0.29 * sin(4.6 * perched) - 0.81 * (1 - cos(3.1 * perched));
    const roll = bank * 1.237 + 0.038 * sin(phase - 0.35);
    const pitch = 0.212 + 0.29 * abs(bank) + 0.048 * sin(phase - 0.51);
    const viewY = cos(pitch),
      size = span / 800;
    const matrix = c.getTransform();
    const pixelSize = size * hypot(matrix.a, matrix.b);
    const level = min(4, max(0, Math.floor(Math.log2(1.63 / pixelSize))));
    const wings = [];
    for (const side of [-1, 1]) {
      for (const rear of [true, false]) wings.push(projection(side, rear, phase, roll, pitch));
    }
    wings.sort((m, n) => m.z - n.z);
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(size, size);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'medium';
    appendages(c, t, bank, viewY);
    const trunk = () => {
      c.save();
      c.scale(1, viewY);
      blit(c, abdomen[level]);
      c.restore();
    };
    for (const w of wings) {
      if (abs(w.sx) < 0.002) continue;
      const art = (w.rear ? lower : upper)[level];
      c.save();
      c.globalAlpha *= min(1, abs(w.sx) * 13);
      c.transform(w.a, w.b, w.c, w.d, w.e, w.f);
      blit(c, art);
      const catchlight = pow(max(0, cos(w.phase + 0.52 + w.side * roll)), 6);
      const reflection = 0.018 + 0.146 * catchlight + 0.038 * (w.side === 1);
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha *= reflection;
      blit(c, art);
      c.restore();
      const points = w.rear ? hind.points : fore.points;
      for (let k = 0; k < points.length; k++) {
        const [u, v] = points[k];
        const incidence = cos(w.phase + w.side * roll + u * 0.014 + v * 0.006 + k * 1.35);
        const r = 18 * pow(max(0, incidence), 12) * (0.3 + abs(w.sx) * 0.7);
        sparkle(c, w.a * u + w.c * v + w.e, w.b * u + w.d * v + w.f, r);
      }
    }
    trunk();
    c.restore();
  };
}
