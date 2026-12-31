// Inverse projection at the resting pose. A shell's depth is independent of
// its UVs. Joints turn about anatomical landmarks in 3D, never screen space.
import * as T from 'three';
import { W, H, paper, lim, rad } from './common.mjs';
export const V = (x, y, z) => new T.Vector3(x, y, z);
export const D = 3650;
export function world(x, y, z = 0) {
  const k = 1 - z / D;
  return V((x - W / 2) * k, (H / 2 - y) * k, z);
}
export const axis = (yaw = 0, up = 0, rot = 0) =>
  new T.Quaternion().setFromEuler(new T.Euler(-up * rad, yaw * rad, rot * rad, 'YXZ'));
export function pivot(center, q, change = V(0, 0, 0), scale = 1) {
  const k = center.clone().applyQuaternion(q).multiplyScalar(scale);
  return new T.Matrix4().compose(center.clone().add(change).sub(k), q, V(scale, scale, scale));
}
export function joint(parent) {
  const g = new T.Group();
  g.matrixAutoUpdate = false;
  parent.add(g);
  g.pose = (m) => {
    g.matrix.copy(m);
    g.matrixWorldNeedsUpdate = true;
    return g;
  };
  return g;
}
export const hill = (x, y, a, b) => Math.exp(-((x / a) ** 2 + (y / b) ** 2));
export const dome = (x, y, a, b) => {
  const f = 1 - (x / a) ** 2 - (y / b) ** 2;
  return f > 0.18 ? Math.sqrt(f) : 0.424 + 1.17 * Math.max(-0.32, f - 0.18);
};
export function matte(photo, box, path, options = {}) {
  const [x0, y0, x1, y1] = box;
  const w = x1 - x0,
    h = y1 - y0;
  const { blur = 2, patch, edge, cut } = options;
  const g = paper(w, h, true);
  g.translate(-x0, -y0);
  g.drawImage(photo, 0, 0, W, H);
  if (patch) patch(g);
  const m = paper(w, h, true);
  m.translate(-x0, -y0);
  if (blur) m.filter = 'blur(' + blur + 'px)';
  if (path) m.fill(new Path2D(path));
  else m.fillRect(x0, y0, w, h);
  if (cut) {
    m.globalCompositeOperation = 'destination-out';
    m.fill(new Path2D(cut));
  }
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(m.canvas, x0, y0);
  if (edge) {
    const im = g.getImageData(0, 0, w, h),
      data = im.data;
    for (let j = 0, i = 0; j < h; j++)
      for (let k = 0; k < w; k++, i += 4) {
        if (!data[i + 3]) continue;
        data[i + 3] *= lim(edge(k + x0, j + y0, data, i));
      }
    g.putImageData(im, 0, 0);
  }
  const tex = new T.CanvasTexture(g.canvas);
  tex.flipY = false;
  tex.generateMipmaps = true;
  return { tex, box };
}
const vtx = `
 varying vec2 st;
 varying vec3 wp;
 varying vec3 norm;
 varying float illum;
 varying vec2 uvBase;
 attribute vec2 source;
 void main(){
   uvBase=source;
   st=uv;vec4 p=modelMatrix*vec4(position,1.);
   wp=p.xyz;
   norm=normalize(mat3(modelMatrix)*normal);
   vec3 key=normalize(vec3(-.74,.45,.49));
   illum=dot(norm,key)-dot(normal,key);
   gl_Position=projectionMatrix*viewMatrix*p;
 }`;
