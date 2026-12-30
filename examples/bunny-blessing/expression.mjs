// Eyelids rotate onto the corneal surface, with a slight lead on the upper lid.
// Each eye has its own aperture, fitted along the cross-section of the face.
import * as T from 'three';
import { W, H, unproject, ease, bell } from './acting.mjs';
const { sin, cos, PI, min, max, abs, sqrt } = Math;
const margins = [
  [
    [517, 493, 493],
    [521, 487, 496],
    [527, 483, 499],
    [537, 479, 501],
    [546, 478, 500.6],
    [554, 479, 499],
    [563, 482, 496],
    [569, 487, 493],
    [574, 491.5, 491.5],
  ],
  [
    [589, 735.5, 735.5],
    [593, 731, 736.5],
    [599, 725, 737],
    [605, 720.6, 736.5],
    [613, 716, 734.3],
    [620, 713, 729.7],
    [626, 710, 725],
    [631, 708, 719],
    [635, 706, 712],
    [638, 705, 705],
  ],
];
function strip(parent, w, h, vert, frag, uniforms, order) {
  const geo = new T.PlaneGeometry(1, 1, w, h);
  const mat = new T.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });
  mat.forceSinglePass = true;
  const part = new T.Mesh(geo, mat);
  part.renderOrder = order;
  part.frustumCulled = false;
  parent.add(part);
  return part;
}
function interval(rows, y) {
  const i = rows.findIndex((q) => q[0] >= y);
  if (i <= 0) return rows[i === 0 ? 0 : rows.length - 1].slice(1);
  const a = rows[i - 1],
    b = rows[i],
    f = (y - a[0]) / (b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
function eyelid(parent, eye, side, map, skull) {
  const rows = margins[eye];
  const from = rows[0][0],
    to = rows.at(-1)[0];
  const uniforms = { portrait: { value: map }, closed: { value: 0 } };
  const nx = 12,
    ny = 44;
  const part = strip(
    parent,
    nx,
    ny,
    `
   attribute vec2 base;
   varying vec2 at;
   varying vec2 coord;
   void main(){
     at=base;coord=uv;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
    `
   uniform sampler2D portrait;
   uniform float closed;
   varying vec2 at;
   varying vec2 coord;
   void main(){
     float d=coord.x;
     float h=min(coord.y,1.-coord.y);
     float border=smoothstep(.01,.11,h);
     float coverage=smoothstep(0.,.08,closed)*smoothstep(.01,.58,d);
     vec3 c=texture2D(portrait,at).rgb;
     float crease=smoothstep(.794,.996,d)*(.7+border*.3);
     c*=1.+.062*sin(4.31*d)-.072*closed;
     c=mix(c,vec3(.14,.054,.03),crease*.83);
     gl_FragColor=vec4(c,coverage*(.74+.26*border));
   }`,
    uniforms,
    6
  );
  const g = part.geometry,
    points = g.attributes.position;
  const uv = new T.BufferAttribute(new Float32Array(2 * points.count), 2);
  g.setAttribute('base', uv);
  const entries = [];
  for (let j = 0; j <= ny; j++) {
    const u = j / ny,
      y = from + (to - from) * u;
    const [x0, x1] = interval(rows, y);
    const edge = side < 0 ? x0 : x1;
    const end = x0 + (x1 - x0) * (eye === 0 ? 0.31 : 0.68) + 0.66 * sin(PI * u);
    const dome = sin(PI * u);
    for (let i = 0; i <= nx; i++) {
      const d = i / nx,
        k = j * (nx + 1) + i;
      const x = edge + side * (0.4 + 6.5 * (1 - d));
      const b = end - side * 0.45 * dome + (1 - d) * side * (8 + abs(edge - end));
      const root = unproject(x, y, skull(x, y) + 0.53);
      const goal = unproject(b, y - 0.9 * dome, skull(b, y) + 0.81 + 3.6 * dome * d);
      points.setXYZ(k, root.x, root.y, root.z);
      const sample = edge + side * (5.6 + 14.4 * (1 - d));
      uv.setXY(k, sample / W, (y - 1.1 * d) / H);
      entries.push([root, goal.sub(root)]);
    }
  }
  return (q) => {
    part.visible = q > 0;
    if (!part.visible) return;
    const upper = side > 0 === (eye === 0);
    const f = min(1.015, upper ? q * 1.052 : 1 - (1 - q) ** 0.9);
    uniforms.closed.value = f;
    for (let i = 0; i < entries.length; i++) {
      const [p, v] = entries[i];
      points.setXYZ(i, p.x + v.x * f, p.y + v.y * f, p.z + v.z * f);
    }
    points.needsUpdate = true;
  };
}
function glints(parent, id, skull) {
  const x = id === 0 ? 490 : 727,
    y = id === 0 ? 536 : 607;
  const uniforms = { energy: { value: 0.8 } };
  const spot = strip(
    parent,
    1,
    1,
    `
   varying vec2 q;
   void main(){
     q=2.*uv-1.;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
    `
   varying vec2 q;
   uniform float energy;
   void main(){
     float radius=length(q);
     float pin=1.-smoothstep(.06,.285,radius);
     float soft=exp(-radius*5.);
     float secondary=1.-smoothstep(.01,.153,length(q-vec2(.43,.22)));
     gl_FragColor=vec4(vec3(1.,.855,.626),energy*(soft*.53+pin*.74+.51*secondary));
   }`,
    uniforms,
    5
  );
  spot.scale.set(14, 15, 1);
  return (at, t, gleam) => {
    const [x0, y0] = at;
    const px = x + (x0 - x) * 0.0054 + sin(t * 3.2) * 0.26,
      py = y + (y0 - y) * 0.0046 + cos(t * 2.5) * 0.24;
    spot.position.copy(unproject(px, py, skull(px, py) + 3.5));
    uniforms.energy.value = gleam * (id ? 0.67 : 0.79);
  };
}
function whiskers(head, skull) {
  let seed = 51237;
  const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const N = 13,
    P = 40;
  const segment = new T.BufferGeometry(),
    pos = [],
    attributes = [],
    tris = [];
  for (let side of [-1, 1]) {
    for (let i = 0; i < N; i++) {
      const k = i / N,
        tail = i > 9;
      const x = 549 + side * (125 + 38 * r() - 61 * k);
      const y = 680 + k * 123 + side * 15 + r() * 15;
      const root = unproject(x, y, skull(x, y) + 3);
      const length = tail ? 105 + 91 * r() : 170 + 125 * r();
      const pitch = (i - 4) * 0.122 + side * 0.18 + r() * 0.15;
      const depth = 45 + 64 * r(),
        curl = 0.38 + 0.28 * r();
      const width = 1.97 + 0.24 * r();
      const opacity = (0.12 + 0.092 * r()) * (side > 0 ? 0.74 : 1);
      const offset = pos.length / 3;
      for (let j = 0; j <= P; j++) {
        const u = j / P;
        const px = root.x + side * length * u * cos(pitch + u * curl * 0.25);
        const py = root.y - length * u * (sin(pitch - 0.28) + u * curl);
        const pz = root.z + depth * sin(u * 2.25) - 28 * u * u;
        for (const s of [-1, 1]) {
          pos.push(px + s * width * side * sin(pitch + u * curl), py + s * width * cos(pitch + u * curl), pz);
          attributes.push(s, u, side, opacity);
        }
        if (j < P) {
          const a = offset + j * 2;
          tris.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }
    }
  }
  segment.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  segment.setAttribute('barb', new T.Float32BufferAttribute(attributes, 4));
  segment.setIndex(tris);
  const rig = { twitch: { value: new T.Vector3() }, lag: { value: new T.Vector2() }, time: { value: 0 } };
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    depthWrite: false,
    depthTest: false,
    transparent: true,
    uniforms: rig,
    vertexShader: `
     attribute vec4 barb;
     varying vec4 attr;
     uniform vec3 twitch;uniform vec2 lag;uniform float time;
     void main(){
       attr=barb;
       float f=barb.y,s=barb.z;
       vec3 p=position;
       float w=mix(twitch.x,twitch.y,smoothstep(.0,.6,f));
       w=mix(w,twitch.z,smoothstep(.45,1.,f));
       p.y+=w*(1.9+7.1*f)+f*f*(lag.x*s*3.+1.5*sin(time*8.+p.z*.125));
       p.x+=w*s*(1.3+3.8*f)+lag.y*.99*f;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     }`,
    fragmentShader: `
     varying vec4 attr;
     void main(){
       float a=exp(-6.*attr.x*attr.x)*smoothstep(.02,.28,attr.y)*(1.-smoothstep(.53,1.,attr.y));
       gl_FragColor=vec4(1.,.907,.702,a*attr.w);
     }`,
  });
  material.forceSinglePass = true;
  const whiskers = new T.Mesh(segment, material);
  whiskers.renderOrder = 9;
  whiskers.frustumCulled = false;
  head.add(whiskers);
  return (s) => {
    rig.twitch.value.set(s.sniff, s.chin, s.swish);
    rig.lag.value.set(s.lagZ, s.lagY);
    rig.time.value = s.t * s.rest;
  };
}
export function expressions(head, portrait, skull) {
  const lids = [0, 1].map((i) => [-1, 1].map((side) => eyelid(head, i, side, portrait, skull)));
  const glisten = [0, 1].map((i) => glints(head, i, skull));
  const whisk = whiskers(head, skull);
  return (s, point) => {
    lids.forEach((eye, i) => {
      eye.forEach((animate) => animate(s.lids[i]));
      glisten[i](
        point,
        s.t,
        (0.61 + 0.42 * ease(902, 51, Math.hypot(point[0] - 572, point[1] - 557))) *
          ease(0.0, 0.77, s.t) *
          s.rest
      );
    });
    whisk(s);
  };
}
