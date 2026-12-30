import { expressions } from './expression.mjs';
// Projected geometry, independently posed in 3D. The camera, not a 2D mesh
// transform, determines the visible silhouettes and occlusion of the parts.
import * as T from 'three';
import { W, H, unproject, ease, bell, lens, pose } from './acting.mjs';
import { materials } from './coat.mjs';
const { abs, sqrt, max, min, exp, ceil } = Math;
const xyz = (x, y, z) => new T.Vector3(x, y, z);
const group = (parent) => {
  const g = new T.Group();
  parent.add(g);
  return g;
};
const sq = (x) => x * x;
const hill = (x, y, w, h) => exp(-sq(x / w) - sq(y / h));
function vault(a, b) {
  const s = 1 - a * a - b * b;
  return s > 0.21 ? sqrt(s) : 0.458 + 1.091 * max(-0.25, s - 0.21);
}
const bed = (y) => -724 + 970 * ease(774, 1347, y) + 291 * ease(1263, 1478, y);
function torso(x, y) {
  const frame = vault((x - 477) / 408, (y - 849) / 561);
  const chest = 165 * frame + 35 * hill(x - 533, y - 893, 261, 274) + 12;
  const right = hill(x - 642, y - 1189, 89, 151);
  const left = hill(x - 434, y - 1183, 93, 162);
  const back = chest + 162 * (right + left) - 68 * hill(x - 189, y - 801, 200, 325);
  const plant = max(
    ease(1232, 1309, y),
    ease(247, 157, x) * ease(838, 906, y),
    ease(745, 865, x) * ease(908, 1001, y)
  );
  return (1 - plant) * back + plant * bed(y);
}
export function skull(x, y) {
  const dx = x - 594,
    dy = y - 598;
  const u = 0.966 * dx + 0.258 * dy,
    v = 0.966 * dy - 0.258 * dx;
  const cranium = 149 + 174 * vault(u / 283, v / 283);
  const jowl = 44 * hill(abs(u) - 137, v - 87, 118, 101);
  const snout = 143 * hill(u - 3, v - 177, 108, 104) + 28 * hill(u, v - 94, 83, 157);
  const socket = -12 * hill(abs(u) - 120, v + 18, 38, 35);
  const bonnet = 39 * hill(u + 58, v + 208, 142, 48) + 64 * hill(u - 239, v + 115, 60, 193);
  return cranium + jowl + snout + socket + bonnet;
}
function pinna(x, y) {
  return 24 + 32 * vault((x - 653 + 0.073 * (y - 213)) / 74, (y - 205) / 221) + 0.065 * y;
}
function folded(x, y) {
  return 45 + 36 * vault((x - 897 - 0.36 * (y - 560)) / 79, (y - 564) / 286) + 0.127 * (y - 531);
}
const tallBase = unproject(655, 357, pinna(655, 357));
const hinge = unproject(655, 164, pinna(655, 164));
const lopBase = unproject(801, 422, folded(801, 422));
// Dot lights are expressed in the 1086 x 1448 portrait frame. The falloff
// also depends on how far the butterfly is from the coat in world space.
const vert = `
 varying vec3 world;
 varying vec2 st;
 varying vec3 n;
 varying float lit;
 varying vec2 rest;
 attribute vec3 coat;
 uniform float breath, nip, lip, lag, fold, gust;
 uniform vec3 shift;
 uniform float kind;
 uniform mat4 tip, pin;
 uniform float corner;
 uniform vec4 bounds;
 void main(){
   vec3 p=position;
   vec2 s=uv;
   st=(s-bounds.xy)/bounds.zw;
   rest=s;
   if(kind==1.){
     float moving=coat.x;
     float b=breath*coat.y;
     p+=vec3(.74*shift.x*moving,.67*shift.y*moving,.54*shift.z*moving);
     p+=vec3((s.x-478.)*.019*b,4.7*b,17.*b);
     // Weight compresses the two planted forelegs by different amounts.
     p.y+=coat.z*(breath*1.6-.13*shift.x*sign(s.x-542.));
     p.x+=.043*coat.z*shift.x;
   }
   if(kind==2.){
     vec3 p0=(pin*vec4(p,1.)).xyz;
     vec3 p1=(pin*tip*vec4(p,1.)).xyz;
     p=mix(p0,p1,coat.x);
   }
   if(kind==3.){
     p=mix(p,(pin*vec4(p,1.)).xyz,coat.x);
     p.z+=coat.y*gust*1.7;
   }
   if(kind==4.){
     float u=s.x-553.,v=s.y-777.;
     p.y+=coat.x*(nip*7.9-1.68*lip)+coat.y*(3.36*lip-2.5*nip);
     p.x+=coat.x*(.13*nip*u+2.08*lip)+.019*coat.y*lip*u;
     p.z+=coat.x*(6.3*nip+2.7*lip);
     // Cloth tails flex about the scallop seam, independently of the cheeks.
     p.x+=coat.z*(fold*.93+lag*.53);
     p.y+=coat.z*(fold*.43+lag*.26);
     p.z+=coat.z*3.8*fold;
   }
   vec4 q=modelMatrix*vec4(p,1.);
   world=q.xyz;
   n=mat3(modelMatrix)*normal;
   vec3 key=normalize(vec3(-.78,.53,.4));
   lit=dot(n,key)-dot(normal,key);
   gl_Position=projectionMatrix*viewMatrix*q;
   if(kind<0.){
     gl_Position=vec4(s.x/543.-1.-.003*corner,1.-s.y/724.+.006*corner,0.,1.);
   }
 }`;
