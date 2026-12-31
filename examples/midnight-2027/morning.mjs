// Full-height native canvas renderer. The live browser edition uses exactly
// the same drawing functions. Each time can be sampled in isolation.
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { firstMorning } from './src/spring.mjs';

const dir = fileURLToPath(new URL('.', import.meta.url));
const args = process.argv.slice(2);
const opt = (key, f) => (args.includes(key) ? args[args.indexOf(key) + 1] : f);
const out = path.resolve(opt('--out', path.join(dir, 'build/delivery')), 'spring');
const cache = path.resolve(opt('--cache', path.join(dir, 'build/frames')));
const woff = fs.readFileSync(path.join(dir, 'art/spring.woff'));
GlobalFonts.register(woff, 'Spring');
const stamp = createHash('sha256').update(woff);
for (const f of [
  'morning.mjs',
  'src/spring.mjs',
  'src/scroll.mjs',
  'src/origami.mjs',
  'src/plum.mjs',
  'src/common.mjs',
  'src/motion.mjs',
]) {
  stamp.update(fs.readFileSync(path.join(dir, f)));
}
const frames = path.join(cache, 'morning-' + stamp.digest('hex').slice(0, 15));
fs.mkdirSync(out, { recursive: true });
const width = 1080,
  height = 1920;
const canvas = createCanvas(width, height);
const c = canvas.getContext('2d');
const paint = firstMorning(createCanvas);
function pose(t, caption = true) {
  c.resetTransform();
  c.clearRect(0, 0, width, height);
  paint(c, t, { caption });
}
function stills() {
  pose(14.54, false);
  fs.writeFileSync(path.join(out, 'art.png'), canvas.toBuffer('image/png'));
  const small = createCanvas(957, 1278);
  const s = small.getContext('2d');
  s.imageSmoothingQuality = 'high';
  s.drawImage(canvas, 1, 240, 1078, 1440, 0, 0, 957, 1278);
  for (let q = 95; q >= 70; q--) {
    const bytes = small.toBuffer('image/jpeg', q);
    if (bytes.length > 500000) continue;
    fs.writeFileSync(path.join(out, 'cover.jpg'), bytes);
    console.log('Cover', bytes.length, 'bytes, JPEG', q);
    break;
  }
  pose(14.54);
  fs.writeFileSync(path.join(out, 'card.jpg'), canvas.toBuffer('image/jpeg', 96));
  paint(c, 14.54, { caption: false, birds: false });
  fs.writeFileSync(path.join(out, 'world.png'), canvas.toBuffer('image/png'));
}
if (args.includes('--test')) {
  const grab = (t) => {
    pose(t);
    return createHash('sha256').update(canvas.toBuffer('image/jpeg', 95)).digest('hex');
  };
  const ts = [0, 3.18, 6.9, 9.2, 13.54, 17.79],
    marks = ts.map(grab);
  if (
    new Set(marks).size !== ts.length ||
    ts.toReversed().some((t, i) => grab(t) !== marks[marks.length - 1 - i])
  )
    throw Error('Seek test failed');
  console.log('Distinct frames and seeking OK');
}
stills();
if (!args.includes('--stills')) {
  fs.mkdirSync(frames, { recursive: true });
  const begin = Date.now(),
    fps = 30;
  for (let k = 0; k < fps * 18; k++) {
    const name = path.join(frames, String(k).padStart(4, '0') + '.jpg');
    if (fs.existsSync(name)) continue;
    pose(k / fps);
    fs.writeFileSync(name + '.part', canvas.toBuffer('image/jpeg', 98));
    fs.renameSync(name + '.part', name);
    if (k % 30 === 0) {
      global.gc?.();
      console.log(k, '/ 540', Math.ceil((Date.now() - begin) / 1000) + 's');
    }
  }
  fs.writeFileSync(path.join(cache, 'morning-frames.txt'), path.basename(frames));
}
console.log('Frames', frames);
