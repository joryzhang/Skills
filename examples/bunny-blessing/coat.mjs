// Material preparation for camera projection. Every visible texel originates in
// the approved 1086 x 1448 portrait. The little aprons under overlapping joints
// let the cranium, chest and the two ear shells rotate independently.
import * as T from 'three';
import { W, H, ease } from './acting.mjs';
import art from './original.png';
const { max, min, round, abs, hypot, sin, cos } = Math;
const index = (x, y) => 4 * (min(W - 1, max(0, round(x))) + W * min(H - 1, max(0, round(y))));
function canvas() {
  const panel = document.createElement('canvas');
  panel.width = W;
  panel.height = H;
  return panel.getContext('2d', { willReadFrequently: true });
}
function zone(c, path, blur = 0) {
  c.clearRect(0, 0, W, H);
  c.filter = blur ? 'blur(' + blur + 'px)' : 'none';
  c.fillStyle = '#fff';
  c.fill(new Path2D(path));
  c.filter = 'none';
  return c.getImageData(0, 0, W, H).data;
}
function sheet(bytes, x = 0, y = 0, w = W, h = H) {
  const tex = new T.DataTexture(bytes, w, h, T.RGBAFormat);
  tex.needsUpdate = true;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  return { tex, bounds: new T.Vector4(x, y, w, h) };
}
function section(x0, y0, x1, y1, paint) {
  const w = x1 - x0,
    h = y1 - y0,
    buf = new Uint8ClampedArray(w * h * 4);
  let j = 0;
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      paint(x, y, (y * W + x) * 4, buf, j);
      j += 4;
    }
  return sheet(new Uint8Array(buf.buffer), x0, y0, w, h);
}
function sample(source, i, buf, j, a) {
  for (let k = 0; k < 3; k++) buf[j + k] = source[i + k];
  buf[j + 3] = a * 255;
}
// Separate translucent guard hairs from the wine-coloured silk. The chest
// meets straw toward the floor, so the chroma separation ends above the paws.
function guard(x, y, data, i) {
  const ratio = data[i + 1] / (data[i] + 1);
  const left = ease(366, 210, x) * ease(375, 625, y);
  const above = ease(405, 364, y);
  const side = max(above, ease(445, 301, x), ease(805, 894, x), ease(416, 361, y));
  const alpha = ease(0.185 + 0.125 * left, 0.452 + 0.113 * left, ratio);
  return 1 - side * (1 - alpha);
}
const earLine = 'M552 0H795V331L733 345L698 365L593 321L554 262Z';
const capLine =
  'M331 371L392 204L553 217L571 264Q575 255 584 266L610 295L626 302L634 280L655 272L665 302Q698 303 697 348Q735 309 802 313L867 454L754 557L314 491Z';
const lopLine = 'M757 323C894 321 969 492 1017 714L1012 839L906 833L839 736L731 450Z';
const faceLine =
  'M324 610 Q350 535 407 444L384 241L697 229L733 330Q801 317 831 385L852 472Q879 532 885 542Q922 566 917 594Q942 688 886 708Q879 745 918 810L914 862L870 863L851 799Q816 829 769 833 Q642 864 548 806C493 809 416 803 363 768 Q300 716 324 610Z';
const shoulderLine =
  'M32 1053L52 805L157 541L337 421Q458 356 554 353 Q698 361 796 539L837 748L906 958L877 1115L763 1188L767 1325H165L61 1210Z';
