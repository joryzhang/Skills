// Camera on a second curved rail. Moving the optical centre lets the
// locomotive lead the frame while respecting the speed of each axle.
import * as T from 'three';
import { rad, curve, range } from '../src/common.mjs';
import { countdown, wish } from '../src/time.mjs';
import { paints, carriage, engine } from '../src/rail-kit.mjs';
import { viaduct, rail, move, yaw, mileage } from '../src/viaduct.mjs';
import { steam, meetStars, lantern } from '../src/journey.mjs';
import { W, H, drift, edges, plate } from './frame.mjs';
const { sin, cos, atan } = Math;
// Second, distance, screen X of the cowcatcher, height of rail on screen.
const railCam = curve([
  [2.8, 26, 1178, 735],
  [4.81, 19, 872, 815],
  [6.43, 13.46, 588, 936],
  [8.04, 11.9, 538, 982],
  [10.29, 11.33, 538, 1015],
  [11.46, 11.72, 494, 994],
  [13.59, 15.94, 446, 891],
  [16.24, 23.3, 504, 774],
]);
const lens = curve([
  [2.8, 0.904, 453, 1498],
  [5.16, 0.651, 412, 1535],
  [6.84, 0.741, 378, 1520],
  [9.93, 0.891, 535, 1450],
  [11.87, 0.981, 512, 1423],
  [14.33, 1.238, 436, 1510],
  [16.41, 1.17, 402, 1570],
]);
export async function cinema(scale, unused, back) {
  const scene = new T.Scene();
  const gpu = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  gpu.setSize(W * scale, H * scale, false);
  const camera = new T.PerspectiveCamera(40, 2, 0.33, 117);
  const mat = paints(),
    train = engine(mat),
    bridge = viaduct(scene, mat);
  const cars = range(6, (i) => carriage(mat, 102 + i));
  for (const o of [train.group, ...cars]) scene.add(o);
  const mist = steam(true),
    stars = meetStars(),
    flakes = drift(4173, 836);
  function project(v) {
    const z = -v.clone().applyMatrix4(camera.matrixWorldInverse).z;
    const p = v.project(camera);
    return [(1 + p.x) * 1152, (1 - p.y) * 576, z];
  }
  const at = (o, x, y, z) => project(o.localToWorld(new T.Vector3(x, y, z)));
  return (c, t) => {
    const s = mileage(t),
      [d, x, y] = railCam(t),
      [az, h, focal] = lens(t);
    const a = yaw(s),
      p = rail(s);
    mat.uniforms.run.value = s;
    mat.uniforms.now.value = t;
    camera.position.set(
      p[0] + 3.401 * sin(a) + sin(a + az) * d,
      ((y - h) * d) / focal,
      p[2] + 3.401 * cos(a) + cos(a + az) * d,
    );
    camera.rotation.set(0, a + az, 0.0025 * sin(1.3 * t), 'YXZ');
    camera.fov = (2 * atan(576 / focal)) / rad;
    camera.setViewOffset(W, H, 1152 - x, 576 - h, W, H);
    camera.updateMatrixWorld(true);
    bridge(s);
    move(train.group, s);
    train.travel(s);
    cars.forEach((car, i) => move(car, s - (i + 1) * 7.43));
    const gun = at(train.group, 0, 4.895, 1.805),
      lamp = at(train.group, 0, 3.673, 3.305),
      badge = at(train.group, 0, 2.245, 3.51);
    plate(c, back, 1.105 + 0.019 * sin(0.49 * t), 82 * sin(0.21 * t - 2), 22 * cos(0.35 * t));
    stars(c, t);
    flakes(c, t, false, 1.17, 0.84);
    mist(c, t, project, gun);
    gpu.render(scene, camera);
    c.drawImage(gpu.domElement, 0, 0, W, H);
    lantern(c, t, lamp, badge, gun, train, cars, at);
    flakes(c, t, true, 1.71, 0.94);
    edges(c, '#160931', 0.38);
    if (!c.clean) countdown(c, t, 295, 206, 123, 'train');
    if (!c.clean) wish(c, t, 363, 161, 453, '下一站，春天', 3, 0.52);
    return { lamp, gun, badge };
  };
}
