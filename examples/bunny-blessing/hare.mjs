// A jointed rabbit made of luminous dust. World units are pixels at the focus plane.
import * as T from 'three';
import { samplePath } from './motion.mjs';
const { sin, cos, PI, abs, min, max, sqrt } = Math;
const v = (...p) => new T.Vector3(...p);
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
const clamp = (x) => max(0, min(1, x));
function smooth(a, b, x) {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
}
const keys = (data) => data.map(([t, ...p]) => ({ t, p }));
const track = keys([
  [2.9, -170, 0.68, -0.18],
  [3.8, 290, 0.94, -0.24],
  [4.58, 400, 1.2, -0.47],
  [5.14, 399, 1.035, -0.22],
  [5.87, 482, 0.99, 0.045],
  [6.59, 394, 1.04, -0.07],
  [7.15, 435, 1.05, -0.12],
  [7.79, 484, 1.14, -0.24],
  [8.4, 505, 1.12, -0.08],
  [9.02, 449, 0.95, 0.1],
  [9.85, 371, 1.1, -0.37],
  [10.34, 420, 1.16, -0.54],
  [11.15, 430, 1.28, -0.76],
  [11.96, 600, 2, -1.13],
]);
export const leaps = [
  [5.16, 5.82, 165],
  [6.07, 6.63, 118],
  [6.91, 8.1, 261],
  [8.28, 8.87, 166],
  [9.1, 9.78, 131],
  [10.33, 11.82, 159],
];
// Each pose contains the lift angle, extension and tuck of the spine,
// then local wrist and ankle targets for the leading hind and forelimb.
const spine = keys([
  [0, 0, 0, 0],
  [0.135, 0.34, 0.7, 0.18],
  [0.36, 0.22, 1, 0.04],
  [0.55, 0.02, 0.92, 0.18],
  [0.73, -0.235, 0.67, 0.46],
  [0.915, -0.34, 0.36, 0.63],
  [1, -0.24, 0.22, 0.74],
  [1.15, 0, -0.28, 1],
  [1.28, 0.18, 0.25, 0.31],
  [1.4, 0, 0, 0],
]);
const hind = keys([
  [0, 11, -103, 0.16],
  [0.11, -107, -106, 0.55],
  [0.28, -169, -50, 0.25],
  [0.48, -147, -23, 0.36],
  [0.71, -74, -40, 0.76],
  [0.94, 11, -71, 1.07],
  [1.11, 58, -83, 0.28],
  [1.21, 31, -94, 0.09],
  [1.4, 11, -103, 0.16],
]);
const fore = keys([
  [0, 33, -95, 0.98],
  [0.2, 106, -74, 0.31],
  [0.39, 142, -31, -0.03],
  [0.54, 113, -55, 0.3],
  [0.73, 89, -101, 0.81],
  [0.95, 65, -123, 1.1],
  [1.06, 25, -96, 0.25],
  [1.2, -41, -75, 0.31],
  [1.4, 33, -95, 0.98],
]);
export function motion(t) {
  const [x, s, yaw] = samplePath(track, t);
  let phase = 0,
    air = 0,
    n = 0;
  for (const [a, b, h] of leaps) {
    if (t < a) break;
    n++;
    phase = (t - a) / (b - a);
    if (t < b) air = h * 4 * phase * (1 - phase);
    else phase = 1 + 0.4 * clamp((t - b) / (leaps[n]?.[0] - b || 0.25));
  }
  const wake = smooth(4.85, 5.155, t),
    end = smooth(9.82, 10.08, t);
  const rest = 1 - wake + end * (1 - smooth(10.15, 10.33, t));
  const prep = sin(PI * smooth(4.54, 5.16, t)) ** 2 + 0.63 * sin(PI * smooth(9.93, 10.33, t)) ** 2;
  const [pitch, stretch, tuck] = samplePath(spine, phase);
  const run = 1 - rest;
  const y = 925 - air * s;
  return { x, y, s, yaw, phase, air, run, rest, prep, pitch, stretch, tuck, n };
}
const baseVertex = `
varying vec3 N,loc;
void main(){
  N=normalize(normalMatrix*normal);loc=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const baseFragment = `
