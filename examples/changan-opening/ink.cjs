// Drawing primitives shared by the lantern and the environment.
const { createCanvas, Path2D } = require('@napi-rs/canvas');
const { PI, min, max } = Math;
const TAU = 2 * PI;
const clamp = (x) => min(1, max(0, x));
const ramp = (a, b, t) => clamp((t - a) / (b - a));
const smooth = (a, b, t) => {
  const f = ramp(a, b, t);
  return f * f * (3 - 2 * f);
};
function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function stops(g, colors) {
  for (const [i, c] of colors.entries()) g.addColorStop(i / (colors.length - 1), c);
  return g;
}
const linear = (c, x, y, x2, y2, ...colors) => stops(c.createLinearGradient(x, y, x2, y2), colors);
const radial = (c, x, y, r, ...colors) => stops(c.createRadialGradient(x, y, 0, x, y, r), colors);
function paint(c, path, fill, stroke, width = 1) {
  if (typeof path === 'string') path = new Path2D(path);
  if (fill) {
    c.fillStyle = fill;
    c.fill(path);
  }
  if (stroke) {
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.stroke(path);
  }
}
function dot(c, x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}
// A small cached falloff for additive light. No per-particle blur passes.
const sprites = new Map();
function light(c, x, y, r, alpha, color = '#ff9c33', aspect = 1) {
  if (alpha <= 0 || r <= 0) return;
  let sprite = sprites.get(color);
  if (!sprite) {
    sprite = createCanvas(128, 128);
    const s = sprite.getContext('2d');
    s.fillStyle = radial(s, 64, 64, 64, color, color + '94', color + '3c', color + '0a', color + '00');
    s.fillRect(0, 0, 128, 128);
    sprites.set(color, sprite);
  }
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= clamp(alpha);
  c.drawImage(sprite, x - r, y - r * aspect, r * 2, r * 2 * aspect);
  c.restore();
}
function glint(c, x, y, r, opacity = 1) {
  if (r < 0.1 || opacity <= 0) return;
  light(c, x, y, r * 2.5, 0.48 * opacity);
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  c.globalAlpha *= opacity;
  paint(c, 'M0 -1 Q.06 -.08 .85 0 Q.05 .06 0 1 Q-.06 .06 -.85 0 Q-.06 -.08 0 -1', '#fff7cb');
  c.restore();
}
module.exports = { TAU, clamp, ramp, smooth, random, linear, radial, paint, dot, light, glint };
