// The insect arcs round the cheek and over the ear, then comes to rest.
// Positions in the free-flight score use portrait coordinates + distance.
import * as T from 'three';
import { W, H, curve, ease, bell, unproject } from './acting.mjs';
import { makeButterfly } from './butterfly.mjs';
const { cos, sin, max, min, PI, sqrt } = Math;
const route = curve([
  [0, 181, 483, 245],
  [0.82, 181, 483, 245],
  [1.23, 204, 386, 278],
  [1.62, 259, 363, 292],
  [1.99, 213, 442, 336],
  [2.36, 192, 573, 359],
  [2.83, 142, 586, 376],
  [3.22, 146, 488, 436],
  [3.67, 229, 561, 407],
  [4.04, 245, 702, 409],
  [4.41, 284, 787, 472],
  [4.78, 325, 789, 495],
  [5.22, 344, 827, 514],
  [5.55, 364, 792, 524],
  [5.93, 394, 815, 528],
  [6.26, 350, 734, 522],
  [6.72, 166, 531, 376],
  [7.29, 220, 255, 261],
  [7.72, 368, 156, 235],
  [8.09, 583, 109, 269],
  [8.52, 778, 141, 301],
  [9.07, 931, 353, 357],
  [9.41, 960, 543, 384],
  [9.85, 895, 683, 412],
  [10.23, 808, 816, 532],
  [10.53, 706, 897, 639],
  [10.92, 516, 928, 783],
  [11.21, 400, 865, 735],
  [11.51, 435, 747, 639],
  [11.89, 498, 751, 612],
]);
const banking = curve([
  [0, 0.61, 1, 191],
  [0.84, 0.61, 1, 191],
  [1.3, 0.28, 0.53, 177],
  [1.57, 1.12, 0.47, 168],
  [2.17, 1.91, 0.66, 163],
  [2.83, 0.31, 0.52, 158],
  [3.42, 0.91, 0.85, 174],
  [4.06, 1.85, 0.56, 164],
  [4.62, 1.34, 0.82, 149],
  [5.24, 1.52, 0.94, 138],
  [5.93, 1.19, 0.81, 155],
  [6.37, -0.85, -0.42, 201],
  [6.89, 0.1, 0.06, 226],
  [7.31, 0.65, 0.35, 174],
  [7.87, 1.42, 0.74, 161],
  [8.38, 1.55, 0.5, 158],
  [8.84, 2.61, 0.52, 149],
  [9.71, 3.88, -0.75, 158],
  [10.3, 4.31, -0.83, 176],
  [10.76, 4.53, -0.46, 215],
  [11.26, 5.82, -0.21, 201],
  [11.69, 7.4, 0.79, 160],
  [11.92, 7.64, 0.99, 147],
]);
const home = curve([
  [14.42, 541, 713, 586],
  [14.82, 367, 753, 534],
  [15.17, 236, 556, 435],
  [15.42, 195, 438, 334],
  [15.744, 181, 483, 245],
]);
const turnHome = curve([
  [14.42, 1.36, 0.99, 147],
  [14.73, -0.41, 0.28, 161],
  [15.14, -0.72, -0.47, 196],
  [15.49, 0.07, 0.49, 182],
  [15.72, 0.61, 1, 191],
]);
function free(t) {
  const [x, y, z] = route(t),
    k = ease(0.75, 1.47, t) * ease(11.73, 11.26, t);
  return unproject(
    x + k * (6 * sin(10.86 * t) + 4 * sin(t * 6.81)),
    y + k * (5.9 * sin(13.24 * t) + 4.8 * cos(7.3 * t)),
    z
  );
}
function paper(w, h) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  return el.getContext('2d');
}
function lightDisc() {
  const c = paper(192, 192),
    g = c.createRadialGradient(96, 96, 0, 96, 96, 96);
  [
    [0, '#fff6ce'],
    [0.068, '#ffd985ec'],
    [0.28, '#ffb34a73'],
    [0.65, '#ff73161f'],
    [1, '#ff752700'],
  ].forEach(([k, v]) => g.addColorStop(k, v));
  c.fillStyle = g;
  c.fillRect(0, 0, 192, 192);
  return c.canvas;
}
export function encounter(original) {
  const butterfly = makeButterfly(),
    disc = lightDisc();
  let seed = 401;
  const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const motes = Array.from({ length: 174 }, () => [r(), r(), r(), r(), r()]);
  // A print of the original insect occupies the first fraction of a second.
  const pin = paper(332, 324);
  pin.drawImage(original, 0, -276);
  pin.globalCompositeOperation = 'destination-in';
  const edge = pin.createRadialGradient(155, 164, 98, 155, 164, 153);
  edge.addColorStop(0, 'white');
  edge.addColorStop(1, 'transparent');
  pin.fillStyle = edge;
  pin.fillRect(0, 0, 332, 324);
  function placement(t, state) {
    const { s, nose, project } = state;
    const flyingHome = s.loop && t >= 14.42;
    const [dir, bank, width] = flyingHome ? turnHome(t) : banking(t);
    const touch = ease(11.42, 11.87, t) * (flyingHome ? ease(14.91, 14.42, t) : 1);
    // The thorax, and therefore both front tarsi, inherit the bridge of the
    // nose in world space. No integration or frame-to-frame smoothing is used.
    const seat = nose
      .clone()
      .add(new T.Vector3(-7, 25, 3).transformDirection(s.transform).multiplyScalar(26));
    const pos = (flyingHome ? unproject(...home(t)) : free(t)).lerp(seat, touch);
    const [x, y] = project(pos),
      emerge = ease(0.35, 0.74, t) * (s.loop ? ease(15.93, 15.58, t) : 1);
    return {
      pos,
      x,
      y,
      width: width * (1 + 0.061 * sin(3.42 * t) * ease(0.86, 1.24, t) * (1 - touch)),
      emerge,
      touch,
      bank,
      dir:
        dir + ease(0.9, 1.43, t) * (0.106 * sin(6.8 * t) * (1 - touch) - (touch * 0.52 * s.roll * PI) / 180),
    };
  }
  function draw(c, t, state, m) {
    const { x, y, width, emerge, touch } = m;
    const { project, s } = state;
    if (emerge < 1) {
      c.save();
      c.globalAlpha = 1 - emerge;
      c.drawImage(pin.canvas, 0, 276);
      c.restore();
    }
    if (t < 0.22) return;
    c.save();
    c.globalCompositeOperation = 'lighter';
    function glow(px, py, size, k) {
      c.globalAlpha = max(0, min(1, k));
      c.drawImage(disc, px - size, py - size, 2 * size, 2 * size);
    }
    const trail = ease(0.82, 1.6, t) * ease(12.85, 11.07, t);
    const path = Array.from({ length: 27 }, (_, i) => project(free(t - i / 30)));
    for (let j = 0; j < motes.length; j++) {
      const [a, b, d, e, f] = motes[j];
      if (j < 65) {
        const px = a * W + 25 * sin(t * 0.78 + b * 6),
          py = (2 * H + b * H - 13 * t * (1.13 + e)) % H;
        const k =
          s.rest *
          ease(0.39, 1.67, t) *
          (0.5 + 0.5 * cos(3.09 * t + d * 15)) *
          (0.15 + 0.7 * ease(251, 514, Math.abs(px - 543)));
        glow(px, py, j % 3 === 1 ? 3 + d * 7 : 11 + f * f * 54, k * (j % 3 === 1 ? 0.68 : 0.23));
      }
      if (trail > 0) {
        const [px, py] = path[Math.floor(26 * e)];
        const a1 = 6.283 * a + 0.51 * t,
          dr = (28 + 68 * e) * sqrt(b);
        const alpha =
          trail * (1 - e) ** 1.3 * (0.55 + 0.45 * sin(t * 11 + b * 15)) * (0.5 + 0.5 * bell(t, 7.7, 1.6));
        glow(px + cos(a1) * dr, py + sin(a1) * dr + e * e * 79, 3 + d ** 4 * 14, alpha);
      }
    }
    const glimmer = 0.63 * bell(t, 0.56, 0.143);
    glow(x - 6, y - 5, width * 0.937, 0.15 * (1 - 0.63 * touch) * emerge + glimmer * 0.61);
    glow(x - 18, y - 17, width * 0.41, 0.237 * emerge + glimmer * 0.49);
    c.restore();
    if (!emerge) return;
    c.save();
    c.globalAlpha = emerge;
    if (touch > 0.3) {
      c.save();
      c.translate(x - 3, y + 15);
      c.scale(1, 0.34);
      c.globalAlpha = touch * 0.57;
      const sh = c.createRadialGradient(0, 0, 0, 0, 0, 29);
      sh.addColorStop(0, '#582313');
      sh.addColorStop(1, '#72251200');
      c.fillStyle = sh;
      c.fillRect(-30, -30, 60, 60);
      c.restore();
    }
    const age = max(0, t - 11.84) * (s.loop ? ease(15.34, 14.6, t) : 1);
    const release = s.loop ? max(0, t - 14.49) : 0;
    const clock = (min(11.18, max(0, t - 0.66)) + release) * 1.14;
    butterfly(c, clock, x, y, width, m.dir, m.bank, age);
    c.restore();
  }
  return { placement, draw };
}