varying vec3 N,loc;
uniform float clock,disperse;
void main(){
  vec3 n=normalize(N);
  float rim=pow(1.-abs(n.z),1.58);
  float glow=max(0.,dot(n,normalize(vec3(.6,.75,.25))));
  float k=dot(n,normalize(vec3(-.7,.6,.18)));
  float bands=loc.y*.32+2.1*sin(loc.x*.037+loc.z*.04)+1.1*sin(loc.y*.07+clock*2.0);
  float vein=.23*pow(abs(sin(bands)),27.)+.11*pow(abs(sin(bands*.4)),5.);
  float a=.24+.215*k+.33*glow+rim*.78;
  vec3 color=mix(vec3(.155,.013,.017),vec3(.98,.54,.159),max(.0,a));
  color+=vec3(1.,.68,.29)*(rim*rim*1.2+glow*glow*.18+vein*.4);
  gl_FragColor=vec4(color,1.-smoothstep(.015,.24,disperse));
}`;
const dustVertex = `
attribute vec4 grain;
uniform float clock,disperse,px,zoom;
varying vec3 energy;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  vec3 n=normalize(normalMatrix*normal);
  float rim=1.-abs(n.z);
  float wave=sin(clock*2.+grain.x*50.+p.x*.016);
  float a=grain.x*31.4159;
  float spark=pow(.5+.5*cos(grain.x*143.+clock*(4.+7.*grain.y)),8.);
  float burst=disperse*(.2+grain.z);
  float drift=pow(grain.w,17.)*(6.+25.*(1.+wave));
  p.xyz+=n*(1.4+grain.y*2.1+drift+burst*160.);
  p.x+=burst*(540.*sin(a)-200.);
  p.y+=burst*(520.*cos(a)+50.);
  p.z+=burst*350.*sin(a*5.);
  gl_Position=projectionMatrix*p;
  gl_PointSize=px*zoom*clamp(2250./(-p.z),.5,2.)*(1.25+2.15*pow(grain.y,5.)+4.4*spark*grain.y);
  float glow=.12+.54*rim+.16*grain.y+.085*n.y;
  energy=mix(vec3(1.,.47,.10),vec3(1.,.94,.56),grain.z)*glow*(.6+1.5*spark);
}`;
const dustFragment = `
varying vec3 energy;
void main(){
  float d=length(gl_PointCoord-.5);
  gl_FragColor=vec4(energy,1.-smoothstep(.07,.5,d));
}`;
export function hare(width) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(width, (width * 4) / 3, false);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera((360 / PI) * Math.atan(640 / 2250), 0.75, 30, 5000);
  camera.position.set(0, 285, 2250);
  const uniforms = {
    clock: { value: 0 },
    disperse: { value: 0 },
    px: { value: width / 960 },
    zoom: { value: 1 },
  };
  const amber = new T.ShaderMaterial({
    transparent: true,
    uniforms,
    vertexShader: baseVertex,
    fragmentShader: baseFragment,
  });
  const spark = new T.ShaderMaterial({
    uniforms,
    vertexShader: dustVertex,
    fragmentShader: dustFragment,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const dark = new T.MeshBasicMaterial({ color: 0x501311 }),
    glint = new T.MeshBasicMaterial({ color: 0xfffada });
  let seed = 1413;
  const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const core = new T.Group();
  scene.add(core);
  const solids = [];
  function form(parent, at, scale, count, sculpt = null, material = amber) {
    const g = new T.SphereGeometry(1, 44, 32);
    function shape(p) {
      const q = p.clone().multiply(v(...scale));
      return sculpt ? sculpt(q, p) : q;
    }
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const point = shape(v().fromBufferAttribute(pos, i));
      pos.setXYZ(i, point.x, point.y, point.z);
    }
    g.computeVertexNormals();
    const shell = new T.Mesh(g, material);
    parent.add(shell);
    shell.position.set(...at);
    shell.renderOrder = -1;
    solids.push(shell);
    if (!count) return shell;
    const xyz = [],
      ns = [],
      grains = [],
      geo = new T.BufferGeometry();
    for (let i = 0; i < count; i++) {
      const a = r() * 2 * PI,
        y = 2 * r() - 1,
        d = sqrt(1 - y * y);
      const unit = v(d * cos(a), y, d * sin(a));
      const p = shape(unit),
        n = unit.divide(v(...scale)).normalize();
      xyz.push(p.x, p.y, p.z);
      ns.push(n.x, n.y, n.z);
      grains.push(r(), r(), r(), r());
    }
    for (const [k, array, num] of [
      ['position', xyz, 3],
      ['normal', ns, 3],
      ['grain', grains, 4],
    ])
      geo.setAttribute(k, new T.Float32BufferAttribute(array, num));
    const points = new T.Points(geo, spark);
    points.frustumCulled = false;
    shell.add(points);
    return shell;
  }
  function filament(parent, points, radius, material = glint) {
    const curve = new T.CatmullRomCurve3(points.map((a) => v(...a)));
    const m = new T.Mesh(new T.TubeGeometry(curve, 32, radius, 5), material);
    parent.add(m);
    solids.push(m);
  }
  const trunk = group(core),
    rump = form(trunk, [0, 0, 0], [122, 122, 108], 12200);
  const tail = form(trunk, [-123, 20, 0], [47, 42, 43], 1950);
  const breast = form(trunk, [0, 0, 0], [151, 96, 88], 12500);
  const neck = form(trunk, [0, 0, 0], [87, 108, 78], 4700);
  const head = group(trunk);
  form(head, [0, 0, 0], [107, 95, 93], 14100, (p, n) => {
    p.z *= 1.04 - 0.19 * n.y;
    p.y += -19 * max(0, n.x) ** 2;
    p.x += 26 * max(0, n.x) ** 3 - 12 * max(0, n.y) * max(0, n.x);
    return p;
  });
  form(head, [132, -21, 0], [6, 5, 9], 0, null, dark);
  const ears = [],
    limbs = [],
    sockets = [];
  // The little circlet hangs over the folded ear.
  for (let i = 0; i < 13; i++) {
    const a = 0.47 + (1.75 * i) / 12;
    const x = 91 * cos(a),
      y = 91 * sin(a),
      z = 46;
    if (i % 2 === 0) form(head, [x, y, z], [3.6, 3.6, 4], 0, null, glint);
  }
  const flower = group(head, -18, 85, 53);
  for (let i = 0; i < 9; i++) {
    const a = (2 * PI * i) / 9;
    const petal = form(flower, [12 * cos(a), 12 * sin(a), 2], [10, 4, 4], 0, null, glint);
    petal.rotation.z = a;
  }
  form(flower, [0, 0, 4], [7.2, 7.2, 6], 60);

  for (const side of [-1, 1]) {
    const socket = group(head, 50, 17, side * 84);
    socket.rotation.y = side * 0.44;
    sockets.push(socket);
    form(socket, [0, 0, 0], [13, 14, 6], 0, null, dark);
    form(socket, [4, 5, 6 * side], [3, 3, 3], 0, null, glint);
    for (let k = 0; k < 4; k++)
      filament(
        head,
        [
          [105, -32 + k * 2, side * 37],
          [132, -35 + k * 7, side * 62],
          [176 - 4 * abs(k - 2), -57 + 20 * k, side * 94],
        ],
        0.53
      );
    const ear = group(head, -35, 54, side * 36);
    form(ear, [0, 104, 0], [39, 125, 19], 3800, (p, q) => {
      p.x -= 21 * q.y * q.y;
      p.x *= 1 + 0.25 * q.y;
      p.z += side * (q.y + 1) * 9;
      return p;
    });
    filament(
      ear,
      [
        [0, 16, side * 16],
        [15, 104, side * 29],
        [-12, 207, side * 26],
        [-24, 218, side * 23],
        [-37, 151, side * 30],
        [-30, 78, side * 23],
        [-6, 16, side * 15],
      ],
      1.1
    );
    ears.push(ear);
    const haunch = form(trunk, [-78, 0, side * 50], [92, 102, 63], 4900);
    const thigh = form(core, [0, 0, 0], [1, 44, 43], 2400);
    const hock = form(core, [0, 0, 0], [1, 25, 22], 1600);
    const foot = form(core, [0, 0, 0], [68, 23, 24], 2000);
    const arm = form(core, [0, 0, 0], [1, 32, 28], 2050);
    const wrist = form(core, [0, 0, 0], [1, 21, 21], 1400);
    const paw = form(core, [0, 0, 0], [39, 19, 20], 1300);
    limbs.push({ side, haunch, thigh, hock, foot, arm, wrist, paw });
  }
  const axis = v(1, 0, 0);
  function bone(mesh, a, b, pad = 8) {
    mesh.position.lerpVectors(a, b, 0.5);
    const dir = b.clone().sub(a);
    mesh.scale.x = 0.5 * dir.length() + pad;
    mesh.quaternion.setFromUnitVectors(axis, dir.normalize());
  }
  function animate(t, state) {
    const { x, s, y, yaw, phase, air, run, rest, prep, stretch, tuck, pitch } = state;
    core.position.set(x - 480, 925 - y, 0);
    core.scale.setScalar(s);
    core.rotation.y = yaw;
    const dip = prep * 28,
      hr = 133 + run * (4 - 21 * tuck) - dip * 0.52;
    trunk.position.set(-96 - 24 * stretch * run, hr, 0);
    trunk.rotation.z = 0.115 * rest + run * pitch;
    const length = 158 + run * 68 * stretch - 20 * prep;
    rump.scale.set(1 + 0.12 * run * stretch, 1 - 0.16 * run * stretch - 0.13 * prep, 1);
    tail.position.set(-128 - 15 * run * stretch, 13 + 24 * sin(t * 6) - 31 * prep, 0);
    breast.position.set(0.54 * length, 19, 0);
    breast.scale.set(0.83 + length / 550, 1.117 - 0.2 * run * stretch, 1);
    neck.position.set(length, 59 + rest * 18 - dip * 0.36, 0);
    neck.rotation.z = -0.31;
    const look =
      rest * (0.155 + 0.1 * sin(5 * t)) +
      0.149 * run * cos(min(phase, 1) * PI + 0.1) +
      0.283 * run * smooth(1, 1.4, phase);
    head.position.set(length + 52, 116 + rest * 27 - 1.1 * dip + 6 * sin(t * 4), 0);
    head.rotation.set(0, 0.115 * sin(t * 2.4), look - trunk.rotation.z * 0.48 - 0.24 * prep);
    ears.forEach((ear, i) => {
      const blink = 1.78 * abs((t - 4.66) / 1.78 - Math.round((t - 4.66) / 1.78));
      sockets[i].scale.y = 0.074 + 0.926 * smooth(0.022, 0.104, blink);
      const swingPhase = phase <= 1 ? phase : 1;
      const lag = run * (0.92 * stretch + 0.11 * sin(swingPhase * 2 * PI - 0.9 * i)) - 0.19 * prep;
      ear.rotation.set(
        (i ? 1 : -1) * (0.17 + 0.1 * sin(swingPhase * PI)),
        0,
        0.24 + 0.4 * i + lag + 0.11 * sin(t * 5 + i)
      );
      if (i === 1) {
        ear.rotation.z =
          1.91 -
          0.39 * run * stretch +
          0.15 * sin(6 * t - 0.4) +
          0.17 * run * sin(swingPhase * 2 * PI - 0.56);
        ear.rotation.x = 0.38;
        ear.scale.set(1.06, 0.87, 1);
      }
    });
    trunk.updateMatrix();
    for (const { side, haunch, thigh, hock, foot, arm, wrist, paw } of limbs) {
      const z = side * 62;
      haunch.position.set(8, -17, side * 58);
      haunch.scale.set(1 + 0.1 * stretch * run, 1 - tuck * 0.095, 1);
      const hip = v(0, 0, z).applyMatrix4(trunk.matrix),
        shoulder = v(length, 22, z * 0.84).applyMatrix4(trunk.matrix);
      const time =
        phase + (side > 0 ? -0.042 : 0.046) * run * smooth(0.0, 0.1, phase) * smooth(1.4, 1.3, phase);
      const [hx, hy, angle] = samplePath(hind, time),
        [fx, fy, fa] = samplePath(fore, time);
      const airScale = smooth(0, 63, air);
      const toe = v(hip.x + rest * 29 + run * hx + side * 12, 23 + airScale * (hr + hy - 23), z);
      const toeAngle = angle * airScale;
      toe.y = max(toe.y, 21 + 51 * abs(sin(toeAngle)) - air);
      const heel = toe.clone().add(v(-44 * cos(toeAngle), 44 * sin(toeAngle), 0));
      const knee = hip
        .clone()
        .lerp(heel, 0.44)
        .add(v(62 - 40 * stretch * run, -22, 0));
      bone(thigh, hip, knee, 22);
      bone(hock, knee, heel, 15);
      foot.position.copy(toe);
      foot.rotation.z = -toeAngle;
      const front = v(
        shoulder.x + rest * 34 + fx * run + side * 12,
        21 + airScale * (shoulder.y + fy - 21),
        z * 0.84
      );
      const pa = fa * airScale;
      front.y = max(front.y, 20 + 25 * abs(sin(pa)) - air);
      const joint = front.clone().add(v(-23 * cos(pa), 23 * sin(pa), 0));
      const elbow = shoulder
        .clone()
        .lerp(joint, 0.48)
        .add(v(-31, -5, 0));
      bone(arm, shoulder, elbow, 14);
      bone(wrist, elbow, joint, 13);
      paw.position.copy(front);
      paw.rotation.z = -pa;
    }
  }
  function render(t) {
    const state = motion(t),
      d = max(smooth(3.98, 2.9, t), smooth(10.81, 11.88, t));
    uniforms.clock.value = t;
    uniforms.disperse.value = d;
    uniforms.zoom.value = state.s;
    for (const m of solids) m.layers.mask = d > (m.material === amber ? 0.24 : 0.11) ? 0 : 1;
    animate(t, state);
    renderer.render(scene, camera);
    return renderer.domElement;
  }
  return {
    render,
    size(w) {
      renderer.setSize(w, (w * 4) / 3, false);
      uniforms.px.value = w / 960;
    },
  };
}
