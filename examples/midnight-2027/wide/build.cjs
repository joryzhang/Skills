// Generate an isolated theatre, no external requests, fonts or controls.
const esbuild = require('esbuild');
const fs = require('node:fs');
const path = require('node:path');
const name = process.argv[2];
if (!['train', 'rabbit', 'whale', 'lion'].includes(name)) throw new Error('Unknown set');
const script = `
import { cinema } from "./${name}.mjs";
import { photo } from "../src/common.mjs";
import backdrop from "./${name}.png";
${name === 'train' ? 'const art=null;' : 'import art from "../art/' + name + '.png";'}
async function prepare() {
  const scale=window.resolution/2304;
  const c=document.querySelector("canvas").getContext("2d",{alpha:false,willReadFrequently:true});
  c.canvas.width=2304*scale;
  c.canvas.height=1152*scale;
  c.panoramaWidth=2304;
  const [fg,bg]=await Promise.all([art?photo(art):null,photo(backdrop)]);
  const movie=await cinema(scale,fg,bg);
  window.frame = function(seconds,clean=false) {
    c.save();
    c.setTransform(scale,0,0,scale,0,0);
    c.clean=clean;
    const info=movie(c,seconds);
    c.restore();
    return info;
  };
}
prepare().catch(e=>{window.failed=e.stack || String(e)});
`;
const js = esbuild.buildSync({
  stdin: { contents: script, resolveDir: __dirname },
  loader: { '.png': 'dataurl' },
  bundle: true,
  format: 'iife',
  minify: true,
  write: false,
  target: 'es2020',
}).outputFiles[0].text;
fs.mkdirSync(path.join(__dirname, '../build'), { recursive: true });
fs.writeFileSync(
  path.join(__dirname, '../build/scope-' + name + '.html'),
  '<!doctype html><meta charset=utf-8><canvas></canvas><script>' +
    js.replace(/<\/script/gi, '<\\/script') +
    '</script>',
);
