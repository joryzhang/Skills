// One self-contained real-time canvas per scene. No CDN or runtime fetch.
const fs = require('node:fs'),
  esbuild = require('esbuild');
const papers = ['rabbit', 'lion', 'whale', 'train'];
fs.mkdirSync('build', { recursive: true });
const legal = ['ASTRA-LICENSE', 'THREE-LICENSE', 'BRUSH-LICENSE']
  .map((x) => fs.readFileSync(x, 'utf8'))
  .join('\n\n');
for (const name of process.argv.length > 2 ? process.argv.slice(2) : papers) {
  if (!papers.includes(name)) throw Error('Unknown scene');
  const entry = `import {main} from "./src/live.mjs"
 import {cinema} from "./src/${name}.mjs"
 import art from "./art/${name}.png"
 import backdrop from "./art/${name}-world.png"
 main("${name}",cinema,art,backdrop)`;
  const s = esbuild.buildSync({
    stdin: { contents: entry, resolveDir: __dirname },
    loader: { '.png': 'dataurl' },
    bundle: true,
    format: 'iife',
    minify: true,
    write: false,
    target: 'es2020',
  }).outputFiles[0].text;
  const page = fs
    .readFileSync('canvas.html', 'utf8')
    .replace('/*MOVIE*/', () => s.replace(/<\/script/gi, '<\\/script'));
  fs.writeFileSync('build/' + name + '.html', page + '\n<!--\n' + legal.replace(/--/g, '—') + '\n-->\n');
}
