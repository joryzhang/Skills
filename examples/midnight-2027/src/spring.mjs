// First morning. A continuous 9:16 scene with a 3:4 action-safe centre.
import { grad, disc, range, sm, bell, sparkle, rng, line, TAU } from './common.mjs';
import { scroll, foil } from './scroll.mjs';
import { cranes } from './origami.mjs';
import { plum } from './plum.mjs';
const { cos, sin, PI } = Math;
export function ink(c, t) {
  const u = sm(10.81, 11.82, t);
  if (!u) return;
  c.save();
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  function mark(text, x, y, sz, family, paint) {
    c.font = sz + 'px "' + family + '"';
    c.fillStyle = paint;
    const a = c.measureText(text);
    c.fillText(text, x, y + (a.actualBoundingBoxAscent - a.actualBoundingBoxDescent) * 0.5);
  }
  c.globalAlpha = u;
  c.translate(0, -54 + 15 * (1 - u));
  mark('2027', 540, 335, 82, 'P052', grad(c, 0, 302, 0, 392, ['#74341c', '#c6772b', '#8c3a12']));
  for (const d of [1, -1]) {
    c.save();
    c.translate(540, 335);
    c.scale(d, 1);
    line(
      c,
      [
        [139, 0],
        [307, 0],
      ],
      foil(c, 140, 0, 161, 21),
      1.84,
    );
    sparkle(c, 124, 0, 13, '#ce8938', 0);
    disc(c, 153, 0, 3.8, '#bf6d26');
    c.restore();
  }
  for (const [i, g] of Array.from('花开见喜').entries()) {
    const a = sm(11.32 + 0.26 * i, 12.09 + 0.26 * i, t);
    if (!a) continue;
    c.globalAlpha = a;
    const x = 295 + 143 * i;
    mark(
      g,
      x,
      477 + 23 * (1 - a),
      136,
      'Spring',
      grad(c, 0, 388, 0, 538, ['#5d1321', '#b10912', '#8b1420']),
    );
    c.save();
    const z = bell(t, 11.76 + 0.26 * i, 0.177);
    c.globalAlpha = z * 0.7;
    sparkle(c, x - 74 + 153 * a, 460 + 34 * sin(7 * a), z * 26, '#fffcce', t);
    c.restore();
  }
  const press = sm(12.86, 13.08, t);
  if (press > 0) {
    c.globalAlpha = press;
    c.save();
    c.translate(844, 499);
    c.rotate(0.054);
    const s = 1 + 0.72 * (1 - press);
    c.scale(s, s);
    c.fillStyle = '#ae0b11';
    c.beginPath();
    c.roundRect(-32, -32, 64, 64, 6);
    c.fill();
    c.strokeStyle = '#ffce88';
    c.lineWidth = 1.6;
    c.strokeRect(-27, -27, 54, 54);
    mark('春', 0, 0, 50, 'Spring', '#fff4bf');
    c.restore();
  }
  c.restore();
}
export function firstMorning(create) {
  const landscape = scroll(create),
    flowers = plum(create);
  return (c, t, { caption = true, birds = true } = {}) => {
    c.save();
    landscape.paint(c, t);
    flowers.back(c, t);
    if (birds) cranes(c, t, flowers.sprig);
    flowers.front(c, t);
    if (caption) ink(c, t);
    c.drawImage(landscape.silk, 0, 0);
    c.restore();
  };
}
