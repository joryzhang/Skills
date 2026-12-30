// 鱼跃龙门 · one clock for the film, interactive player and standalone interior.
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const { once } = require('node:events');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const { letters } = require('../city.cjs');
const gate = require('./gate.cjs');
const lagoon = require('./lagoon.cjs');
const dragon = require('./dragon.cjs');
const magic = require('./magic.cjs');
const festival = require('./grand.cjs');
const title = require('./title.cjs');
const W = 960,
  H = 1280,
  FPS = 30,
  LENGTH = 18;
const canvas = createCanvas(W, H),
  c = canvas.getContext('2d');
const img = {};
async function load() {
  const read = (f) => loadImage(path.join(__dirname, f));
  img.cover = await read('../../../skills/wechat-red-packet-cover/assets/covers/xian-changan.jpg');
  img.packet = await read('../../../docs/assets/wechat-red-packet-cover/xian-changan-preview.png');
  img.night = await read('../assets/night.png');
  for (const name of ['falls', 'dragon', 'sky']) img[name] = await read('assets/' + name + '.png');
  img.brush = letters(await read('assets/words.png'));
}
function render(t) {
  c.save();
  c.imageSmoothingQuality = 'medium';
  if (t < 2.1) gate(c, t, img);
  else if (t < 6.24) {
    lagoon(c, t, img);
    magic.threshold(c, t);
  } else if (t < 11.86) {
    magic.clouds(c, t, img);
    magic.threshold(c, t);
    dragon(c, t, img);
    magic.foreground(c, t);
  } else {
    c.drawImage(img.night, 0, 0, W, H);
    magic.lanterns(c, t);
    festival(c, t);
    if (t > 12.3) dragon(c, t, img, true);
    if (t >= 14.7) title(c, t, img);
  }
  magic.cut(c, t);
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
      '18',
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
  transcode('mobile.mp4', ['-vf', 'scale=720:960:flags=lanczos', '-crf', '21', '-c:a', 'copy']);
  transcode('inside.mp4', [
    '-ss',
    '2.1',
    '-af',
    'afade=t=in:st=2.1:d=0.15',
    '-crf',
    '19',
    '-c:a',
    'aac',
    '-b:a',
    '160k',
  ]);
  const inline = (f, mime) => 'data:' + mime + ';base64,' + fs.readFileSync(path.join(dest, f), 'base64');
  const html = fs
    .readFileSync(path.join(__dirname, '../player.template.html'), 'utf8')
    .replace('一岁一长安', '鱼跃龙门')
    .replace('锦鲤鱼灯游过西安钟楼', '锦鲤跃过龙门，化为金龙飞回西安钟楼')
    .replace('长安有余.mp4', '鱼跃龙门.mp4')
    .replace('poster.jpg', inline('poster.jpg', 'image/jpeg'))
    .replace('opening.mp4', inline('mobile.mp4', 'video/mp4'));
  fs.writeFileSync(path.join(dest, 'changan.html'), html);
}
async function run() {
  await load();
  const [dest, sound, ...times] = process.argv.slice(2);
  if (!dest || !sound) throw new Error('node render.cjs OUT_DIR SCORE.wav or OUT_DIR --frames SECONDS...');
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
