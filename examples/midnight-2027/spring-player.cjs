// Reuse the local transport styling for the full-height paper scene.
const path = require('node:path'),
  fs = require('node:fs'),
  bundle = require('esbuild');
const out = path.resolve(process.argv[2] || path.join(__dirname, 'build/delivery'), 'spring');
const read = (p) => fs.readFileSync(path.join(__dirname, p), 'utf8');
const s = bundle.buildSync({
  entryPoints: [path.join(__dirname, 'src/live-spring.mjs')],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: 'es2020',
}).outputFiles[0].text;
const font = fs.readFileSync(path.join(__dirname, 'art/spring.woff')).toString('base64');
const legal = ['ASTRA-LICENSE', 'BRUSH-LICENSE'].map(read).join('\n\n').replace(/--/g, '—');
const html = read('canvas.html')
  .replace('跨年四景', '纸鹤衔春 · 2027')
  .replaceAll('* .75', '* .5625')
  .replace('aspect-ratio:3/4', 'aspect-ratio:9/16')
  .replace('height="720"', 'height="960"')
  .replace(
    '<style>',
    '<style>\n@font-face{font-family:Spring;src:url(data:font/woff;base64,' + font + ') format("woff")}',
  )
  .replace(
    '<button id="replay">',
    '<button id="word" aria-pressed="true" title="切换片尾题字">藏字</button><button id="replay">',
  )
  .replace('/*MOVIE*/', () => s.replace(/<\/script/gi, '<\\/script'));
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'canvas.html'), html + '\n<!--\n' + legal + '\n-->\n');
