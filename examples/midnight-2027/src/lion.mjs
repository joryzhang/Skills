import {
  W,
  H,
  TAU,
  rad,
  rng,
  mod,
  lim,
  sm,
  mix,
  bell,
  curve,
  halo,
  paper,
  grad,
  disc,
  sparkle,
  range,
  filmEdges,
  lightDust,
} from './common.mjs';
import { axis, V, joint, pivot, stage, dome, hill, matte, world } from './volume.mjs';
import { countdown, wish } from './time.mjs';
const { sin, cos, abs, sqrt, max, min, exp, PI } = Math;
// The front performer dips hips before every step, then straightens the arms.
// Translate the rear of the costume on a delayed path under the arch.
const beat = curve([
  [0, -108, -686, -70],
  [0.34, -90, -591, -130],
  [0.75, -106, -691, -125],
  [1.23, -128, -414, -80],
  [1.45, -123, -435, -100],
  [1.93, -58, 13, 210],
  [2.23, -35, -78, 198],
  [2.54, -34, -46, 167],
  [2.97, -95, -36, 0],
  [3.42, -66, -99, -13],
  [3.97, 67, 56, 98],
  [4.22, 95, 27, 67],
  [4.52, 96, 40, 1],
  [5.01, -43, -17, -43],
  [5.35, -53, -76, -61],
  [5.69, -38, -21, 150],
  [6.19, 34, 18, 261],
  [6.57, 52, -9, 247],
  [6.92, 54, -278, -80],
  [7.08, 48, -212, -55],
  [7.31, 21, -145, -31],
  [7.78, -75, -151, -130],
  [8, -85, -263, -77],
  [8.26, -72, -148, -70],
  [8.73, 72, -171, 13],
  [9, 84, -288, -93],
  [9.28, 63, -190, -30],
  [9.65, 4, -455, -146],
  [9.8, -19, -395, -125],
  [10.09, -2, 116, 265],
  [10.25, 23, 158, 298],
  [10.62, 7, -44, 273],
  [10.91, 1, 25, 225],
  [11.11, 8, 5, 170],
  [11.59, 55, -122, 47],
  [11.93, 32, -160, 19],
  [12.32, -32, -64, 26],
  [12.68, -46, -95, 14],
  [13.26, 14, -107, 29],
  [13.6, -11, -202, -52],
  [13.99, -14, -277, 3],
  [14.39, 1, -92, 37],
  [14.66, 4, -137, 66],
  [15.02, 19, -95, 83],
  [15.52, 58, -121, 13],
  [16.13, 31, -112, 54],
  [16.38, 1, -206, 44],
  [16.75, -14, -82, 123],
  [17.07, -4, -110, 116],
  [17.62, -5, -96, 96],
  [18.1, 1, -103, 100],
]);
const turn = curve([
  [0, -19, 2, 20],
  [0.58, 0, 14, 6],
  [1.19, 19, 5, 7],
  [1.42, 17, 3, 9],
  [1.95, 5, 3, -6],
  [2.31, 4, -1, -8],
  [2.89, -16, 7, -22],
  [3.35, -19, -4, -24],
  [3.91, 11, 12, 9],
  [4.42, 15, 6, 7],
  [5.12, -14, -5, -17],
  [5.45, -12, -6, -13],
  [5.9, 3, 6, 2],
  [6.24, 6, 9, 5],
  [6.77, 3, -6, -4],
  [7.04, 2, -14, -10],
  [7.49, -14, 2, -16],
  [7.96, -9, -14, -19],
  [8.24, 1, 2, -6],
  [8.57, 9, 3, 3],
  [8.99, 15, -13, 10],
  [9.37, 4, -2, 3],
  [9.69, -10, -15, -9],
  [10.08, -6, 10, -15],
  [10.37, 4, 6, -1],
  [10.63, 6, -6, 6],
  [10.98, -1, 4, -8],
  [11.5, 8, 0, -4],
  [11.95, 10, -7, 5],
  [12.25, -8, 8, -19],
  [12.66, -3, 4, -12],
  [12.98, 4, 9, -2],
  [13.33, -1, 1, -7],
  [13.95, -3, -21, -7],
  [14.44, 2, 5, -5],
  [14.79, -4, 1, -19],
  [15.46, 13, 1, 7],
  [15.92, 9, 4, 2],
  [16.38, -1, -9, -9],
  [16.82, -4, 6, -12],
  [17.52, 2, 1, -3],
  [18.1, 1, 3, -4],
]);
const jaw = curve([
  [0, 24],
  [1, 24],
  [1.27, 15],
  [1.49, 24],
  [1.89, 1],
  [2.22, 12],
  [2.58, 2],
  [2.92, 17],
  [3.27, 5],
  [3.46, 18],
  [3.91, 1],
  [4.23, 8],
  [4.48, 2],
  [4.83, 24],
  [5.15, 14],
  [5.43, 21],
  [5.76, 4],
  [6.07, 14],
  [6.26, 2],
  [6.56, 6],
  [6.9, 22],
  [7.18, 1],
  [7.53, 7],
  [7.92, 23],
  [8.23, 1],
  [8.63, 8],
  [8.95, 22],
  [9.19, 1],
  [9.59, 25],
  [9.78, 20],
  [10.05, 0],
  [10.47, 1],
  [10.72, 14],
  [10.96, 0],
  [11.42, 4],
  [11.86, 21],
  [12.37, 1],
  [12.59, 19],
  [12.81, 1],
  [13.32, 4],
  [13.93, 24],
  [14.35, 0],
  [14.91, 6],
  [15.2, 23],
  [15.55, 2],
  [16.08, 7],
  [16.38, 20],
  [16.76, 1],
  [17.16, 11],
  [17.55, 2],
  [18.1, 3],
]);
const drum = [
  0.22, 0.56, 0.79, 1.22, 1.53, 1.94, 2.22, 2.95, 3.44, 3.94, 4.3, 4.49, 5.06, 5.35, 5.68, 5.92, 6.18,
  6.52, 7, 8, 9, 9.31, 9.53, 9.74, 10, 10.62, 10.92, 11.56, 11.93, 12.38, 12.62, 12.84, 13.56, 14,
  14.37, 14.74, 15.16, 15.55, 16, 16.38, 16.75, 17.49,
];
// The drummer releases the eyelids just ahead of the accent. Hold the
// acknowledging bow, then finish the performance with a one-sided wink.
const snap = [1.37, 2.56, 3.46, 4.88, 5.32, 6.88, 7.89, 8.88, 9.62, 11.95, 15.13, 16.36];
const blink = (t, side) => {
  const at = t - side * 0.009;
  const nod = sm(13.68, 13.88, at) * sm(14.25, 14.01, at);
  const wink = side < 0 ? sm(17.08, 17.2, at) * sm(17.46, 17.31, at) : 0;
  return snap.reduce((a, p) => a + sm(-0.086, -0.01, at - p) * sm(0.12, 0.018, at - p), nod + wink);
};
const facePainting =
  'M104 746Q107 693 161 657L221 502L266 469L301 421Q296 381 342 394L357 383Q374 346 406 368L457 351L484 311L594 314L664 329Q687 305 710 336Q759 328 765 367L807 392L891 448L921 590Q982 646 1014 693L994 717Q1049 801 950 913L928 983L850 943L798 889Q733 807 610 828Q547 843 445 916L405 997Q298 1006 190 950L135 888L125 800Z';
