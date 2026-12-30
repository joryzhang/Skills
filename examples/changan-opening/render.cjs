// Deterministic 3:4 film. One sampled scene drives stills and the interactive player.
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const { once } = require('node:events');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const { TAU, ramp, clamp, smooth, random, linear, paint, dot, light, glint } = require('./ink.cjs');
const { drawCity, foreground, letters, blessing } = require('./city.cjs');
const carp = require('./carp.cjs');
const fireworks = require('./fireworks.cjs');
const { sin, cos, PI, exp, abs, pow, max } = Math;
const W = 960,
  H = 1280,
  FPS = 30,
  LENGTH = 8;
const canvas = createCanvas(W, H),
  c = canvas.getContext('2d');
const img = {};
async function load() {
  const read = (f) => loadImage(path.join(__dirname, f));
  img.cover = await read('../../skills/wechat-red-packet-cover/assets/covers/xian-changan.jpg');
  img.packet = await read('../../docs/assets/wechat-red-packet-cover/xian-changan-preview.png');
  img.base = await read('assets/night.png');
  img.brush = letters(await read('assets/lettering.png'));
}

function openCover(t) {
  if (t === 0) {
    c.drawImage(img.packet, 0, 0, W, H);
    return;
  }
  const dive = ramp(0.29, 0.94, t);
  const zoom = 1 + 5.5 * dive ** 4;
  const y = 920 - 224 * dive * dive;
  c.save();
  c.translate(480, y);
  c.scale(zoom, zoom);
  c.translate(-480, -920);
  c.drawImage(img.cover, 0, 0, W, H);
  c.save();
  c.globalAlpha = 1 - smooth(0.03, 0.37, t);
  c.drawImage(img.packet, 0, 0, 957, 239, 0, 0, W, (239 * H) / 1278);
  c.restore();

  // Split the front lip from the coin so that they can leave at different times.
  const dy = 422 * pow(ramp(0.16, 0.61, t), 2);
  c.save();
  c.translate(0, dy);
  paint(
    c,
    'M-3 990 Q480 1214 963 990 L963 1300 L-3 1300Z',
    linear(c, 0, 900, 0, 1280, '#f04837', '#c92225'),
    '#ff9e5e',
    3.5
  );
  c.restore();
  const coin = smooth(0.095, 0.635, t);
  const cy = 1102 - 151 * sin(PI * coin) - 182 * coin;
  const width = cos(coin * TAU * 1.5);
  const scale =
    (1 - 0.12 * sin(PI * ramp(0, 0.12, t))) * (1 + 0.28 * sin(coin * PI)) * (1 - smooth(0.48, 0.68, t));
  if (scale > 0.001) {
    c.save();
    c.translate(480, cy);
    c.scale(scale, scale);
    light(c, 0, 0, 200, 0.6 * sin(coin * PI));
    c.save();
    c.scale(max(0.055, abs(width) + 0.052 * sin(PI * coin)), 1.025);
    dot(c, 0, 3, 112, '#b85b14');
    dot(c, 0, 0, 112, '#ffe988');
    c.restore();
    c.save();
    c.scale(width, 1);
    c.beginPath();
    c.arc(0, 0, 112, 0, TAU);
    c.clip();
    c.drawImage(img.packet, 366.5, 988, 224, 224, -112, -112, 224, 224);
    if (width < 0) {
      dot(c, 0, 0, 111, linear(c, 0, -100, 0, 110, '#ffe7aa', '#ee9f34'));
      c.scale(-1, 1);
      c.beginPath();
      c.arc(0, 0, 60, 0, TAU);
      c.clip();
      c.drawImage(img.packet, 350, 52, 78, 78, -61, -61, 122, 122);
    }
    c.globalCompositeOperation = 'lighter';
    const stripe = -240 + 520 * ((3 * coin) % 1);
    c.fillStyle = linear(c, stripe - 64, -10, stripe + 64, 12, '#fff6c100', '#fff1baab', '#fff6c100');
    c.fillRect(-112, -112, 224, 224);
    c.restore();
    c.restore();
  }
  c.restore();
  const pulse = smooth(0.1, 0.63, t);
  if (t > 0.1 && t < 0.72) {
    c.save();
    c.globalAlpha = 1 - pulse;
    for (const d of [0, 36, 43]) {
      c.strokeStyle = '#ffce56';
      c.lineWidth = d === 0 ? 5 : 1.4;
      c.beginPath();
      c.arc(480, 1100, 108 + 325 * pulse + d, 0, TAU);
      c.stroke();
    }
    c.restore();
  }
  const r = random(17);
  for (let k = 0; k < 200; k++) {
    const a = r() * TAU,
      dt = t - 0.14 - r() * 0.18,
      force = 205 + r() * 1130;
    if (dt <= 0) continue;
    const d = 111 + dt * force,
      x = 480 + cos(a) * d,
      py = 1102 + sin(a) * d - 390 * dt + 257 * dt ** 2;
    glint(c, x, py, 2 + r() * 9, 1 - smooth(0.14, 0.54, dt));
  }
  glint(c, 480, cy, 58 * sin(coin * PI));
}