const frag = `
 uniform sampler2D picture;
 uniform float kind;
 uniform vec3 lightPosition;
 uniform float intensity;
 uniform vec3 shadow;
 varying vec3 n,world;
 varying vec2 st,rest;
 varying float lit;
 void main(){
   vec4 base=texture2D(picture,st);
   if(base.a<.0039)discard;
   vec3 col=base.rgb;
   if(kind>0.){
     col*=1.+clamp(lit,-.4,.4)*.197;
     vec3 L=lightPosition-world;
     float inc=max(.0,dot(normalize(n),normalize(L)));
     float fall=18200./(dot(L,L)+16630.);
     col+=intensity*vec3(1.,.668,.221)*fall*(.06+.17*inc)*(.52+.72*col);
   }
   if(kind==1.){
     vec2 q=world.xy-shadow.xy;
     float occlusion=exp(-dot(q/vec2(226.,65.),q/vec2(226.,65.)));
     col*=1.-occlusion*.36;
   }
   gl_FragColor=vec4(col,base.a);
 }`;
function area(scene, film, sampler, id, rect, steps, depth, binding) {
  const [x0, y0, x1, y1] = rect;
  const [cols, rows] = [ceil((x1 - x0) / steps), ceil((y1 - y0) / steps)];
  const geometry = new T.PlaneGeometry(1, 1, cols, rows),
    { position, uv } = geometry.attributes;
  const tweaks = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const x = x0 + (x1 - x0) * uv.getX(i),
      y = y1 - (y1 - y0) * uv.getY(i);
    const p = unproject(x, y, depth(x, y));
    position.setXYZ(i, p.x, p.y, p.z);
    uv.setXY(i, x, y);
    if (binding) tweaks.set(binding(x, y), i * 3);
  }
  geometry.setAttribute('coat', new T.BufferAttribute(tweaks, 3));
  geometry.computeVertexNormals();
  const material = new T.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: T.FrontSide,
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: {
      ...film,
      picture: { value: sampler.tex },
      bounds: { value: sampler.bounds },
      kind: { value: id },
      pin: { value: new T.Matrix4() },
      tip: { value: new T.Matrix4() },
    },
  });
  const patch = new T.Mesh(geometry, material);
  patch.renderOrder = id;
  patch.frustumCulled = false;
  scene.add(patch);
  return material.uniforms;
}
function pivot(matrix, q, point) {
  matrix.makeRotationFromQuaternion(q);
  const rotated = point.clone().applyQuaternion(q);
  matrix.setPosition(point.clone().sub(rotated));
}
export async function rabbit(width) {
  const scene = new T.Scene(),
    camera = lens(),
    maps = await materials();
  const renderer = new T.WebGLRenderer({ antialias: false, alpha: false, preserveDrawingBuffer: true });
  const size = (w) => renderer.setSize(w, (w * 4) / 3, false);
  size(width);
  const head = group(scene);
  head.matrixAutoUpdate = false;
  const film = {
    corner: { value: 0 },
    shift: { value: xyz(0, 0, 0) },
    nip: { value: 0 },
    lip: { value: 0 },
    lag: { value: 0 },
    breath: { value: 0 },
    fold: { value: 0 },
    gust: { value: 0 },
    shadow: { value: new T.Vector3() },
    lightPosition: { value: xyz(0, 0, 800) },
    intensity: { value: 0 },
  };
  // The set extends past the aperture when the camera tilts up toward the ears.
  area(scene, film, maps.drape, 0, [-215, -344, 1316, 1662], 15, (x, y) => bed(y));
  area(scene, film, maps.blossom, -1, [0, 0, 592, 369], 220, () => 0);
  scene.children.at(-1).renderOrder = 0.25;
  area(scene, film, maps.bib, 1, [0, 265, 945, 1325], 5, torso, (x, y) => {
    const inside = 1 - max(ease(283, 153, x) * ease(789, 918, y), ease(674, 849, x) * ease(799, 1003, y));
    const neck = ease(1195, 582, y) * inside;
    const paw = hill(abs(x - 540) - 108, y - 1138, 82, 73) * ease(1236, 1160, y);
    return [neck, inside * ease(1190, 889, y) * ease(385, 726, y), paw];
  });
  const a = area(head, film, maps.tall, 2, [546, 0, 786, 410], 3, pinna, (_, y) => [ease(222, 102, y), 0, 0]);
  const d = area(head, film, maps.dropped, 3, [700, 272, 1036, 869], 3, folded, (_, y) => [
    ease(404, 670, y),
    ease(509, 797, y),
    0,
  ]);
  area(head, film, maps.skull, 4, [245, 212, 972, 899], 3, skull, (x, y) => [
    hill(x - 553, y - 772, 40, 24),
    hill(x - 551, y - 795, 70, 19),
    ease(816, 899, x) * ease(628, 860, y),
  ]);
  const features = expressions(head, maps.original.tex, skull);
  let current;
  function update(t, loop) {
    const s = pose(t, camera, loop);
    film.corner.value = s.rest * ease(0, 0.71, t) * (0.8 + 0.8 * Math.sin(t * 0.89));
    head.matrix.copy(s.transform);
    head.matrixWorldNeedsUpdate = true;
    pivot(a.pin.value, s.earQ, tallBase);
    pivot(a.tip.value, s.tipQ, hinge);
    pivot(d.pin.value, s.foldQ, lopBase);
    const swing = ease(0, 14, s.roll) * ease(2, -11, s.yaw);
    d.pin.value.elements[12] += 14 * swing;
    d.pin.value.elements[13] -= 41 * swing;
    film.shift.value.fromArray(s.weight);
    film.breath.value = s.breath;
    film.nip.value = s.sniff;
    film.lip.value = s.chin;
    film.fold.value = s.lagZ;
    film.gust.value = s.lagY;
    film.lag.value = s.lagY;
    film.shadow.value.copy(unproject(567, 812, 275)).applyMatrix4(s.transform);
    const anchor = (x, y) => unproject(x, y, skull(x, y)).applyMatrix4(s.transform);
    const nose = unproject(553, 777, skull(553, 777))
      .add(xyz(2.01 * s.chin, 6.55 * s.sniff - 0.24 * s.chin, 6.03 * s.sniff + 2.59 * s.chin))
      .applyMatrix4(s.transform);
    const project = (p) => {
      const q = p.clone().project(camera);
      return [((q.x + 1) * W) / 2, ((1 - q.y) * H) / 2];
    };
    current = { s, anchor, nose, project, camera };
    return current;
  }
  function render(light, intensity = 0, view = [185, 453]) {
    features(current.s, view);
    if (light) film.lightPosition.value.copy(light);
    film.intensity.value = intensity;
    renderer.render(scene, camera);
    return renderer.domElement;
  }
  return { size, render, update, original: maps.source };
}
