import * as T from 'three';
import { rng, range, rad, TAU, sm, mix } from './common.mjs';
import { Batch, color as C } from './rail-kit.mjs';
const { sin, cos, abs, PI, sqrt } = Math;
const radius = 61;
export const yaw = (s) => -s / radius;
export function rail(s, x = 0, y = 0) {
  const a = yaw(s);
  return [(radius + x) * cos(a) - radius, y, -(radius + x) * sin(a)];
}
export function move(obj, dist) {
  obj.rotation.y = yaw(dist);
  obj.position.set(...rail(dist));
}
export function mileage(t) {
  // Train travels 61.43 metres in the shot. The steam beats and rods use
  // the same integral of the changing velocity, with no slip on the rail.
  return 3.36 * t - 0.31 * sin(0.72 * t);
}
function span(b, start, r) {
  const step = 8.8,
    R = 3.46,
    center = start + step / 2;
  const paint = [0x8a5150, 0x9a614e, 0xae6753, 0x905659, 0x6c444e, 0x8f5041, 0xa46559];
  const arch = [0xca8a6d, 0xe0a391, 0xc28670, 0xe79c7d, 0xbd7565, 0xeba480];
  const choose = (a) => a[Math.floor(r() * a.length)];
  const block = (lo, hi, y0, y1, d, col) =>
    b.face([rail(lo, d, y0), rail(hi, d, y0), rail(hi, d, y1), rail(lo, d, y1)], col);
  const tread = (lo, hi, l, h, u, v, col) =>
    b.face([rail(lo, l, u), rail(hi, l, u), rail(hi, h, v), rail(lo, h, v)], col);
  const rowH = 0.323;
  for (let side of [-1, 1]) {
    const wall = side * 2.046;
    for (let j = 0; j < 4; j++) {
      block(start + j * 2.2, start + (j + 1) * 2.2, -2.23, -0.396, wall, 0x643548);
    }
    for (let j = 0; j < 5; j++) {
      let a = start;
      while (a < start + step - 0.008) {
        const end = Math.min(a + 0.52 + 0.66 * r(), start + step);
        const y = -0.451 - j * rowH;
        block(a + 0.006, end - 0.012, y - rowH + 0.033, y, wall + 0.008 * side, choose(paint));
        a = end;
      }
    }
    for (let i = 0; i < 22; i++) {
      const rad = (k, extra = 0) =>
        rail(
          center - (R + extra) * cos((k * PI) / 22),
          wall + side * (extra ? 0.024 : 0),
          -5.76 + (R + extra) * sin((k * PI) / 22),
        );
      const lo = center - R * cos((i * PI) / 22),
        hi = center - R * cos(((i + 1) * PI) / 22);
      b.face([rad(i), rad(i + 1), rail(hi, wall, -2.048), rail(lo, wall, -2.048)], choose(paint));
      const f = i === 10 || i === 11 ? 0.686 : 0.511;
      b.face(
        [rad(i - 0.001, 0.02), rad(i + 0.994, 0.02), rad(i + 0.994, f), rad(i - 0.001, f)],
        choose(arch),
      );
      if (side > 0) {
        const q = rad(i),
          p = rad(i + 1);
        b.face([q, p, rail(hi, -2.045, p[1]), rail(lo, -2.045, q[1])], 0x523042);
      }
    }
    block(start, start + 0.95, -5.803, -2.17, wall, 0x92564c);
    block(start + 7.85, start + 8.8, -5.803, -2.17, wall, 0x92564c);
    block(start - 0.982, start + 0.982, -46, -5.73, wall, 0x774954);
    for (let j = 0; j < 23; j++) {
      const d = -2.36 - j * 0.391;
      block(
        start - 0.945,
        start - 0.243 + 0.407 * (j % 2),
        d - 0.369,
        d,
        wall + 0.007 * side,
        choose(paint),
      );
      block(
        start - 0.225 + 0.407 * (j % 2),
        start + 0.931,
        d - 0.369,
        d,
        wall + 0.008 * side,
        choose(paint),
      );
    }
    for (let j = 0; j < 5; j++) {
      const a = start + (j * step) / 5,
        d = a + step / 5;
      block(a, d, -0.63, -0.281, side * 2.22, 0xd0b3c9);
      block(a, d, -0.73, -0.62, side * 2.198, 0x8e6479);
      block(a, d, -0.294, -0.157, side * 2.247, C.snow);
      tread(a, d, side * 1.428, side * 2.247, -0.2, -0.153, C.snowLight);
    }
    for (let i = 0; i < 40; i++) {
      const z = start + (i * step) / 40,
        c = rail(z, 2.144 * side, -0.158 - 0.052 * sin(0.48 * i));
      b.ball(...c, 0.217, 0.105 + r() * 0.124, 0.318, i % 3 ? C.snow : C.snowLight, 5);
    }
  }
  for (const s of [-0.951, 0.951]) {
    b.face(
      [
        rail(start + s, -2.043, -5.762),
        rail(start + s, 2.043, -5.762),
        rail(start + s, 2.043, -46),
        rail(start + s, -2.043, -46),
      ],
      0x523549,
    );
  }
  for (let i = 0; i < 10; i++) {
    const a = start + i * 0.88;
    tread(a, a + 0.882, -2.09, 2.09, -0.213, -0.213, C.snowShade);
    for (const x of [-0.984, 0.984]) {
      block(a, a + 0.881, -0.213, -0.011, x + 0.081, 0x372a36);
      block(a, a + 0.881, -0.212, -0.011, x - 0.081, 0x51425d);
      tread(a, a + 0.881, x - 0.1, x + 0.1, -0.009, -0.009, 0xffdc92);
    }
    for (let q of [a, a + 0.441]) {
      tread(q + 0.075, q + 0.282, -1.58, 1.58, -0.166, -0.166, 0x815255);
      tread(q + 0.102, q + 0.249, -0.87, 0.87, -0.161, -0.161, i % 3 ? 0xe3ccd7 : 0xc4acb8);
    }
  }
}
export function viaduct(scene, mat) {
  const arches = [],
    r = rng(52027);
  for (let i = -6; i < 11; i++) {
    const b = new Batch();
    span(b, 8.8 * i, r);
    const mesh = b.object(mat);
    scene.add(mesh);
    arches.push([mesh, 8.8 * i]);
  }
  return (distance) => {
    for (const [m, s] of arches) m.visible = s < distance + 35 && s > distance - 60;
  };
}