const frag = `
 uniform sampler2D artwork;
 uniform float alpha;
 uniform float now;
 uniform vec3 dye;
 uniform vec3 flash;
 uniform vec3 light;
 uniform float lustre;
 varying vec2 st;
 varying vec3 wp;
 varying vec3 norm;
 varying float illum;
 varying vec2 uvBase;
 void main(){
  vec4 pixel=texture2D(artwork,st);
  if(pixel.a<.004)discard;
  vec3 n=normalize(norm);
  vec3 ray=normalize(light-wp);
  float rim=pow(clamp(1.-n.z,0.,1.),2.);
  float catchlight=pow(max(0.,dot(n,normalize(ray+vec3(0.,0.,1.)))),26.);
  vec3 col=pixel.rgb*dye*(1.+.22*clamp(illum,-.47,.47));
  col+=flash*(.22+.78*max(dot(ray,n),0.)+.46*rim)*(.27+pixel.rgb);
  col+=lustre*catchlight*pow(pixel.rgb,vec3(1.9));
  // actor finish
  gl_FragColor=vec4(col,alpha*pixel.a);
 }`;
export function stage(width, aa = false, view = null) {
  // An off-axis gate can see beyond the original vertical frame. Preserve the
  // coordinates of projected joints so each rig can share a choreography.
  const [left, top, vw, vh] = view || [0, 0, W, H];
  const renderer = new T.WebGLRenderer({
    antialias: aa,
    alpha: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setSize(width, Math.round((width * vh) / vw), false);
  const cam = new T.PerspectiveCamera((Math.atan(H / 2 / D) * 360) / Math.PI, W / H, 30, 9500);
  if (view) cam.setViewOffset(W, H, left, top, vw, vh);
  const scene = new T.Scene();
  const globals = {
    now: { value: 0 },
    light: { value: V(-290, 550, 500) },
    flash: { value: V(0, 0, 0) },
    dye: { value: V(1, 1, 1) },
    lustre: { value: 0.12 },
  };
  function camera(cx = 0, cy = 0, depth = 0, dx = 0, dy = 0, roll = 0) {
    cam.position.set(cx + dx, cy + dy, D - depth);
    cam.lookAt(cx, cy, 0);
    cam.rotateZ(roll * rad);
    cam.updateMatrixWorld();
  }
  camera();
  function project(p) {
    const s = p.clone().project(cam);
    return [left + ((s.x + 1) * vw) / 2, top + ((1 - s.y) * vh) / 2];
  }
  function shell(
    parent,
    layer,
    z,
    order,
    { step = 5, finish = '', extra = {}, color, flip = false, grid, decl = '' } = {},
  ) {
    const [x0, y0, x1, y1] = layer.box,
      w = x1 - x0,
      h = y1 - y0;
    const cols = grid?.[0] ?? Math.ceil(w / step),
      rows = grid?.[1] ?? Math.ceil(h / step);
    const geo = new T.PlaneGeometry(1, 1, cols, rows),
      { uv, position: pos } = geo.attributes;
    const base = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const x = x0 + w * uv.getX(i),
        y = y1 - h * uv.getY(i);
      const q = world(x, y, z(x, y));
      pos.setXYZ(i, q.x, q.y, q.z);
      uv.setXY(i, (x - x0) / w, (y - y0) / h);
      base[2 * i] = x;
      base[2 * i + 1] = y;
    }
    const rest = pos.array.slice();
    geo.setAttribute('source', new T.BufferAttribute(base, 2));
    geo.computeVertexNormals();
    const mat = new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      transparent: true,
      side: flip ? T.DoubleSide : T.FrontSide,
      vertexShader: vtx,
      fragmentShader: decl + '\n' + frag.replace('// actor finish', finish),
      uniforms: {
        ...globals,
        artwork: { value: layer.tex },
        alpha: { value: 1 },
        ...(color ? { dye: { value: color } } : {}),
        ...extra,
      },
    });
    const mesh = new T.Mesh(geo, mat);
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    parent.add(mesh);
    mesh.u = mat.uniforms;
    mesh.rest = rest;
    mesh.xy = base;
    mesh.pos = pos;
    mesh.each = (fn) => {
      for (let i = 0; i < pos.count; i++)
        fn(i, base[2 * i], base[2 * i + 1], rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]);
    };
    return mesh;
  }
  function paint(t) {
    globals.now.value = t;
    renderer.render(scene, cam);
    return renderer.domElement;
  }
  return { cam, renderer, scene, globals, camera, project, shell, paint };
}