const lower =
  'M428 886Q486 854 560 784L805 797L815 855Q825 911 795 922Q848 1018 811 1120L779 1150L757 1141L729 1199L704 1206L690 1193L665 1215L604 1214L593 1197L567 1203L547 1188L524 1186L502 1160L460 1147Q431 1104 424 1047L435 969Q441 940 420 907Z';
const brow = `
 for(int eye=0; eye<2; eye++){
  vec2 eyeCentre=eye==0?vec2(385.,693.):vec2(799.,642.);
  float u=eye==0?shut.x:shut.y;
  vec2 q=uvBase-eyeCentre;
  q.y+=q.x*.135;
  q/=vec2(117.,103.);
  float dis=length(q);
  if(dis<1.){
   // Upper and lower silk panels close along a smiling arc. The dark
   // braided seam stays visible through the longest lowered-head pose.
   float h=sqrt(max(0.,1.-q.x*q.x));
   float smile=(.89*q.x*q.x-.149)*h;
   float span=(1.-u)*1.11*h;
   float cut=q.y-u*smile;
   float dist=abs(cut)-span;
   float inside=smoothstep(-.026,.015,dist)*smoothstep(.018,.19,u);
   float stitch=.044*sin(149.*q.x+12.*sin(q.y*10.))+.032*sin(121.*q.y+43.*q.x);
   float bias=.94+stitch+.08*sin(2.*q.y-3.*q.x);
   vec3 scarlet=mix(vec3(.99,.184,.043),vec3(.455,.014,.025),dis*dis);
   vec3 lining=mix(vec3(1.,.873,.671),vec3(.88,.506,.263),dis*dis);
   vec3 cloth=mix(scarlet,lining,smoothstep(-.06,.06,cut));
   cloth=mix(cloth,scarlet,smoothstep(.68,.73,dis));
   float trim=(1.-smoothstep(.025,.052,abs(dist-.169)))*step(cut,0.);
   float curve=abs(dist-.322-.038*cos(12.*q.x));
   trim=max(trim,(1.-smoothstep(.015,.037,curve))*step(cut,0.));
   trim=max(trim,1.-smoothstep(.019,.045,abs(dis-.8)));
   vec3 foil=mix(vec3(1.,.63,.14),vec3(1.,.97,.64),.52+.48*cos(q.x*11.+q.y*7.));
   cloth=mix(cloth*bias,foil,trim);
   float thick=mix(.023,.106,smoothstep(.08,.63,h));
   float lash=1.-smoothstep(thick-.023,thick+.016,dist+stitch*.23);
   cloth=mix(cloth,vec3(.14,.035,.017),lash);
   float fuzz=.032*sin(91.*q.x-29.*sin(6.*q.y))+.038*sin(113.*(q.y+.9*q.x));
   float browShadow=1.-.36*smoothstep(.48,.82,-q.y);
   cloth*=browShadow*(.946+fuzz+.032*cos(6.*q.x-1.1));
   cloth+=vec3(.99,.63,.31)*(.18*exp(-6.*dot(q-sheen,q-sheen))+.036*fuzz);
   col=mix(col,cloth,inside*smoothstep(.10,.24,1.-dis));
   col+=vec3(1.,.92,.8)*.74*exp(-88.*dot(q-sheen,q-sheen))*(1.-inside);
  }
 }
`;
// Overlapping embroidered scallops sit on a tapered, flexing cloth tube.
function mantle() {
  const c = paper();
  c.fillStyle = '#980d08';
  c.fillRect(0, 0, W, H);
  const rnd = rng(749);
  for (let i = 0; i < 10; i++) {
    const y = 1420 - i * 92;
    for (let j = -1; j < 10; j++) {
      c.save();
      const x = j * 149 + (i % 2) * 74;
      c.translate(x, y);
      c.rotate(sin(j * 3) * 0.13);
      c.fillStyle = '#3d0201';
      c.beginPath();
      c.ellipse(0, 14, 90, 91, 0, 0, TAU);
      c.fill();
      const hue = (j + i * 2) % 5 === 1 ? '#0d674e' : '#d51e0d';
      for (const [sz, col] of [
        [89, '#783613'],
        [86, '#ffe1b5'],
        [69, '#b25015'],
        [66, '#f9c748'],
        [60, hue],
      ]) {
        c.fillStyle = col;
        c.beginPath();
        c.ellipse(0, 0, sz, 1.08 * sz, 0, 0, TAU);
        c.fill();
      }
      c.lineWidth = 3;
      c.strokeStyle = '#ffd265';
      for (let k = 0; k < 3; k++) {
        c.beginPath();
        c.arc(0, 8, 16 + 11 * k, -0.4, PI + 0.4);
        c.stroke();
      }
      disc(c, 0, 17, 10, '#ffc335');
      disc(c, -2, 13, 5, '#ffeba6');
      c.lineWidth = 1.25;
      for (let k = 0; k < 360; k++) {
        const a = rnd() * 3.45 - 0.19,
          r = 69 + 12 * rnd();
        c.strokeStyle = rnd() > 0.48 ? '#ffe6bdad' : '#ae431857';
        c.beginPath();
        c.moveTo(cos(a) * r, sin(a) * r);
        c.lineTo(cos(a + 0.035) * (r + 13), sin(a + 0.035) * (r + 17));
        c.stroke();
      }
      c.restore();
    }
  }
  return c.canvas;
}
function fall(seed) {
  const r = rng(seed);
  return range(191, (i) => {
    const start = i < 94 ? 9.96 + r() * 0.4 : -3 + r() * 18;
    const ang = -PI / 2 + (r() - 0.5) * 2.66;
    const speed = 590 + r() * 875;
    return {
      x: i < 94 ? 505 + r() * 95 : r() * W,
      y: i < 94 ? 930 : -100,
      r: r(),
      z: r(),
      v: [cos(ang) * speed, sin(ang) * speed],
      start,
      spin: r() * 6 + 4,
      col: i % 8,
    };
  });
}
function streamers(c, list, t, front) {
  c.save();
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    if (front !== b.z > 0.77) continue;
    const a = t - b.start;
    if (a < 0 || a > 6.3) continue;
    const launch = i < 94,
      F = launch ? (1 - exp(-1.11 * a)) / 0.98 : 0;
    const x = b.x + b.v[0] * F + sin(a * 3 + b.z * 45) * 50 + sin(a * 8 + b.r * 38) * 13;
    const y = launch ? b.y + b.v[1] * F + 162 * a * a : b.y + a * (241 + 102 * b.r) + cos(a * 3) * 15;
    if (!c.panoramaWidth && (x < -50 || x > W + 50 || y < -50 || y > H + 50)) continue;
    const w = 5 + 17 * b.z * b.r,
      clear = front ? 1 - 0.96 * hill(x - 545, y - 677, 224, 237) : 1;
    const s = sin(a * b.spin + b.z * 17);
    c.save();
    c.translate(x, y);
    c.rotate(b.r * TAU + a * b.spin * 0.4);
    c.scale(1, 0.11 + 0.89 * abs(s));
    c.globalAlpha = sm(0, 0.16, a) * sm(6.3, 5.6, a) * clear;
    const color = b.col === 2 ? '#ff5031' : b.col === 1 ? '#65edd0' : '#ffcf50';
    c.fillStyle = grad(c, -w * 0.9, 0, w * 0.9, 0, [
      s > 0 ? '#c56614' : '#942b00',
      color,
      s > 0.4 ? '#ffffcb' : color,
      color,
    ]);
    c.beginPath();
    c.moveTo(-w, 0);
    c.lineTo(-0.5 * w, -w * 0.66);
    c.lineTo(w * 0.95, -w * 0.38);
    c.lineTo(0.63 * w, w * 0.4);
    c.lineTo(-0.84 * w, w * 0.38);
    c.fill();
    c.restore();
    if (s > 0.91) {
      const flare = sm(0.91, 1, s) * clear;
      halo(c, x, y, w * 2.5, '#fff67a', 0.44 * flare);
      sparkle(c, x, y, w * 0.95 * flare, '#fffed7', a);
    }
  }
  c.restore();
}
function skull(x, y) {
  return (
    105 +
    191 * dome(x - 577, y - 660, 491, 370) +
    77 * hill(x - 608, y - 756, 252, 81) +
    49 * hill(x - 591, y - 544, 94, 103) +
    39 * hill(abs(x - 592) - 212, y - 657, 97, 98)
  );
}
export async function cinema(width, photo, back, view = null) {
  const st = stage(width, false, view);
  const { scene, shell, globals: g } = st;
  g.dye.value.set(1.04, 1.025, 1.04);
  g.lustre.value = 0.19;
  const head = joint(scene),
    curl = joint(head),
    muzzle = joint(head);
  const e1 = joint(head),
    e2 = joint(head);
  const neck = world(577, 705, 145);
  const fringe = (x, y, p, j) => (y < 930 ? 1 : 0.22 + 0.78 * sm(48, 172, p[j + 1]));
  const dark = paper();
  dark.fillStyle = grad(dark, 0, 780, 0, 1034, ['#300009', '#790002', '#290505']);
  dark.fillRect(0, 0, W, H);
  const neckFabric = matte(mantle(), [0, 523, 1086, 1448], null);
  const cloak = shell(scene, neckFabric, (x, y) => -94 + 171 * dome(x - 536, y - 1038, 545, 866), 0.2, {
    step: 8,
    flip: true,
    finish: `
  col*=.42+.49*sin(st.x*3.14159);
  col*=.56+.44*smoothstep(.21,.65,st.y);
  gl_FragColor.rgb=col;
 `,
  });
  const drumShade = matte(
    dark.canvas,
    [200, 643, 946, 1070],
    'M232 810 Q523 622 902 737L827 966Q620 1114 295 979Z',
    { blur: 7 },
  );
  shell(head, drumShade, () => 136, 0.6, { step: 12 });
  const beard = matte(photo, [363, 725, 880, 1248], lower, { blur: 2.2, edge: fringe });
  const mouth = shell(
    muzzle,
    beard,
    (x, y) => 323 + 65 * dome(x - 638, y - 956, 220, 361) - 0.26 * (y - 860),
    1.3,
    { step: 4 },
  );
  const ear1 = matte(
    photo,
    [0, 343, 370, 724],
    'M22 501 Q1 439 122 386 Q188 354 321 493L260 681Q17 707 22 501Z',
    { blur: 4 },
  );
  const ear2 = matte(
    photo,
    [747, 276, 1060, 690],
    'M765 440Q874 288 961 321Q1083 330 1007 549Q958 623 882 631Z',
    { blur: 4 },
  );
  shell(e1, ear1, (x, y) => 73 + 51 * dome(x - 162, y - 533, 148, 156), 1.4, { step: 5 });
  shell(e2, ear2, (x, y) => 69 + 41 * dome(x - 896, y - 485, 141, 173), 1.4, { step: 5 });
  const main = matte(photo, [52, 295, 1068, 1040], facePainting, { blur: 2.5 });
  const mask = shell(head, main, skull, 3, {
    step: 5,
    decl: 'uniform vec2 shut,sheen;',
    finish: brow,
    extra: { shut: { value: [0, 0] }, sheen: { value: [0, 0] } },
  });
  const tuft = matte(
    photo,
    [378, 120, 723, 490],
    'M441 344L468 312L490 175Q495 151 518 166 Q574 207 587 282Q682 303 666 408Q654 464 565 453Q453 485 427 396Z',
    { blur: 2.8 },
  );
  shell(curl, tuft, (x, y) => 125 + 143 * dome(x - 545, y - 366, 119, 119), 4, { step: 4 });
  const coin = world(546, 415, 215);
  const anchor = world(598, 850, 62);
  const bottom = paper();
  const clip = new Path2D(
    'M-5 1128Q65 1133 115 1198Q201 1167 251 1242Q309 1249 342 1282Q352 1229 563 1238Q746 1246 753 1279Q794 1205 911 1160Q1042 1114 1096 1159V1460H-10Z',
  );
  bottom.save();
  bottom.clip(clip);
  if (!view) bottom.drawImage(back, 0, 0);
  bottom.restore();
  const bits = fall(671),
    edges = filmEdges(0.44, '#330000');
  const brows = [];
  mask.each((i, x, y, X, Y, Z) => {
    const a = hill(x - 349, y - 552, 173, 68),
      b = hill(x - 802, y - 478, 138, 75);
    if (a + b > 0.002) brows.push([i, X, Y, Z, a, b]);
  });
  const fringeMesh = [];
  mouth.each((i, x, y, X, Y, Z) => {
    const v = sm(958, 1202, y);
    if (v > 0.0005) fringeMesh.push([i, X, Y, Z, v]);
  });
  const shake = (t) => drum.reduce((v, p) => v + bell(t, p + 0.053, 0.056), 0);
  return (c, t) => {
    const [x, y, z] = beat(t),
      [oldX, oldY] = beat(t - 0.096);
    const [yaw, lift, roll] = turn(t),
      [pYaw, pLift, pRoll] = turn(t - 0.098);
    const hit = shake(t);
    const closure = jaw(t)[0],
      prev = jaw(t - 0.12)[0];
    const jump = bell(t, 10.23, 0.24);
    const dance = sm(0, 1.51, t) * (1 - sm(16.8, 18, t));
    const zoom = 1 + 0.062 * sin(t * 0.9) + 0.138 * bell(t, 6.066, 0.95) - 0.033 * sm(7, 12, t);
    const scale = (0.838 + 0.138 * bell(t, 6.18, 0.45) + 0.075 * jump - 0.048 * sm(11, 12, t)) * 0.988;
    const l = blink(t, -1),
      r = blink(t, 1);
    const q = axis(yaw, lift, roll);
    head.pose(pivot(neck, q, V(x - 23, y, z), scale));
    muzzle.pose(pivot(anchor, axis(0, closure, 0)));
    const force = lim((oldY - y) * 0.09, -13, 13);
    curl.pose(
      pivot(coin, axis(pYaw - yaw, force, (pRoll - roll) * 0.79 + 2.34 * sin(10.6 * t) * dance)),
    );
    e1.pose(
      pivot(
        world(231, 550, 119),
        axis(pYaw - yaw, force, (pRoll - roll) * 0.72 + force - 7 * l + 2.74 * sin(11 * t)),
      ),
    );
    e2.pose(
      pivot(
        world(896, 509, 86),
        axis(yaw - pYaw, force * 0.9, (pRoll - roll) * 0.62 - force + 8 * r - 2.72 * sin(11 * t)),
      ),
    );
    const d = lim((oldX - x) * 0.55 + (pRoll - roll) * 3, -57, 57);
    for (const [i, X, Y, Z, u] of fringeMesh) {
      const w = sin(X * 0.055 + t * 6.9);
      mouth.pos.setXYZ(
        i,
        X + u * (d + 17 * sin(6.08 * t) + w * 3.6 + 2.48 * roll),
        Y + u * (lim((oldY - y) * 0.41, -41, 62) + 0.05 * d + 3 * w),
        Z + u * (4 * (prev - closure) + 6 * sin(2 * t + X * 0.032)),
      );
    }
    mouth.pos.needsUpdate = true;
    const eyelift = 6 + 8 * hit;
    for (const [i, X, Y, Z, a, b] of brows)
      mask.pos.setXYZ(i, X, Y + a * (eyelift - l * 25) + b * (eyelift - r * 24), Z + 4 * hit * (a + b));
    mask.pos.needsUpdate = true;
    mask.u.shut.value = [l, r];
    mask.u.sheen.value = [-0.18 - yaw * 0.013, -0.29 + lift * 0.015];
    g.light.value.set(656 * sin(t * 2), 486, 600);
    g.flash.value.set(0.11, 0.096, 0.056).multiplyScalar(0.53 + 0.27 * hit + 1.3 * jump);
    const neckX = oldX * 0.63 + x * 0.36 - 30,
      neckY = y * 0.65 + oldY * 0.33;
    cloak.each((i, X, Y) => {
      const k = (Y - 523) / 925,
        dx = (X - 543) / 543;
      const angle = dx * 1.455;
      const radius = 276 + 142 * k + 10 * sin(k * 16 + t * 6);
      const atX = neckX * (1 - k) - 172 * k - 53 * sin(t * 3.6 - 4 * k) * k + (1 - k) * roll * 1.08;
      const atY = mix(704 - neckY, 1542, k);
      const w = world(
        539 + atX + radius * sin(angle),
        atY + 12 * sin(t * 4 + k * 5) * cos(dx),
        -146 + 168 * cos(angle) + 0.5 * z * (1 - k),
      );
      cloak.pos.setXYZ(i, w.x, w.y, w.z);
    });
    cloak.pos.needsUpdate = true;
    st.camera(
      9 * sin(0.63 * t),
      -9 + 7 * cos(t * 0.33),
      34 * (zoom - 1) + 77 * bell(t, 4.36, 1.36) - 153 * jump,
      39 * sin(1.19 * t),
      12 * cos(0.57 * t),
      -0.51 * sin(1.67 * t),
    );
    const spark = st.project(world(510, 170, 132).applyMatrix4(head.matrix)),
      facePoint = st.project(world(574, 534, skull(574, 534)).applyMatrix4(head.matrix));
    const magnify = 1.045 + 0.019 * cos(0.88 * t) + 0.015 * hit;
    if (!view)
      c.drawImage(
        back,
        543 * (1 - magnify) - x * 0.044,
        724 * (1 - magnify) + 0.25 * hit,
        W * magnify,
        H * magnify,
      );
    c.save();
    c.globalCompositeOperation = 'lighter';
    halo(c, 543, 551, 854, '#ff9b35', 0.22 + 0.06 * sin(t * 4) + hit * 0.21);
    for (const p of drum) {
      const a = t - p;
      if (a < 0 || a > 0.77) continue;
      c.globalAlpha = sm(0.77, 0, a) * 0.5;
      c.lineWidth = 4 * (1 - a);
      c.strokeStyle = '#ffb517';
      c.beginPath();
      c.arc(546, 1227, 114 + 1048 * a, 0, TAU);
      c.stroke();
    }
    if (t > 9.84) {
      const k = sm(9.86, 10.22, t) * sm(13.54, 10.2, t);
      c.save();
      c.translate(543, 737);
      c.rotate(t * 0.07);
      c.globalAlpha = k * 0.54;
      for (let i = 0; i < 59; i++) {
        c.rotate(TAU / 59);
        c.fillStyle = grad(c, 326, 0, 753, 0, ['#ffb61a00', '#ff9838ad', '#ffd87700']);
        c.beginPath();
        c.moveTo(246, 0);
        c.lineTo(805, 17);
        c.lineTo(805, -17);
        c.fill();
      }
      c.restore();
    }
    c.restore();
    streamers(c, bits, t, false);
    c.drawImage(st.paint(t), ...(view ?? [0, 0, W, H]));
    c.save();
    c.globalCompositeOperation = 'lighter';
    const f =
      bell(t, 1.88, 0.13) +
      bell(t, 5.88, 0.13) +
      bell(t, 10.16, 0.18) +
      bell(t, 14.44, 0.18) +
      bell(t, 16.71, 0.19);
    halo(c, ...facePoint, 86, '#ffd060', 0.78 * f);
    sparkle(c, facePoint[0] + 19, facePoint[1] - 9, 48 * f, '#fff9c0', t);
    halo(c, 978, 545, 300, '#fe771b', 0.25 * hit);
    c.restore();
    // The foreground drum skin and the head have different recoil times.
    if (!view) c.drawImage(bottom.canvas, 0, -6 * hit, W, H + 7 * hit);
    lightDust(c, t, 530, 1260, 771, 133, 0.57 + hit * 0.4, '#ffd356', 90);
    streamers(c, bits, t, true);
    if (!view) {
      c.drawImage(edges, 0, 0, W, H);
      countdown(c, t, 543, 166, 108, 'lion');
      wish(c, t, 543, 105, 354, '好事连连', 2, 1.32);
    }
    return { mirror: facePoint, crown: spark, open: 25 - closure, hit, jump };
  };
}