export async function materials() {
  const source = new Image();
  source.src = art;
  await source.decode();
  const ctx = canvas();
  ctx.drawImage(source, 0, 0);
  const data = ctx.getImageData(0, 0, W, H).data;
  const original = sheet(new Uint8Array(data.buffer));
  const upright = zone(ctx, earLine, 2),
    lace = zone(ctx, capLine, 1.45),
    flop = zone(ctx, lopLine, 14);
  const h0 = zone(ctx, faceLine, 2),
    h1 = zone(ctx, faceLine, 15);
  const body = zone(ctx, shoulderLine, 17);
  // Reconstruct the out-of-focus back of the set only where it can be
  // uncovered. Falloff across the velvet comes from the two visible wings.
  const drape = section(0, 0, W, H, (x, y, i, b, j) => {
    const v = ease(0, 1, x / W),
      s = y / H;
    const u = 1 - ease(319, 386, y);
    const leftBorder = 399 - 0.67 * max(0, y - 326);
    const nearRabbit = max(
      ease(533, 578, x) * ease(786, 738, x) * u,
      ease(leftBorder - 104, leftBorder - 24, x) * ease(214, 354, y) * ease(1065, 956, x),
      ease(315, 385, x) * ease(861, 803, x) * ease(153, 277, y),
      ease(177, 111, hypot((x - 154) * 0.93, (y - 445) * 0.9)),
      ease(474, 362, x) * ease(410, 291, y),
      ease(770, 718, y) * ease(599, 687, y) * ease(268, 182, x)
    );
    const mat = ease(847 + 76 * ease(10, 971, x), 889 + 83 * ease(10, 971, x), y);
    const back = nearRabbit * (1 - mat);
    const behind =
      53 + 29 * s + 12 * cos(12 * v - 3 * s) + 9 * sin(21 * v + 9 * s) + 10 * cos(8.5 * v + 14 * s);
    const veil = 17 * ease(350, 17, x) * ease(382, 614, y);
    const target = [behind + veil, behind * 0.118 + veil * 0.19, behind * 0.124 + veil * 0.15];
    for (let k = 0; k < 3; k++) b[j + k] = data[i + k] * (1 - back) + target[k] * back;
    b[j + 3] = 255;
  });
  const tall = section(546, 0, 786, 410, (x, y, i, b, j) => {
    const d = ease(255, 310, y) * ease(688, 626, x) + ease(306, 353, y);
    const a = max(ease(599, 580, x) * ease(247, 260, y), min(1, d));
    const repeat = index(x, 246 - abs(y - 251) * 0.56);
    const f = guard(x, min(y, 248), data, a > 0.35 ? repeat : i) * ease(573, 590, x);
    for (let k = 0; k < 3; k++) b[j + k] = data[i + k] * (1 - a) + data[repeat + k] * a;
    b[j + 3] = upright[i + 3] * f;
  });
  const dropped = section(700, 272, 1036, 869, (x, y, i, b, j) => {
    let a = (flop[i + 3] / 255) * guard(x, y, data, i);
    if (x < 917 && y > 700) a *= ease(846 + (y - 723) * 0.42, 876 + (y - 723) * 0.42, x);
    // Behind the veil only the warm fur of the folded ear continues.
    const edge = min(932, 854 + (y - 420) * 0.38);
    const under = max(ease(802, 726, x), ease(edge + 6, edge - 14, x) * ease(395, 478, y));
    const start = ease(331, 388, y);
    const du = x - edge;
    const sy = 621 + 0.327 * (y - 366) + 1.9 * sin(0.1 * du);
    const sx = 940 + 0.041 * (sy - 636) + 10.9 * sin(0.089 * du - 0.017 * y);
    const fill = index(sx, sy);
    const mul = under * start;
    for (let k = 0; k < 3; k++) b[j + k] = data[i + k] * (1 - mul) + data[fill + k] * mul * 0.91;
    const mat =
      (1 - ease(778, 808, y) * ease(945, 915, x)) *
      ease(878 + (y - 724) * 0.36, 896 + (y - 724) * 0.36, x + 131 * ease(728, 566, y));
    b[j + 3] = a * ease(336, 376, y) * mat * 255;
  });
  const skull = section(245, 212, 972, 899, (x, y, i, b, j) => {
    const transition = max(ease(757, 841, x), ease(736, 827, y), ease(525, 398, y));
    let a = (h1[i + 3] * (1 - transition) + h0[i + 3] * transition) / 255;
    if (y < 405) {
      const crown = lace[i + 3] / 255;
      a = max(crown, a * ease(355, 405, y));
    }
    a *= guard(x, y, data, i);
    sample(data, i, b, j, a);
  });
  // Individual fur samples under the lower jaw. The apron sits BEHIND the
  // face, never on it. Its sampling direction follows the tuft of chest hair.
  const bib = section(0, 265, 945, 1325, (x, y, i, b, j) => {
    const v = body[i + 3] / 255;

    let a = guard(x, y, data, i) * v;
    const mat = ease(836 + 108 * ease(180, 840, x), 907 + 106 * ease(180, 840, x), y);
    const top = 390 + 0.00132 * (x - 398) ** 2;
    const horizon = ease(top - 5, top + 13, y);
    const behind = ease(325, 429, x) * horizon;
    a = a * (1 - behind) + behind;
    a *= ease(857 + 14 * ease(760, 925, y), 818 + 23 * ease(760, 925, y), x);
    a *= 1 - ease(320, 462, x) * (1 - horizon);
    a = a * (1 - mat) + mat;
    const edge = 872 + 0.092 * (x - 585) - 0.00069 * (x - 608) ** 2;
    const left = 353 + 36 * ease(618, 398, y);
    const under = ease(left - 67, left + 21, x) * ease(edge + 33, edge - 10, y);
    const shoulder = index(
      314 + 0.37 * (391 - x) + 0.17 * (631 - y),
      min(932, max(482, 462 + 0.89 * (y - 387)))
    );
    const dx = x - 546;
    const chest = index(
      x - 0.149 * dx + 4 * sin(0.008 * y + 0.064 * x),
      min(1054, 859 + (y - 652) * 0.77 + 0.047 * dx)
    );
    const mix = max(ease(382, 569, x) * ease(410, 661, y), ease(515, 802, y));
    for (let k = 0; k < 3; k++) {
      const fill = data[shoulder + k] * (1 - mix) + data[chest + k] * mix;
      b[j + k] = data[i + k] * (1 - under) + under * fill;
    }
    b[j + 3] = a * 255 * ease(943, 900, x) * ease(1325, 1304, y);
  });
  // A branch at the top of the shot frames the camera pan. Separating it
  // keeps the flower buds intact when the lens rises above the original crop.
  const blossom = section(0, 0, 592, 369, (x, y, i, b, j) => {
    sample(data, i, b, j, ease(543, 335, x) * ease(365, 240, y) * ease(405, 357, x));
  });
  return { source, blossom, original, drape, skull, bib, dropped, tall };
}
