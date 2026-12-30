// One absolute-time rig for the live canvas, offline renderer and contact checks.
// Lengths are millimetre-like scene units, calibrated to 1 px on the focus plane.
import * as T from 'three';
import { samplePath } from './motion.mjs';

export const W = 1086,
  H = 1448,
  distance = 3860;
const { sin, cos, PI, max, min, exp } = Math;
export const rad = PI / 180;
export function ease(a, b, t) {
  const u = min(1, max(0, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
}
export function bell(t, p, w) {
  return exp(-(((t - p) / w) ** 2));
}
export function curve(rows) {
  const keys = rows.map(([t, ...p]) => ({ t, p }));
  return (t) => samplePath(keys, t);
}
export function unproject(x, y, z) {
  const k = 1 - z / distance;
  return new T.Vector3((x - W / 2) * k, (H / 2 - y) * k, z);
}
export function lens() {
  const camera = new T.PerspectiveCamera((360 / PI) * Math.atan(H / 2 / distance), W / H, 50, 7300);
  camera.position.z = distance;
  return camera;
}
// Local yaw, pitch and side tilt. The shoulders settle after the skull.
const listen = curve([
  [0, 0, 0, 0],
  [0.37, 1, -1.6, -0.85],
  [0.82, -2.4, 1.6, 3.5],
  [1.27, -2.2, 1, 3.35],
  [1.78, -8.5, 4.1, 12],
  [2.13, -10, 5, 13],
  [2.6, -10.7, 3.9, 13.75],
  [3.16, -15.8, 1.5, 21],
  [3.56, -15.1, 0.05, 20.24],
  [4.17, -13, -5.1, 16.5],
  [4.53, -12.6, -5.21, 16.8],
  [4.94, -10.4, -6, 12.4],
  [5.24, -11.3, -5, 12.5],
  [5.68, -8.5, -3.75, 10],
  [5.95, -8.1, -4.1, 10.3],
  [6.29, -4.1, 1.65, 3.1],
  [6.58, -4.25, 0.55, 3.55],
  [7.17, -10.2, 7.5, 8.4],
  [7.64, -8, 10, 11.6],
  [8.25, 1.6, 12.1, 17.45],
  [8.62, 6.8, 10.9, 16.8],
  [9.14, 12.75, 4.1, 4.5],
  [9.48, 13.2, 2.6, 4.3],
  [9.96, 11.7, -3, -3.8],
  [10.22, 10.3, -4, -3.35],
  [10.93, 2.4, -6, 2],
  [11.36, -3.25, -2.8, 4.7],
  [11.82, -5.15, 2.7, 6.6],
  [12.16, -5.3, 2.4, 6.4],
  [12.53, -4, 5.6, 11.6],
  [13.08, -4.5, 4.9, 12.25],
  [13.48, -5.4, 4.85, 12.7],
  [14.08, -3.92, -1.7, 15.7],
  [14.42, -3.7, -2.5, 15.6],
  [14.99, -2.63, 3.36, 10.65],
  [15.54, -2.19, 3.05, 9.64],
  [16.15, -2.5, 2.45, 9.8],
]);
// Shift the head's centre of mass in all three axes. +z approaches the lens.
const reach = curve([
  [0, 0, 0, 0],
  [0.41, 0.35, -7, -5],
  [0.91, -1, 7, 5],
  [1.41, -3, 7, 8],
  [2.35, -24, 16, 27],
  [3.42, -45, 4, 47],
  [4.35, -48, -23, 81],
  [5.3, -47, -27, 128],
  [5.95, -37, -21, 134],
  [6.34, -11, 6, 41],
  [6.75, -12, 5, 38],
  [7.44, -27, 31, 57],
  [8.21, -1, 38, 68],
  [9.27, 35, 16, 44],
  [10.19, 29, -11, 48],
  [11.15, -5, -20, 93],
  [11.96, -17, 2, 116],
  [12.66, -19, 17, 97],
  [13.43, -15, 13, 104],
  [14.36, -15, -11, 88],
  [15.24, -9, 8, 73],
  [16.25, -11, 6, 67],
]);
// Absolute ear flicks are separate from the skull. A two-joint pinna swivels
// at its base before the soft tip catches up. The other ear acts as a pendulum.
const cock = curve([
  [0, 0, 0, 0],
  [0.143, 0, 0, 0],
  [0.303, 16, 11, -17],
  [0.455, 10, 4, -7],
  [0.66, 13.2, 3, -8],
  [1.27, 10, 5, -12],
  [1.82, 18, 9, -23],
  [2.37, 16, 7, -20],
  [2.78, 19, 11, -22],
  [3.41, 8, 14, -3],
  [3.86, 12, 12, -10],
  [4.7, 17, 21, -16],
  [4.98, 22, 29, -28],
  [5.18, 16, 22, -17],
  [5.56, 18.5, 25, -18],
  [6.04, 17, 26, -14],
  [6.33, 2, 16, 7],
  [6.63, 7, 11, 3],
  [6.91, 3, 9, 0],
  [7.27, 10, 4, -14],
  [7.68, 7, 1, -12],
  [8.07, 3, -3, -2],
  [8.69, -8, -7, 9],
  [9.25, -10, 2, 16],
  [9.93, -14, 8, 20],
  [10.37, -7, 3, 13],
  [11.26, 7, 6, -5],
  [11.92, 8, 3, -8],
  [12.28, 18, 12, -19],
  [12.48, 13, 7, -13],
  [12.86, 15, 9, -16],
  [13.54, 14, 11, -13],
  [14.36, 18, 15, -15],
  [15.32, 11, 6, -12],
  [16.25, 11.5, 7, -10],
]);
const cameraKeys = curve([
  [0, 0, 0, 0],
  [0.76, -0.55, 5, -12],
  [1.6, 5, 34, -30],
  [2.97, 10, 50, 70],
  [4.11, 13, 60, 167],
  [5.71, 5, 62, 285],
  [6.37, 1, 69, 244],
  [7.52, -17, 85, 96],
  [8.54, 10, 121, 8],
  [9.83, 18, 69, 67],
  [11.7, 8, 66, 163],
  [13.72, 5, 46, 151],
  [15.99, 0, 50, 35],
]);
const view = curve([
  [0, 0, 0, 0],
  [2.9, 45, -24, 0],
  [5.76, 71, 22, 0.48],
  [8.43, 3, 72, -0.31],
  [10.21, -64, 35, -0.39],
  [12.5, -33, 17, 0.1],
  [16, 0, 2, 0],
]);
const sniffs = [
  // onset, inter-sniff period, peak displacement
  [0.26, 0.42, 0.49],
  [0.715, 0.29, 0.51],
  [1.05, 0.33, 0.64],
  [1.406, 0.275, 0.77],
  [1.737, 0.341, 0.44],
  [2.214, 0.24, 0.66],
  [2.477, 0.262, 0.78],
  [2.757, 0.27, 0.9],
  [3.09, 0.406, 0.46],
  [3.738, 0.24, 0.69],
  [3.983, 0.24, 0.8],
  [4.25, 0.26, 0.88],
  [4.59, 0.24, 0.91],
  [4.83, 0.21, 0.88],
  [5.043, 0.204, 1],
  [5.259, 0.197, 1],
  [5.47, 0.24, 0.91],
  [5.726, 0.259, 0.79],
  [6.04, 0.21, 0.61],
  [6.48, 0.45, 0.38],
  [7.177, 0.32, 0.43],
  [7.577, 0.3, 0.41],
  [8.02, 0.285, 0.49],
  [8.46, 0.42, 0.35],
  [9.14, 0.31, 0.54],
  [9.513, 0.265, 0.61],
  [9.789, 0.28, 0.77],
  [10.103, 0.292, 0.89],
  [10.63, 0.32, 0.58],
  [11.05, 0.24, 0.74],
  [11.295, 0.251, 0.86],
  [11.58, 0.24, 1],
  [11.844, 0.224, 0.97],
  [12.09, 0.23, 0.82],
  [12.47, 0.285, 0.72],
  [12.8, 0.315, 0.65],
  [13.319, 0.29, 0.49],
  [13.68, 0.42, 0.43],
  [14.3, 0.51, 0.38],
  [14.96, 0.28, 0.73],
  [15.25, 0.289, 0.78],
  [15.582, 0.415, 0.6],
];
function twitch(t) {
  let f = 0;
  for (const [start, len, amp] of sniffs) {
    const u = (t - start) / len;
    if (u <= 0 || u >= 1) continue;
    f += amp * (u < 0.38 ? ease(0, 0.38, u) : ease(1, 0.38, u));
  }
  return f;
}
export function closeLid(t) {
  let k = 0;
  for (const [start, shut, hold, release, depth] of [
    [0.38, 0.079, 0.02, 0.131, 0.9],
    [3.424, 0.107, 0.044, 0.151, 1],
    [6.159, 0.077, 0.07, 0.155, 1],
    [8.801, 0.093, 0.017, 0.104, 0.63],
    [11.906, 0.078, 0.042, 0.204, 0.97],
    [13.54, 0.232, 0.498, 0.388, 1],
  ]) {
    k += depth * ease(start, start + shut, t) * ease(start + shut + hold + release, start + shut + hold, t);
  }
  return k;
}
const neck = unproject(584, 614, 141);
const axis = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(-y * rad, x * rad, z * rad, 'YXZ'));
function chest(t) {
  const c =
    2 * PI * (t * 0.653 + 0.064 * sin(2.66 * t) + 0.127 * ease(4, 6, t) - 0.173 * ease(11.25, 14.58, t));
  return (0.91 + 0.09 * sin(3.24 * t)) * sin(c) + 0.155 * sin(2 * c);
}
export function pose(t, camera, loop = false) {
  // For the moving cover, let go of the butterfly and return to the
  // original joint positions along a new path. Never run a shot backwards.
  const rest = loop ? ease(15.973, 14.41, t) : 1;
  const release = loop ? ease(14.52, 15.36, t) * ease(15.987, 15.38, t) : 0;
  const [a, b, c] = listen(t);
  const yaw = a * rest - 5.7 * release,
    pitch = b * rest + 1.37 * release,
    roll = c * rest;
  const head = reach(t).map((d) => d * rest),
    weight = reach(t - 0.175).map((d) => d * rest);
  head[0] -= 8.6 * release;
  const breath = chest(t) * rest,
    sniff = twitch(t) * rest,
    chin = twitch(t - 0.064) * rest;
  const active = ease(0, 0.625, t) * rest;
  const lift = breath * 3.65 + sniff * 0.12;
  const neckQ = axis(
    yaw + 0.32 * breath,
    pitch + 0.47 * breath + 0.015 * sniff,
    roll + active * 0.31 * sin(3.88 * t)
  );
  const shift = new T.Vector3(head[0] + 1.67 * breath, head[1] + lift, head[2] + 4.64 * breath);
  const centre = neck.clone().add(shift);
  const offset = centre.clone().sub(neck.clone().applyQuaternion(neckQ));
  const transform = new T.Matrix4().makeRotationFromQuaternion(neckQ).setPosition(offset);
  const [ear, back, turn] = cock(t - 0.036).map((d) => d * rest);
  const [tip, tipBack] = cock(t - 0.135).map((d) => d * rest);
  const old = listen(t - 0.17).map((d) => d * rest),
    catchUp = reach(t - 0.158).map((d) => d * rest);
  const lagZ = 0.67 * (old[2] - roll) + 0.085 * (catchUp[0] - head[0]);
  const lagY = 0.56 * (old[0] - yaw);
  const earQ = axis(turn - release * 5, back + 0.85 * breath, ear + lagZ * 0.73 + release * 6);
  const tipQ = axis(0, 0.84 * (tipBack - back), 0.74 * (tip - ear) + lagZ * 0.48);
  const foldQ = axis(lagY + 0.65 * breath, -0.49 * lagZ, -0.45 * roll + lagZ + active * 1.35 * sin(4.4 * t));
  const settle = loop ? ease(15.95, 12.29, t) : 1;
  const [cx, cy, dolly] = cameraKeys(t).map((d) => d * settle),
    [orbit, up, bank] = view(t).map((d) => d * settle);
  const target = new T.Vector3(cx, cy, 0);
  camera.position.set(cx + orbit, cy + up, distance - dolly);
  camera.lookAt(target);
  camera.rotateZ(bank * rad);
  camera.updateMatrixWorld();
  return {
    t,
    rest,
    loop,
    transform,
    centre,
    target,
    yaw,
    pitch,
    roll,
    weight,
    breath,
    sniff,
    chin,
    earQ,
    tipQ,
    foldQ,
    swish: twitch(t - 0.132) * rest,
    lagZ,
    lagY,
    lids: [closeLid(t), closeLid(t - 0.014)],
  };
}
