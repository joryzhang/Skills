import * as T from 'three';
import { TAU, rng, paper, lim } from './common.mjs';
const { sin, cos, sqrt, abs, PI } = Math;
// All solids in a batch share one paint material. Flat normals and a
// hand-stippled pigment map pick up the sunset on the bevels and snow banks.
function pigment() {
  const c = paper(384, 384),
    r = rng(9536);
  c.fillStyle = '#888888';
  c.fillRect(0, 0, 384, 384);
  for (let i = 0; i < 29203; i++) {
    const x = 384 * r(),
      y = 384 * r(),
      s = r() ** 3;
    c.globalAlpha = 0.17 + 0.34 * r();
    c.strokeStyle = r() > 0.5 ? 'white' : 'black';
    c.lineWidth = 0.54 + 1.73 * s;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 2 + 6 * s, y - (0.24 + r()) * s * 5);
    c.stroke();
  }
  const a = new T.CanvasTexture(c.canvas);
  a.wrapS = a.wrapT = T.RepeatWrapping;
  return a;
}
export function paints() {
  return new T.ShaderMaterial({
    vertexShader: `attribute vec3 tint;
   attribute float lit;
   varying vec3 hue;
   varying vec3 p; varying vec3 wp;
   varying float d;
   varying vec3 n;
   varying float warm;
   void main(){
    p=position;wp=(modelMatrix*vec4(position,1.)).xyz;
    vec4 mv=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*mv;
    n=normalize(normalMatrix*normal);
    d=-mv.z;
    hue=tint;
    warm=lit;
   }`,
    fragmentShader: `
   varying vec3 p; varying vec3 wp;
   varying vec3 n;
   varying float d;
   varying vec3 hue;
   varying float warm;
   uniform float now; uniform float run;
   uniform sampler2D grain;
   void main(){
    vec3 f=normalize(n);
    vec3 light=normalize(vec3(-.41,.68,.62));
    float nl=dot(f,light);
    vec2 st=vec2(p.x+p.z*.91,p.y+.39*p.z);
    float ink=texture2D(grain,st*.298).r-.5;
    float grain2=texture2D(grain,st*1.16).r-.52;
    float dotSun=dot(f,normalize(vec3(.91,.38,-.24)));
    float reflection=pow(max(0.,dot(f,normalize(vec3(.27,.64,.77)))),11.);
    float shade=clamp(.714+.404*nl+.152*f.y+.094*dotSun,.38,1.13);
    vec3 col=hue*shade+vec3(.044,.059,.162)*(1.-.72*nl);
    col+=vec3(.21,.133,.072)*reflection;
    col+=max(0.,dotSun)*vec3(.094,.026,.014);
    col=mix(col,hue*(1.+.017*sin(now*3.+p.z)),warm);
    float paint=texture2D(grain,st*.125+ink*.017).r-.5;
    col+=ink*.25+grain2*.17+paint*.238;
    if(wp.y<0.02&&wp.y>-.28){
      float x=length(wp.xz+vec2(61.,0.))-61.;
      float z=run-61.*atan(wp.z,wp.x+61.);
      float s=smoothstep(-4.89,-2.92,z)*(1.-smoothstep(1.13,1.95,abs(x)));
      col*=vec3(.273,.308,.46)*s+(1.-s);
      col+=vec3(.072,.049,.025)*(1.-s);
    }
    col=mix(col,vec3(.629,.481,.78),smoothstep(14.,62.,d)*.67);
    float fog=1.-smoothstep(38.,55.,d); gl_FragColor=vec4(col*fog,fog);
   }`,
    uniforms: { grain: { value: pigment() }, now: { value: 0 }, run: { value: 0 } },
    side: T.DoubleSide,
  });
}
const colours = new Map();
function tint(s) {
  if (!colours.has(s))
    colours.set(s, [((s >> 16) & 255) / 255, ((s >> 8) & 255) / 255, (s & 255) / 255]);
  return colours.get(s);
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const norm = (a) => {
  const m = Math.hypot(...a) || 1;
  return [a[0] / m, a[1] / m, a[2] / m];
};
const offset = (a, u, b, v, d) => [0, 1, 2].map((j) => a[j] + u[j] * b + v[j] * d);
const vertex = (v, x, y, z) => [v[0] + x, v[1] + y, v[2] + z];
export class Batch {
  constructor() {
    this.xyz = [];
    this.rgb = [];
    this.n = [];
    this.k = [];
    this.index = [];
  }
  face(points, col, glow = 0, normal) {
    const [a, b, c] = points;
    const n = normal || norm(cross(sub(b, a), sub(c, a)));
    const i = this.xyz.length / 3;
    for (const p of points) {
      this.xyz.push(...p);
      this.rgb.push(...tint(col));
      this.n.push(...n);
      this.k.push(glow);
    }
    this.index.push(i, i + 1, i + 2);
    if (points.length === 4) this.index.push(i, i + 2, i + 3);
  }
  box(x, y, z, w, h, d, col, glow = 0) {
    const p = [x, y, z];
    const q = [0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
      vertex(p, i & 1 ? w / 2 : -w / 2, i & 2 ? h / 2 : -h / 2, i & 4 ? d / 2 : -d / 2),
    );
    for (const s of [
      [0, 2, 3, 1],
      [4, 5, 7, 6],
      [0, 1, 5, 4],
      [2, 6, 7, 3],
      [0, 4, 6, 2],
      [1, 3, 7, 5],
    ]) {
      this.face(
        s.map((j) => q[j]),
        col,
        glow,
      );
    }
  }
  tube(a, b, r, col, count = 14, r2 = r, glow = 0, cap = true) {
    const q = norm(sub(b, a));
    const u = norm(cross(q, abs(q[1]) < 0.86 ? [0, 1, 0] : [1, 0, 0]));
    const v = cross(q, u),
      iv = q.map((k) => -k);
    let m = offset(a, u, r, v, 0),
      n = offset(b, u, r2, v, 0);
    for (let j = 1; j <= count; j++) {
      const phi = (j * TAU) / count;
      const p = offset(a, u, r * cos(phi), v, r * sin(phi)),
        s = offset(b, u, r2 * cos(phi), v, r2 * sin(phi));
      this.face([m, p, s, n], col, glow);
      if (cap) {
        this.face([b, n, s], col, glow, q);
        this.face([a, p, m], col, glow, iv);
      }
      m = p;
      n = s;
    }
  }
  y(x, y, z, d, r, col, n = 14, r2 = r, k = 0) {
    this.tube([x, y, z], [x, y + d, z], r, col, n, r2, k);
  }
  z(x, y, z, d, r, col, n = 24, r2 = r, k = 0) {
    this.tube([x, y, z], [x, y, z + d], r, col, n, r2, k);
  }
  x(x, y, z, d, r, col, n = 18, r2 = r, k = 0) {
    this.tube([x, y, z], [x + d, y, z], r, col, n, r2, k);
  }
  ball(x, y, z, w, h, d, col, n = 9, k = 0) {
    const bands = Math.max(3, n >> 1);
    const p = (a, b) => [x + w * cos(a) * cos(b), y + h * sin(a), z + d * cos(a) * sin(b)];
    for (let i = 0; i < bands; i++) {
      const a = PI * (i / bands - 0.5),
        q = a + PI / bands;
      for (let j = 0; j < n; j++) {
        const b = (j * TAU) / n,
          t = b + TAU / n;
        const pts = [p(a, b), p(q, b), p(q, t), p(a, t)];
        if (i === 0) pts.pop();
        if (i === bands - 1) pts.splice(2, 1);
        this.face(pts, col, k);
      }
    }
  }
  object(mat) {
    const geo = new T.BufferGeometry();
    for (const [key, data, num] of [
      ['position', this.xyz, 3],
      ['normal', this.n, 3],
      ['tint', this.rgb, 3],
      ['lit', this.k, 1],
    ]) {
      geo.setAttribute(key, new T.Float32BufferAttribute(data, num));
    }
    geo.setIndex(this.index);
    return new T.Mesh(geo, mat);
  }
}
export const color = {
  red: 0xd41716,
  enamel: 0xf42c15,
  lacquer: 0x8a0714,
  shade: 0x630918,
  lip: 0xff6738,
  wheel: 0xb22216,
  brass: 0xe18c30,
  gold: 0xffc858,
  glint: 0xffde94,
  iron: 0x1e1726,
  rubber: 0x100c1a,
  metal: 0x3b2737,
  silver: 0xb38876,
  coal: 0x0e0912,
  snow: 0xfbe6e4,
  snowShade: 0xd1bdda,
  snowLight: 0xfff7df,
  amber: 0xffac34,
  light: 0xffdb64,
  hot: 0xfff6b4,
};
const {
  red,
  enamel,
  lacquer,
  shade,
  lip,
  wheel,
  brass,
  gold,
  glint,
  iron,
  rubber,
  metal,
  silver,
  coal,
  snow,
  snowShade,
  snowLight,
  amber,
  light,
  hot,
} = color;
function badge(b, y, z, size) {
  // Five gables meet at a raised centre. Alternating brass facets catch the light.
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10;
    const r = size * (i % 2 ? 0.424 : 1);
    pts.push([r * sin(a), y + r * cos(a), z]);
  }
  for (let i = 0; i < 10; i++) {
    const u = pts[i],
      v = pts[(i + 1) % 10];
    b.face([[0, y, z + 0.119], v, u], i % 2 ? gold : brass, 0.65);
    b.tube(u, v, 0.012, glint, 5, 0.012, 0.53, false);
  }
}
export function wheelset(mat, r = 0.745) {
  const b = new Batch();
  b.x(-1, 0, 0, 2, 0.1, metal, 10);
  const a = 0.966;
  for (const s of [-1, 1]) {
    const disk = (t, l, rad, col) => b.x(s * (a + t), 0, 0, s * l, rad * r, col, 27);
    disk(-0.114, 0.21, 1, rubber);
    disk(0.08, 0.047, 0.98, silver);
    disk(0.12, 0.028, 0.919, red);
    disk(0.143, 0.014, 0.818, coal);
    for (let i = 0; i < 13; i++) {
      const angle = (i * TAU) / 13,
        p = [s * (a + 0.19), 0, 0],
        q = [s * (a + 0.167), 0.853 * r * cos(angle), 0.853 * r * sin(angle)];
      b.tube(p, q, 0.089 * r, enamel, 5, 0.054 * r, 0, false);
    }
    disk(0.154, 0.083, 0.294, red);
    disk(0.211, 0.038, 0.213, brass);
    disk(0.243, 0.027, 0.141, gold);
    b.x(s * (a + 0.174), r * 0.536, 0, s * 0.173, 0.13 * r, brass, 11);
  }
  return b.object(mat);
}
function roof(b, z, l, r) {
  const shape = (t, x) => [x, 3.9 + 0.31 * cos(x * 0.97), t];
  for (let i = 0; i < 15; i++) {
    const x = (i / 15 - 0.5) * 3.46,
      u = x + 3.46 / 15;
    const k = z - l / 2,
      h = z + l / 2;
    const D = (v, t) => {
      const a = shape(t, v);
      a[1] += 0.085;
      return a;
    };
    b.face([D(x, k), D(x, h), D(u, h), D(u, k)], i % 3 ? snow : snowLight);
    b.face([shape(h, x), D(x, h), D(u, h), shape(h, u)], snowLight);
    b.face([shape(k, x), D(x, k), D(u, k), shape(k, u)], snowShade);
  }
  b.box(0, 3.854, z, 3.43, 0.224, l, shade);
  b.box(0, 3.971, z, 3.47, 0.088, l, red);
  for (const s of [-1, 1]) {
    b.box(s * 1.689, 4.003, z, 0.136, 0.106, l, snow);
    const n = Math.ceil(l * 7);
    for (let i = 0; i < n; i++)
      b.ball(
        1.67 * s,
        4.02 + r() * 0.05,
        z + (i / n - 0.47) * l,
        0.128,
        0.104 * r() + 0.042,
        0.18,
        snow,
        5,
      );
  }
}
function pane(b, sign, z, w, r, engine = false) {
  const x = sign * (engine ? 1.484 : 1.44),
    y = 2.85,
    h = 1.155;
  b.box(x, y, z, 0.05, h + 0.183, w + 0.119, brass);
  b.box(x + sign * 0.03, y, z, 0.048, h + 0.085, w + 0.06, shade);
  b.box(x + sign * 0.054, y, z, 0.032, h, w, r() > 0.31 ? light : amber, 1);
  b.box(x + sign * 0.075, y + 0.193, z, 0.024, h * 0.654, w * 0.9, r() > 0.55 ? glint : hot, 1);
  b.box(x + sign * 0.081, y + 0.36, z, 0.022, 0.043, w, brass);
  b.box(x + sign * 0.083, y - 0.18, z - w * 0.44, 0.03, h - 0.39, 0.076, brass);
  if (engine || r() > 0.32) {
    const p = z - w * 0.112,
      s = engine ? 0.168 : 0.12;
    b.ball(x + sign * 0.102, y - 0.113, p, 0.037, s, s, 0x713022, 8, 0.28);
    b.ball(x + sign * 0.101, y - 0.491, p, 0.038, 0.257, 0.284, 0x933020, 7, 0.57);
  }
  b.box(x + sign * 0.092, y - 0.632, z, 0.052, 0.084, w + 0.154, red);
}
export function carriage(mat, seed) {
  const b = new Batch(),
    r = rng(seed);
  b.box(0, 0.69, 0, 2.36, 0.62, 6.59, iron);
  b.box(0, 2.466, 0, 2.87, 2.772, 6.6, red);
  b.box(0, 1.098, 0, 3.005, 0.094, 6.67, brass);
  b.box(0, 1.989, 0, 2.94, 0.149, 6.64, lacquer);
  b.box(0, 2.011, 0, 2.946, 0.043, 6.68, gold);
  b.box(0, 3.63, 0, 2.98, 0.097, 6.64, brass);
  b.box(0, 2.06, 0, 1.97, 2.595, 7.389, metal);
  for (let s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 1.033;
      pane(b, s, x, 0.786, r);
      b.box(s * 1.445, 1.52, x, 0.04, 0.556, 0.94, lacquer);
      b.box(s * 1.462, 1.52, x, 0.031, 0.49, 0.858, enamel);
    }
    for (const z of [-2.74, -1.567, 1.567, 2.74]) {
      b.x(s * 0.82, 0.475, z, 0.35 * s, 0.477, rubber, 16);
      b.x(1.163 * s, 0.475, z, 0.047 * s, 0.368, metal, 14);
      b.x(1.217 * s, 0.475, z, 0.071 * s, 0.157, brass, 12);
    }
    for (const z of [-2.164, 2.164]) b.box(s * 1.277, 0.66, z, 0.12, 0.231, 2.25, metal);
  }
  roof(b, 0, 6.893, r);
  return b.object(mat);
}

