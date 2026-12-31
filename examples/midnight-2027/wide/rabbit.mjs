// Separate planes for the clock tower, rising lanterns, individual shells,
// rabbit rig and the out-of-focus lamps strung along the near parapet.
import { cinema as performer } from '../src/rabbit.mjs';
import { sm, rng, range, grad, disc, halo, TAU, mod } from '../src/common.mjs';
import { pyro, shells } from '../src/sparks.mjs';
import { countdown, wish } from '../src/time.mjs';
import { W, H, drift, edges, plate } from './frame.mjs';
const { sin, cos } = Math;
const marks = [
  [835, 345],
  [1190, 306],
  [579, 193],
  [1397, 176],
  [938, 260],
  [273, 276],
  [1150, 396],
  [1411, 277],
  [914, 212],
  [1194, 294],
  [213, 182],
  [788, 432],
  [1667, 174],
  [1510, 474],
  [897, 272],
  [1472, 291],
  [1166, 95],
  [255, 327],
  [1074, 463],
  [1645, 378],
  [873, 211],
  [1347, 260],
];
function lanterns() {
  const r = rng(98314),
    lamps = range(57, () => [r(), r(), r(), r(), r()]);
  return (c, t) => {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const [u, v, h, p, a] of lamps) {
      const z = 0.2 + h ** 3 * 1.3;
      const x = 690 + u * 1331 - 18 * z * t + 26 * sin(t * 0.63 + u * 26) * z;
      const y = 776 - mod(v * 911 + (32 + 16 * p) * t * z, 920);
      const k = sm(760, 521, y) * sm(611, 862, x);
      if (!k) continue;
      c.save();
      c.globalAlpha = k * (0.64 + 0.29 * sin(t * 2.54 + a * 37));
      c.translate(x, y);
      c.rotate(0.15 + 0.16 * sin(t * 0.69 + v * 17));
      c.scale(z, z);
      halo(c, 0, 4, 46, '#ff5a0b', 0.63);
      c.fillStyle = grad(c, 0, -11, 0, 10, ['#c82f04', '#fa640b', '#ffc251', '#ffe9a9']);
      c.beginPath();
      c.moveTo(-4, 8);
      c.lineTo(-7, -7);
      c.bezierCurveTo(-7, -12, 6, -12, 7, -7);
      c.lineTo(4, 8);
      c.closePath();
      c.fill();
      disc(c, 0, 7, 2.3, '#fffada');
      c.restore();
    }
    c.restore();
  };
}
export async function cinema(scale, actor, back) {
  const sky = pyro(
    shells.map(([t, x, y, r, p, k], i) => [t, ...marks[i], r * (t === 10 ? 1.19 : 1.03), p, k]),
  );
  const view = [-30, -8, 1280, 1460];
  const play = await performer(Math.round(1272 * scale), actor, null, { view, shells: sky });
  const snow = drift(6106, 342),
    float = lanterns();
  const r = rng(4208);
  const bokeh = range(68, () => [r(), r(), r(), r()]);
  return (c, t) => {
    const z = 0.871 + 0.024 * cos(t * 0.57),
      ox = W - z * 1157,
      oy = H - z * 1310;
    plate(c, back, 1.056 + sin(t * 0.44) * 0.017, 29 * cos(t * 0.43), 12 * sin(0.41 * t));
    c.save();
    c.globalCompositeOperation = 'lighter';
    const flash = sky.glow(t).strength;
    halo(c, 510, 808, 629, '#ff8626', 0.192 + 0.12 * flash);
    halo(c, 1229, 679, 999, '#ffc693', 0.035 + 0.092 * flash);
    c.restore();
    float(c, t);
    sky.draw(c, t);
    snow(c, t, false, -0.42, 0.63);
    c.save();
    c.translate(ox, oy);
    c.scale(z, z);
    const pose = play(c, t);
    c.restore();
    // Point sources in front of the lens soften into warm aperture discs.
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const [u, v, d, q] of bokeh) {
      const x = u * 1760 - 80 + 54 * cos(0.63 * t + d),
        y = 1142 + 111 * v - 69 * cos(u * 11 + 1.1) + 18 * sin(0.74 * t + q);
      const r = 19 + 59 * d * d;
      const a = (0.19 + 0.13 * cos(q * 39 + t * 1.81)) * (1 - 0.9 * sm(1375, 1585, x));
      halo(c, x, y, 2.7 * r, '#ff7a09', 0.34 * a);
      halo(c, x, y, r, q > 0.72 ? '#fff5ab' : '#ff930d', a, 1);
    }
    for (let i = 0; i < 18; i++) {
      const x = W - 34 + 66 * sin(0.41 * t + i * 5.23),
        y = H - 169 + 15 * i + 24 * cos(i * 0.78 + 0.38 * t);
      const sz = 21 + 26 * (0.51 + 0.45 * cos(8 * i));
      halo(c, x, y, sz * 2.6, '#ff740e', 0.09);
      halo(c, x, y, sz, '#ffbe58', 0.22 + 0.235 * sin(t * 1.14 + i), 1);
    }
    c.restore();
    edges(c, '#09041b', 0.39);
    snow(c, t, true, -0.59, 0.68);
    if (!c.clean) {
      countdown(c, t, 526, 207, 132, 'rabbit');
      wish(c, t, 534, 158, 513, '岁岁有你', 0, 0.85);
    }
    const locate = ([x, y]) => [ox + x * z, oy + y * z];
    return { ear: locate(pose.ear), eye: locate(pose.eye), nose: locate(pose.nose), lid: pose.lid };
  };
}
