// Self-contained offline edition, including the original portrait and the renderer.
const fs = require('node:fs'),
  esbuild = require('esbuild');
const source = esbuild.buildSync({
  entryPoints: ['live.mjs'],
  bundle: true,
  format: 'iife',
  minify: true,
  target: 'es2020',
  loader: { '.png': 'dataurl', '.jpg': 'dataurl' },
  write: false,
}).outputFiles[0].text;
const licenses = ['THREE-LICENSE', 'ASTRA-LICENSE'].map((f) => fs.readFileSync(f, 'utf8')).join('\n\n');
const page = fs
  .readFileSync('live.html', 'utf8')
  .replace('/*BUNDLE*/', () => source.replace(/<\/script/gi, '<\\/script'));
fs.mkdirSync('build', { recursive: true });
fs.writeFileSync('build/canvas.html', page + '\n<!--\n' + licenses + '\n-->\n');
