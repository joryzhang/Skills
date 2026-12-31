import * as T from 'three';
import {
  W,
  H,
  rad,
  curve,
  rng,
  range,
  lim,
  sm,
  flurries,
  filmEdges,
  halo,
  sparkle,
  disc,
  lightDust,
  bell,
} from './common.mjs';
import { countdown, wish } from './time.mjs';
import { paints, carriage, engine } from './rail-kit.mjs';
import { viaduct, rail, move, yaw, mileage } from './viaduct.mjs';
import { steam, meetStars, lantern, spruce } from './journey.mjs';
const { sin, cos, PI, sqrt, max, min } = Math;
// The camera follows the track, then arcs out over the valley. Landmarks
// here are calibrated to the front of the boiler in screen space.
const shot = curve([
  [0, 31, 705, 886],
  [1.8, 27, 621, 916],
  [3.6, 18.8, 467, 997],
  [5.86, 12.7, 346, 1090],
  [7.37, 12.08, 355, 1121],
  [8.84, 13.08, 379, 1079],
  [10.28, 11.82, 346, 1134],
  [11.78, 11.41, 325, 1143],
  [13.88, 12.94, 238, 1116],
  [15.41, 16.32, 213, 1072],
  [18.36, 21.1, 248, 1015],
]);
const optics = curve([
  [0, 0.696, 511, 1623],
  [2.56, 0.544, 506, 1660],
  [4.7, 0.436, 514, 1687],
  [6.99, 0.641, 508, 1690],
  [8.9, 0.69, 468, 1670],
  [10.42, 0.634, 529, 1661],
  [11.9, 0.573, 563, 1644],
  [14.59, 0.927, 486, 1627],
  [18.36, 0.865, 457, 1628],
]);
export async function cinema(width, photo, back) {
  const scene = new T.Scene();
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setSize(width, (4 * width) / 3, false);
  const camera = new T.PerspectiveCamera(46, W / H, 0.31, 109);
  const mat = paints(),
    train = engine(mat),
    bridge = viaduct(scene, mat);
  const cars = range(6, (i) => carriage(mat, 102 + i));
  for (const m of [train.group, ...cars]) scene.add(m);
  const edges = filmEdges(0.31, '#180734');
  const snow = flurries(9851, 452, true),
    mist = steam(),
    sky = meetStars(),
    trees = spruce();
  function view(t, s) {
    const [d, x, y] = shot(t),
      [az, horizon, focal] = optics(t);
    const a = yaw(s) + az,
      p = rail(s);
    const offset = ((543 - x) * d) / focal;
    const h = ((y - horizon) * d) / focal;
    const origin = new T.Vector3(...p).add(new T.Vector3(3.401 * sin(yaw(s)), 0, 3.401 * cos(yaw(s))));
    camera.position.set(
      origin.x + sin(a) * d + cos(a) * offset,
      h,
      origin.z + cos(a) * d - sin(a) * offset,
    );
    camera.rotation.set(-Math.atan((724 - horizon) / focal), a, 0.0031 * sin(1.2 * t), 'YXZ');
    camera.fov = (2 * Math.atan(724 / focal)) / rad;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }
  function projected(v) {
    const k = v.clone().applyMatrix4(camera.matrixWorldInverse);
    const s = v.project(camera);
    return [((1 + s.x) * W) / 2, ((1 - s.y) * H) / 2, -k.z];
  }
  const objectAt = (o, x, y, z) => projected(o.localToWorld(new T.Vector3(x, y, z)));
  return (c, t) => {
    const s = mileage(t);
    mat.uniforms.run.value = s;
    mat.uniforms.now.value = t;
    view(t, s);
    bridge(s);
    move(train.group, s);
    train.travel(s);
    for (let i = 0; i < cars.length; i++) move(cars[i], s - (i + 1) * 7.43);
    const gun = objectAt(train.group, 0, 4.895, 1.805),
      lamp = objectAt(train.group, 0, 3.673, 3.305),
      badge = objectAt(train.group, 0, 2.245, 3.51);
    const scale = 1.1 + 0.028 * sin(t * 0.36);
    c.drawImage(
      back,
      543 * (1 - scale) + 41 * cos(0.33 * t),
      724 * (1 - scale) + 29 * sin(0.41 * t),
      W * scale,
      H * scale,
    );
    sky(c, t);
    snow(c, t, { wind: -54, speed: 1.21, front: false, opacity: 0.758 });
    mist(c, t, projected, gun);
    renderer.render(scene, camera);
    c.drawImage(renderer.domElement, 0, 0, W, H);
    lantern(c, t, lamp, badge, gun, train, cars, objectAt);
    trees(c, t, s);
    snow(c, t, { wind: -93, speed: 1.36, front: true, opacity: 0.84 });
    c.drawImage(edges, 0, 0, W, H);
    countdown(c, t, 529, 189, 104, 'train');
    wish(c, t, 562, 154, 397, '下一站，春天', 3, 0.2);
    return { gun, lamp, badge };
  };
}
