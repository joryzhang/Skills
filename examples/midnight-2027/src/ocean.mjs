import * as T from 'three';
import { W, H, TAU, sm, lim, rng, range, halo, grad, sparkle, disc, bell, curve } from './common.mjs';
// The water grid is sampled more densely near camera. Projection is off axis
// (horizon at 938px). Position, slope, glint and foam share the same waves.
const waterVertex = `
uniform vec4 gate;
uniform float now;
varying vec2 beach;
varying vec3 slope;
varying vec2 land;
varying float flash;
const float horizon=938.,f=1300.,h=130.;
void swell(inout vec3 pos,inout vec3 grad,vec2 k,float a,float v,float t){
  float r=dot(pos.xz,k)+v*t;
  float cs=cos(r),sn=sin(r);
  float q=.69*a/length(k);
  pos.y+=sn*a;
  pos.xz+=k*q*cs;
  grad.xy-=k*cs*a;
  grad.z+=a*sn;
}
void impact(inout vec3 pos,inout vec3 g,vec2 at,float seconds,float amplitude){
  vec2 d=pos.xz-at;
  float r=max(1.,length(d));
  float u=r-118.*seconds;
  float w=amplitude*exp(-.46*seconds-.000057*u*u)*smoothstep(0.,.31,seconds);
  float a=w*cos(.105*u);
  g.xy+=w*.105*d/r*sin(.105*u);
  g.z+=a;
  pos.y+=a;
  flash+=w*.115;
}
void main(){
  float t=now;
  float y=mix(943.,1580.,uv.y);
  float z=f*h/(y-horizon);
  float x=gate.x+mix(-81.,gate.z+81.,uv.x);
  vec3 s=vec3((x-543.)*z/f,0.,z);
  vec3 g=vec3(0.);
  flash=0.;
  swell(s,g,vec2(.01,.024),3.81,1.16,t);
  swell(s,g,vec2(-.028,.016),1.98,1.49,t);
  swell(s,g,vec2(-.056,-.092),1.08,2.08,t);
  swell(s,g,vec2(.13,.063),.42,-2.7,t);
  swell(s,g,vec2(.161,-.182),.204,3.87,t);
  swell(s,g,vec2(-.035,.287),.17,3.79,t);
  impact(s,g,vec2(-200.,1110.),t-2.13,3.2);
  impact(s,g,vec2(-223.,1330.),t-7.61,8.3);
  impact(s,g,vec2(336.,1322.),t-11.93,11.);
  impact(s,g,vec2(-83.,1300.),t-12.31,10.);
  land=s.xz;
  vec2 p=vec2(543.+f*s.x/s.z,horizon+f*(h-s.y)/s.z);
  beach=vec2(x,y);
  slope=g;
  gl_Position=vec4((p-gate.xy)*(vec2(2.,-2.)/gate.zw)+vec2(-1.,1.),.5,1.);
}
`;
const waterFragment = `
uniform sampler2D sea;
uniform vec4 gate;
uniform float moonX;
uniform float now;
varying vec2 beach;
varying vec3 slope;
varying vec2 land;
varying float flash;
void main(){
  float t=now;
  vec2 p=beach;
  vec2 e=slope.xy;
  float glass=sin(dot(land,vec2(.42,.25))-5.83*t);
  float twirl=sin(dot(land,vec2(-.18,.73))+6.19*t);
  float dist=smoothstep(955.,1100.,p.y);
  e+=.026*dist*vec2(glass+twirl,twirl-glass);
  float a=clamp(.72*dist+.23,0.,1.);
  vec2 q=(p-gate.xy+vec2(e.x*24.,e.y*4.)*a)/gate.zw;
  vec3 col=texture2D(sea,q).rgb;
  float facing=clamp(.66+1.8*e.y,.18,1.07);
  col*=.34+.78*facing;
  vec2 highlight=vec2(.00043*(p.x-moonX-6.)+e.x,.104+e.y);
  float streak=exp(-740.*dot(highlight,highlight));
  float strip=exp(-pow(abs(.0053*(p.x-moonX)),2.));
  vec2 auras=vec2(p.x+e.x*482.-811.+129.*sin(.009*p.y+t),p.y-1170.);
  float current=exp(-.000026*dot(auras,auras));
  float froth=smoothstep(.092,.297,e.y-.47*e.x)*(.65+.35*glass);
  float lights=pow(facing,6.)*.57;
  col+=vec3(.72,.9,1.)*froth*(.06+.67*flash);
  col+=vec3(1.,.784,.53)*(.79*streak*strip+.144*strip*lights);
  col+=vec3(.01,.82,.93)*current*lights*.52;
  float u=clamp((t-4.96)/2.68,0.,1.);
  vec2 s=vec2(930.-611.*u+86.*sin(t*3.)+e.x*610.,1214.+79.*sin(t*2.95)-130.*u);
  vec2 wake=vec2((p.x-s.x)*.003,(p.y-s.y)*.007);
  float glimmer=exp(-dot(wake,wake))*smoothstep(4.5,5.8,t)*(1.-smoothstep(7.7,9.,t));
  col+=vec3(.03,.76,.98)*(.29+lights)*glimmer;
  col+=vec3(.05,.69,.82)*flash*(.071+lights*.39);
  gl_FragColor=vec4(col,smoothstep(946.,982.,beach.y));
}
`;
// The curtains have separate ribbons of light at the lower edge, with longer
// wavelengths high in the column. Phase transport runs along the magnetic arc.
const curtain = `
uniform float now;
varying vec2 p;
uniform sampler2D plate;
uniform float protectHighlights;
float lightRibbon(float x,float y,float t,float a,float s){
  float u=x+(.3-y)*.16+.028*sin(8.*x+4.8*y+1.2*t)+.011*sin(19.*x+2.3*y+t);
  float phase=6.28*u+.29*t+a;
  float f=sin(phase*1.43+.38*cos(t*.6));
  float g=sin(phase*2.2-.546*t+1.6);
  float bend=.5+.46*sin(1.1*phase+g*.54+.24*t);
  float h=s+.106*f+.085*g+.027*sin(phase*4.+2.*g);
  float v=h-y;
  float ribbon=smoothstep(-.026,.027,v)*exp(-max(0.,v)*9.2);
  float band=pow(max(.0,.46+.4*sin(phase*3.+.52*g)+.148*cos(phase*5.1+1.2*t)),.8);
  float flick=.735+.045*sin(437.*u+g*23.+3.*f)+.052*sin(517.*u+4.7*t+f*16.);
  flick+=.073*sin(97.*u+f*5.-t)+.048*cos(302.*u+g*18.+3.11*t);
  return (.42*band+.73*bend)*((ribbon+.46*exp(-abs(v)*14.))*flick);
}
void main(){
  float x=p.x,y=p.y,t=now;
  float a=lightRibbon(x,y,t,1.52,.35);
  float b=lightRibbon(1.1-x,y,t*.67,2.3,.69);
  float c=lightRibbon(x+.01,y+.05,t,1.52,.35);
  float f=.42+.28*smoothstep(.2,7.1,t)+.72*exp(-.3*(t-10.)*(t-10.));
  vec3 col=vec3(.051,.867,.507)*a+vec3(.067,.724,.768)*b*.68+vec3(.38,.041,.53)*c*.48;
  float fade=1.-smoothstep(.75,.982,y);
  vec3 sky=texture2D(plate,p*vec2(1.,.605)).rgb;
  float transmit=1.-protectHighlights*smoothstep(.31,.94,sky.g);
  gl_FragColor=vec4(sky+col*f*fade*transmit,1.);
}
`;
export function ocean(stage, image, view = null) {
  const gate = view ?? [0, 0, W, H];
  const { scene, globals } = stage;
  const sea = new T.Texture(image);
  sea.flipY = false;
  sea.needsUpdate = true;
  const waves = new T.Mesh(
    new T.PlaneGeometry(2, 2, view ? 416 : 233, 169),
    new T.ShaderMaterial({
      vertexShader: waterVertex,
      fragmentShader: waterFragment,
      uniforms: {
        now: globals.now,
        sea: { value: sea },
        gate: { value: gate },
        moonX: { value: view ? gate[0] + 0.273 * gate[2] : 464 },
      },
      transparent: true,
      side: T.DoubleSide,
      depthTest: false,
      depthWrite: false,
      forceSinglePass: true,
    }),
  );
  waves.frustumCulled = false;
  waves.renderOrder = -1;
  scene.add(waves);
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      vertexShader: `varying vec2 p;
    void main(){ p=vec2(uv.x,1.-uv.y); gl_Position=vec4(position.x,1.-p.y*1.21,.8,1.); }`,
      fragmentShader: curtain,
      uniforms: {
        now: globals.now,
        plate: { value: sea },
        protectHighlights: { value: view ? 0.98 : 0 },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -2;
  scene.add(sky);
}
// Stars scatter along a descending trajectory, then refract on the surface.
export function heavens(c, t, stars, view = null) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (const [x, y, b, f, i] of stars) {
    const h = 0.53 + 0.47 * sin(t * f + i);
    if (y < 745) {
      c.globalAlpha = 0.27 + 0.66 * h;
      disc(c, x, y, 0.4 + b * b * 1.25, i > 4 ? '#ffeab6' : '#c5ebff');
      if (b > 0.89) halo(c, x, y, 18 * b, '#8ecbff', 0.47 * h);
      if (b > 0.984) sparkle(c, x, y, h * 9, '#fffde4', 0.1 * t);
    }
  }
  c.globalAlpha = 1;
  if (view)
    halo(
      c,
      view[0] + 0.273 * view[2],
      view[1] + 0.335 * view[3],
      290,
      '#a4e7ff',
      0.081 + 0.035 * sin(t),
    );
  else halo(c, 344, 410, 302, '#a4e7ff', 0.26 + 0.11 * sin(t));
  if (!view) halo(c, 998, 937, 32, '#ffa727', 0.83 + 0.16 * sin(9 * t));
  for (const [x, y, p, v, dy, size] of [
    [1060, 91, 0.31, -401, 487, 1],
    [670, 5, 0.78, -680, 356, 0.52],
    [985, 254, 3.14, -446, 352, 0.45],
    [21, 111, 4.65, 368, 287, 0.49],
    [990, 117, 6.29, -391, 241, 0.54],
    [791, -7, 12.14, -466, 238, 0.42],
    [1088, 99, 14.35, -558, 325, 0.48],
    [36, -9, 15.74, 405, 265, 0.36],
  ]) {
    const u = t - p;
    if (u < 0 || u > 2.24) continue;
    const a = (view ? view[0] + (view[2] * x) / W : x) + v * u,
      b = y + dy * u + (view ? view[1] : 0),
      tail = 0.22 * size + 0.17;
    const life = sm(0, 0.51, u) * sm(size > 0.9 ? 1.822 : 1.49, size > 0.9 ? 1.7 : 0.89, u);
    c.globalAlpha = life;
    const g = grad(c, a - v * tail, b - dy * tail, a, b, ['#52aeff00', '#8fddff42', '#ffefae']);
    c.strokeStyle = g;
    c.lineWidth = size * 3;
    c.beginPath();
    c.moveTo(a - v * tail, b - dy * tail);
    c.lineTo(a, b);
    c.stroke();
    halo(c, a, b, 95 * size, '#a3f3ff', 0.76);
    halo(c, a, b, 47 * size, '#ffdb8c', 0.88);
    sparkle(c, a, b, 14 * size, '#ffffff', t * 0.6);
    for (let i = 0; i < 53; i++) {
      const d = (tail * i) / 53,
        r = 2.3 * size * (1 - i / 53);
      c.globalAlpha = life * (1 - i / 53) * (0.55 + 0.44 * sin(i + t * 8));
      disc(c, a - v * d + 52 * d * cos(i * 23), b - dy * d + 56 * d * sin(i * 12), r, '#fff9d6');
    }
  }
  c.restore();
}
const { sin, cos } = Math;
export function starField(view = null) {
  const r = rng(82147);
  return range(view ? 676 : 309, () => [
    view ? view[0] + r() * view[2] : r() * W,
    r() * 762,
    r(),
    0.61 + r() * 3,
    r() * TAU,
  ]);
}