function gateway(t) {
  if (t < 0.48 || t > 1.57) return;
  const phase = ramp(0.48, 0.9, t),
    decay = 1 - smooth(0.88, 1.49, t);
  const cy = 920 - 224 * ramp(0.29, 0.94, t) ** 2;
  c.save();
  c.translate(480, cy);
  const r = random(218),
    power = phase * phase * decay;
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 95; i++) {
    const a = r() * TAU,
      d = r() * 1020 + 100,
      w = 0.001 + pow(r(), 4) * 0.044;
    const length = d * (phase ** 2 + 2 * max(0, t - 0.9));
    c.rotate(a);
    c.globalAlpha = power * (0.08 + 0.4 * r());
    c.fillStyle = linear(c, 0, 0, length, 0, '#fffabc', '#ffac37a8', '#ff802000');
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(length, -length * w);
    c.lineTo(length, length * w);
    c.closePath();
    c.fill();
    c.rotate(-a);
  }
  c.restore();
  light(c, 480, cy, 90 + phase ** 3 * 1000, 1.2 * power, '#ffae42');
  light(c, 480, cy, 45 + phase ** 4 * 690, power, '#fff0ac');
  light(c, 480, cy, 1120 * phase, power, '#ffb537', 0.042);
  c.save();
  c.fillStyle = '#fff2be';
  c.globalAlpha = 0.96 * exp(-125 * (t - 0.88) ** 2);
  c.fillRect(0, 0, W, H);
  c.restore();
}

// Two passes at different depths. Positions refer to the nose of the lantern.
function flight(t, pass) {
  if (pass === 1) {
    const u = t - 1.11,
      push = max(0, t - 2.06);
    return [
      -95 + 500 * u + 850 * push * push,
      555 - 231 * sin(1.97 * u - 0.4) + 112 * push,
      0.46 + 0.29 * u + 0.99 * smooth(2.03, 3.29, t),
      -0.73 + 0.98 * smooth(1.35, 2.77, t) - 0.11 * push,
      4.55 * u,
    ];
  }
  const u = clamp((t - 4.64) / 2.2);
  const enter = 1 - (1 - u) ** 2;
  const drift = t - 6.84;
  return [
    -95 + 900 * enter + 36 * drift,
    710 - 267 * enter + 13 * sin(3.15 * drift) - 24 * smooth(7.44, 8, t),
    0.44 + 0.5 * enter + 0.026 * sin(3 * drift),
    -0.44 + 0.29 * enter + 0.024 * cos(3.15 * drift),
    1.48 + 2.68 * drift,
  ];
}
function swim(t, pass) {
  const [x, y, s, a, phase] = flight(t, pass);
  if (x < -10 || x > 2690) return;
  // Illuminate the city under the lantern and shed glitter into its wake.
  light(c, x - 223 * s, y + 112 * s, 450 * s, 0.14, '#f88c37', 0.79);
  const r = random(28);
  for (let i = 0; i < 265; i++) {
    const age = r() * 1.1,
      offset = r(),
      phase = r() * TAU;
    const [xx, yy, sz, rotation] = flight(t - age, pass);
    const px = xx - sz * (260 + offset * 280) - age * (160 + 180 * offset);
    const py = yy - sin(rotation) * sz * 370 + sin(phase + age * 2) * (30 + 140 * age) * sz + 100 * age * age;
    const hot = pow(0.5 + 0.5 * cos(age * 4 + i + t * 5), 2);
    if (px < 0 || px > W) continue;
    glint(c, px, py, 1.3 + sz * hot * 7, hot * (1 - age / 1.1));
  }
  carp(c, x, y, s, a, phase);
}