export function locomotive(mat) {
  const b = new Batch(),
    r = rng(2027);
  // Footboard and tender platform.
  b.box(0, 0.948, 0, 2.602, 0.346, 6.93, metal);
  b.box(0, 1.203, -0.08, 2.734, 0.217, 6.93, red);
  b.z(0, 2.257, -2.16, 5.14, 1.11, red, 43);
  for (const z of [-1.565, -0.41, 0.869, 2.109, 2.881]) {
    b.z(0, 2.257, z - 0.05, 0.16, 1.144, lacquer, 39);
    b.z(0, 2.257, z, 0.075, 1.165, brass, 39);
    b.z(0, 2.257, z + 0.02, 0.022, 1.176, glint, 39);
  }
  // The front plate carries the raised star and a ring of bolt heads.
  for (const [z0, d, radius, col] of [
    [2.761, 0.36, 1.15, iron],
    [3.087, 0.084, 1.153, brass],
    [3.155, 0.135, 1.082, coal],
    [3.284, 0.036, 0.986, gold],
    [3.317, 0.056, 0.951, iron],
    [3.37, 0.029, 0.853, metal],
  ]) {
    b.z(0, 2.245, z0, d, radius, col, 43);
  }
  for (let i = 0; i < 14; i++) {
    const t = (i * TAU) / 14;
    b.z(0.876 * sin(t), 2.245 + 0.876 * cos(t), 3.382, 0.064, 0.047, gold, 7);
  }
  badge(b, 2.255, 3.43, 0.493);
  // Light housing and double glass.
  for (const [z0, d, radius, col, k] of [
    [2.314, 0.61, 0.458, iron, 0],
    [2.728, 0.281, 0.503, red, 0],
    [2.986, 0.156, 0.516, brass, 0],
    [3.128, 0.076, 0.442, gold, 0.32],
    [3.193, 0.045, 0.393, amber, 1],
    [3.235, 0.074, 0.349, light, 1],
    [3.306, 0.031, 0.295, hot, 1],
  ])
    b.z(0, 3.678, z0, d, radius, col, 27, radius, k);
  b.ball(0, 3.68, 3.32, 0.269, 0.259, 0.057, 0xffffee, 13, 1);
  // Flared chimney, sand dome and brass whistle.
  for (const [y, d, r, q, col] of [
    [3.18, 0.25, 0.57, 0.431, rubber],
    [3.395, 0.105, 0.436, 0.436, brass],
    [3.49, 1.16, 0.332, 0.488, iron],
    [4.56, 0.155, 0.525, 0.593, metal],
    [4.716, 0.067, 0.578, 0.589, brass],
    [4.77, 0.095, 0.606, 0.608, coal],
    [4.832, 0.085, 0.628, 0.626, snow],
  ]) {
    b.y(0, y, 1.81, d, r, col, 21, q);
  }
  b.y(0, 4.914, 1.81, 0.017, 0.47, coal, 20);
  b.y(0, 3.199, 0.246, 0.567, 0.417, lacquer, 20);
  b.y(0, 3.55, 0.246, 0.19, 0.449, brass, 20);
  b.ball(0, 3.757, 0.246, 0.437, 0.34, 0.437, enamel, 21);
  b.y(0, 3.188, -0.827, 0.884, 0.112, brass, 14);
  b.y(0, 3.82, -0.827, 0.364, 0.142, gold, 14);
  b.y(0, 4.13, -0.827, 0.093, 0.181, brass, 14);
  b.ball(0, 4.219, -0.827, 0.159, 0.133, 0.159, gold);
  b.box(0, 2.415, -2.338, 2.95, 2.688, 2.234, lacquer);
  b.box(0, 2.48, -2.338, 2.969, 2.449, 2.127, red);
  roof(b, -2.34, 2.72, r);
  for (const s of [-1, 1]) {
    pane(b, s, -2.286, 1.295, r, true);
    b.box(s * 1.501, 2.824, -2.265, 0.17, 1.159, 0.051, lacquer);
    b.box(s * 1.14, 2.899, -1.205, 0.462, 1.14, 0.091, brass);
    b.box(s * 1.14, 2.9, -1.151, 0.317, 0.965, 0.035, light, 1);
    b.box(s * 1.448, 1.351, -0.08, 0.209, 0.112, 6.44, brass);
    b.box(s * 1.45, 1.44, -0.08, 0.204, 0.081, 5.799, snow);
    b.box(s * 1.466, 1.775, -2.274, 0.097, 0.333, 1.823, shade);
    b.box(s * 1.47, 1.798, -2.274, 0.102, 0.191, 1.398, brass);
    b.z(s * 1.147, 2.61, -1.147, 4.3, 0.036, gold, 10);
    for (const z of [-0.94, 0.168, 1.3, 2.61]) {
      b.x(s * 0.813, 2.615, z, s * 0.38, 0.046, brass, 8);
      b.ball(s * 1.131, 2.615, z, 0.072, 0.072, 0.072, glint, 8);
    }
    b.y(s * 1.146, 1.317, 3.108, 1.31, 0.061, brass, 10);
    b.z(s * 1.139, 0.886, 2.158, 0.889, 0.347, red, 17);
    b.z(s * 1.139, 0.886, 2.193, 0.09, 0.357, brass, 17);
    b.z(s * 1.139, 0.886, 2.98, 0.116, 0.376, gold, 17);
    b.tube([s * 1.19, 0.893, -0.06], [s * 1.19, 0.893, 2.41], 0.071, silver, 9);
    for (let j = 0; j < 34; j++) {
      const z = -2.902 + j * 0.178;
      b.ball(s * 1.412, 1.519, z, 0.123, 0.052 + 0.079 * r(), 0.153, snow, 6);
    }
  }
  b.box(0, 1.013, 3.36, 3.493, 0.42, 0.375, lacquer);
  b.box(0, 1.053, 3.412, 3.418, 0.257, 0.359, enamel);
  b.box(0, 1.264, 3.371, 3.48, 0.095, 0.293, snow);
  for (let i = -4; i <= 4; i++) {
    b.z(i * 0.365, 1.039, 3.593, 0.042, 0.052, gold, 9);
  }
  // The guard has individual slats and a shallow V at its bottom edge.
  for (let i = -7; i <= 7; i++) {
    const x = i * 0.184,
      u = [x, 0.877, 3.439],
      v = [x * 1.104, 0.119, 4.235 - 0.42 * abs(i / 7)];
    b.tube(u, v, 0.083, enamel, 7, 0.07);
    b.tube([u[0] - 0.024, u[1], u[2] + 0.046], [v[0] - 0.024, v[1] + 0.02, v[2] + 0.046], 0.026, lip, 6);
    b.ball(...v, 0.137, 0.071 + r() * 0.078, 0.105, snowLight, 9);
  }
  for (const s of [-1, 1]) b.tube([0, 0.086, 4.24], [s * 1.513, 0.086, 3.812], 0.086, lacquer, 9);
  for (let i = 0; i < 53; i++) {
    const a = 0.13 + r() * (PI - 0.26);
    b.ball(
      1.093 * cos(a),
      2.273 + 1.13 * sin(a),
      3.118,
      0.071 + r() * 0.069,
      0.047 + r() * 0.058,
      0.081,
      snowLight,
      6,
    );
    if (i < 27)
      b.ball(0.452 * cos(a), 3.701 + 0.478 * sin(a), 2.964, 0.113, 0.055 + r() * 0.084, 0.169, snow, 7);
    b.ball(r() * 3.49 - 1.742, 1.321, 3.413, 0.123, 0.074 * r() + 0.04, 0.131, snow, 6);
    b.ball(0.551 * cos(a), 4.91, 1.801 + 0.55 * sin(a), 0.088, 0.054 * r() + 0.024, 0.112, snowLight, 6);
  }
  return b.object(mat);
}
export function piston(mat) {
  const b = new Batch();
  for (let s of [-1, 1]) {
    b.box(1.319 * s, 0, 0.18, 0.091, 0.125, 3.783, brass);
    b.box(1.368 * s, 0.033, 0.17, 0.016, 0.028, 3.81, glint);
    for (let z of [-1.467, 0.143, 1.753]) {
      b.x(1.302 * s, 0, z, 0.141 * s, 0.148, brass, 15);
      b.x(1.44 * s, 0, z, 0.026 * s, 0.096, gold, 9);
    }
  }
  return b.object(mat);
}
export function engine(mat) {
  const group = new T.Group();
  const cabin = locomotive(mat),
    rod = piston(mat),
    wheels = [];
  group.add(cabin, rod);
  for (let z of [-2.691, -1.467, 0.143, 1.753, 2.982]) {
    const r = z > 2.3 || z < -2 ? 0.372 : 0.745;
    const mesh = wheelset(mat, r);
    mesh.position.set(0, r, z);
    wheels.push([mesh, r]);
    group.add(mesh);
  }
  return {
    group,
    travel(s) {
      for (const [wheel, r] of wheels) wheel.rotation.x = s / r;
      rod.position.set(0, 0.745 + 0.399 * cos(s / 0.745), 0.399 * sin(s / 0.745));
      cabin.position.y = 0.016 * sin(s * 4.47) + 0.007 * sin(s * 7.94);
      cabin.rotation.z = 0.0063 * sin(s * 2.27);
    },
  };
}