function render(t) {
  c.save();
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'medium';
  if (t < 0.88) openCover(t);
  else {
    drawCity(c, t, img.base);
    fireworks(c, t);
    if (t < 3.73) swim(t, 1);
    if (t > 4.6) swim(t, 2);
    foreground(c, t);
    blessing(c, t, img.brush, img.packet);
  }
  gateway(t);
  c.restore();
}

async function movie(dest, sound) {
  const video = path.join(dest, 'opening.mp4');
  const ff = spawn(
    'ffmpeg',
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-f',
      'rawvideo',
      '-pixel_format',
      'rgba',
      '-video_size',
      W + 'x' + H,
      '-framerate',
      String(FPS),
      '-i',
      'pipe:0',
      '-i',
      sound,
      '-c:v',
      'libx264',
      '-crf',
      '17',
      '-preset',
      'fast',
      '-pix_fmt',
      'yuv420p',
      '-threads',
      '3',
      '-c:a',
      'aac',
      '-b:a',
      '160k',
      '-movflags',
      '+faststart',
      video,
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] }
  );
  const complete = once(ff, 'close');
  for (let i = 0; i < FPS * LENGTH; i++) {
    render(i / FPS);
    if (i === 0) fs.writeFileSync(path.join(dest, 'poster.jpg'), canvas.toBuffer('image/jpeg', 94));
    const data = Buffer.from(canvas.data());
    if (!ff.stdin.write(data)) await once(ff.stdin, 'drain');
    if (i % FPS === 0) console.log(i + '/' + FPS * LENGTH);
  }
  ff.stdin.end();
  const [status] = await complete;
  if (status !== 0) throw new Error('ffmpeg exit ' + status);
  deliver(dest);
}

function deliver(dest) {
  const transcode = (name, options) =>
    execFileSync('ffmpeg', [
      '-loglevel',
      'error',
      '-y',
      '-i',
      path.join(dest, 'opening.mp4'),
      '-c:v',
      'libx264',
      '-threads',
      '3',
      '-movflags',
      '+faststart',
      '-pix_fmt',
      'yuv420p',
      ...options,
      path.join(dest, name),
    ]);
  // The standalone page carries a smaller encode to keep it easy to share.
  transcode('mobile.mp4', ['-vf', 'scale=720:960:flags=lanczos', '-crf', '20', '-c:a', 'copy']);
  transcode('inside.mp4', [
    '-ss',
    '1',
    '-vf',
    'fade=t=in:st=1:d=0.16:color=0x082328',
    '-af',
    'afade=t=in:st=1:d=0.18',
    '-crf',
    '19',
    '-c:a',
    'aac',
    '-b:a',
    '160k',
  ]);
  const inline = (f, mime) => 'data:' + mime + ';base64,' + fs.readFileSync(path.join(dest, f), 'base64');
  const html = fs
    .readFileSync(path.join(__dirname, 'player.template.html'), 'utf8')
    .replace('poster.jpg', inline('poster.jpg', 'image/jpeg'))
    .replace('opening.mp4', inline('mobile.mp4', 'video/mp4'));
  fs.writeFileSync(path.join(dest, 'changan.html'), html);
}
async function run() {
  await load();
  const [dest, sound, ...times] = process.argv.slice(2);
  if (!dest || !sound) throw new Error('node render.cjs OUT_DIR FOLEY.wav or OUT_DIR --frames SECONDS...');
  fs.mkdirSync(dest, { recursive: true });
  if (sound === '--encode') return deliver(dest);
  if (sound === '--frames') {
    for (const stamp of times) {
      const t = Number(stamp);
      if (!Number.isFinite(t) || t < 0 || t > LENGTH) throw new Error('Invalid time');
      render(t);
      fs.writeFileSync(path.join(dest, 'frame-' + stamp + '.jpg'), canvas.toBuffer('image/jpeg', 94));
    }
  } else await movie(dest, sound);
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
