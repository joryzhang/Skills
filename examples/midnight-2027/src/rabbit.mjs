import {
  W,
  H,
  rad,
  sm,
  lim,
  mix,
  curve,
  bell,
  halo,
  lightDust,
  flurries,
  filmEdges,
  range,
  rng,
  paper,
  disc,
  sparkle,
} from './common.mjs';
import { V, D, stage, dome, hill, matte, joint, pivot, world, axis } from './volume.mjs';
import { countdown, wish } from './time.mjs';
import { pyro } from './sparks.mjs';

const { sin, cos, abs, max, min, sqrt, exp } = Math;
// Gaze leads the neck, then the shoulders settle. Ear roots and tips run on
// separate clocks. A launch crosses the horizon about a second before a boom.
const turn = curve([
  [0, 12, -8, 10],
  [0.53, 14, -9, 12],
  [0.83, 13, -7, 10],
  [1.29, 6, -3, 7],
  [1.66, 3, -2, 4],
  [2.16, 4, -2, 5],
  [2.63, -5, 1, -2],
  [3.18, -4, 1, -1],
  [3.69, 2, 4, -3],
  [4.2, 1, 3, -2],
  [4.73, 10, 3, -6],
  [5.06, 9, 3, -5.5],
  [5.66, -1, 1, 0],
  [6.1, -2, 0.5, 1],
  [6.59, 3, -3, 6],
  [7.27, 7, -6, 9],
  [7.58, 7.8, -5, 8],
  [8.12, 13, -3, 1.1],
  [8.48, 12, -3, 1.8],
  [8.98, 13, 2, -1.8],
  [9.22, 9, 1, 1],
  [9.77, -1, -3, 4],
  [10.04, -3, 1, 0],
  [10.34, 0, 5, -3.6],
  [10.72, 1, 4, -3],
  [11.33, -5, 6, -5],
  [11.84, -6, 5, -4.5],
  [12.47, 3, 2, -2],
  [12.94, 5, 2, -2.3],
  [13.54, 2, -4, 5],
  [14.23, -3, -7, 7],
  [14.65, -2, -7, 7.5],
  [15.31, 7, -4, 9],
  [15.91, 8, -4, 10],
  [16.55, 1, 2, 2],
  [17.09, 1, 1, 2.5],
  [17.66, -1, 3, -1],
  [18.24, -1.5, 2, -1.45],
]);
const lean = curve([
  [0, 5, -19, -19],
  [0.59, 12, -21, 6],
  [1.54, -14, 3, 32],
  [2.08, -10, 1, 29],
  [2.83, -27, 9, 14],
  [3.44, -16, 24, 31],
  [4.66, 17, 27, 3],
  [5.01, 16, 25, 0],
  [5.64, -9, 9, 36],
  [6.74, -19, -13, 56],
  [7.22, -23, -19, 67],
  [8.24, 12, -6, 44],
  [8.92, 24, 13, -9],
  [9.81, -20, 1, 59],
  [10.29, -5, 26, -7],
  [10.75, -6, 23, 0],
  [11.39, -25, 32, 22],
  [12.46, 0, 15, 31],
  [13.56, -13, 0, 43],
  [14.33, -20, -22, 67],
  [15.26, 14, -10, 46],
  [15.83, 13, -11, 36],
  [16.6, 1, 3, 12],
  [17.5, -8, 9, 11],
  [18.1, -7, 9, 13],
]);
const ear = curve([
  [0, 5, -2, 0],
  [0.34, 7, -1, 1],
  [0.63, 18, 4, 3],
  [0.84, 14, 2, 2],
  [1.43, 10, 6, 2],
  [1.66, 3, -1, 0],
  [2.4, 5, 0, 2],
  [2.76, -4, -4, 0],
  [3.31, 1, 1, 0],
  [4.29, 8, 6, 5],
  [4.46, 16, 7, 1],
  [4.82, 12, 4, 2],
  [5.51, 1, -3, -1],
  [6.43, 3, -2, 1],
  [7.02, 4, -1, 0],
  [7.23, 13, 6, 5],
  [7.8, 9, 3, 2],
  [8.32, 3, 1, 1],
  [9.51, 5, -3, 1],
  [9.92, 16, 6, 4],
  [10.32, -2, -4, 0],
  [10.66, 3, 2, 1],
  [11.13, 1, 0, -2],
  [12.61, 8, 3, 4],
  [13.02, 6, 4, 1],
  [14.31, 8, -2, 4],
  [14.53, 15, 3, 3],
  [15, 12, 2, 4],
  [16.43, 6, 5, 0],
  [16.86, 8, 5, 2],
  [17.38, 2, -1, 1],
  [18.1, 2, 0, 0],
]);
const track = curve([
  [0, 62, 45, 665],
  [1, 61, 46, 653],
  [3.91, -4, 28, 120],
  [5.29, -8, 25, 77],
  [7.28, 60, 35, 390],
  [8.72, 76, 37, 463],
  [9.56, 51, 31, 315],
  [10.96, -10, 19, 35],
  [12.99, -6, 9, 30],
  [15.61, 21, 8, 232],
  [18.65, 11, 12, 162],
]);
function blink(t) {
  let k = 0;
  for (const [s, d, hold, v] of [
    [0.28, 0.074, 0.02, 0.91],
    [1.43, 0.078, 0.043, 1],
    [3.94, 0.105, 0.012, 0.65],
    [5.57, 0.095, 0.047, 1],
    [7.41, 0.106, 0.035, 0.89],
    [9.14, 0.067, 0.04, 0.78],
    [10.09, 0.075, 0.042, 1],
    [12.93, 0.126, 0.08, 0.94],
    [14.48, 0.19, 0.266, 1],
    [16.27, 0.074, 0.024, 0.88],
  ]) {
    k += sm(s, s + d, t) * sm(s + d * 2.65 + hold, s + d + hold, t) * v;
  }
  return k;
}
const eye = `
 vec2 p=uvBase-vec2(698.,619.);
 if(abs(p.x)<50. && abs(p.y)<42.){
  float u=clamp(p.x/35.,-1.,1.);
  float f=sqrt(max(0.,1.-u*u));
  float top=2.-30.5*f-2.4*u;
  float low=5.2+19.*f+8.5*u;
  float line=5.+7.*f+6.8*u;
  float a=mix(top,line,lid), b=mix(low,line,lid);
  float mask=(1.-smoothstep(32.5,40.,abs(p.x)))*
    smoothstep(top-12.,top+1.,p.y)*(1.-smoothstep(low-1.,low+12.,p.y));
  if(lid>.0001){
   float yy=p.y<line ? top-12.-abs(a-p.y)*.69 : low+14.+abs(b-p.y)*.65;
   vec3 skin=texture2D(artwork,st+vec2(0.,(yy-p.y)/710.)).rgb*dye;
   float edge=min(abs(p.y-a),abs(p.y-b));
   skin*=.73+.28*smoothstep(0.,16.,edge);
   skin=mix(vec3(.125,.054,.023),skin,smoothstep(.25,1.95,edge));
   float cover=max(1.-smoothstep(a-.65,a+1.1,p.y),smoothstep(b-1.1,b+.65,p.y));
   col=mix(col,skin,mask*cover*smoothstep(0.,.15,lid));
  }
  float visible=smoothstep(a,a+3.,p.y)*(1.-smoothstep(b-3.,b,p.y));
  vec2 e=p-vec2(2.,-2.);
  col*=1.-.87*(1.-smoothstep(3.,11.,length(e)))*visible;
  float r=length(e-offset);
  float ray=pow(.5+.5*cos(12.*atan(e.y-offset.y,e.x-offset.x)+r*.14),6.);
  float iris=(max(0.,1.-r/12.)*ray+.56*exp(-r*r*.17));
  col+=visible*(vec3(.91,.68,.39)*iris*(.29+brightness)+vec3(.7,.82,1.)*exp(-.36*dot(p+vec2(5.,10.),p+vec2(5.,10.))));
 }
`;
function skull(x, y) {
  return (
    86 +
    208 * dome(x - 686, y - 643, 304, 251) +
    119 * hill(x - 482, y - 651, 122, 98) +
    61 * hill(x - 557, y - 723, 141, 113) +
    50 * hill(x - 698, y - 615, 75, 80) +
    55 * hill(x - 793, y - 496, 132, 80) +
    86 * hill(x - 870, y - 653, 74, 183)
  );
}
const border = (x, y, a, i) => sm(6, 43, a[i] - a[i + 2]);
const chest = (x, y) =>
  22 +
  155 * dome(x - 659, y - 1049, 365, 386) +
  79 * hill(x - 520, y - 1087, 111, 66) +
  75 * hill(x - 745, y - 1090, 105, 62);
function pawEdge(x) {
  return 1020 + 0.0061 * (x - 535) ** 2;
}
export async function cinema(width, plate, back, scope = null) {
  const st = stage(width, false, scope?.view);
  const { globals: g, scene, shell } = st;
  const head = joint(scene),
    base = world(691, 691, 120);
  const hp =
    'M332 776Q314 573 485 526L536 427L567 361L633 324L734 370L756 404L824 445L933 492L983 588L939 743Q899 800 947 925Q919 964 888 939L857 881Q659 912 523 859Q452 844 375 804Z';
  const front = matte(plate, [340, 288, 1000, 998], hp, {
    blur: 2,
    edge: (x, y, a, i) => {
      let fade = sm(923 - 0.00117 * (x - 698) ** 2, 842 - 0.00113 * (x - 698) ** 2, y);
      if (x > 862) fade = max(fade, sm(855, 881, x));
      return (y > 513 && y < 780 && x > 563 && x < 812 ? 1 : border(x, y, a, i)) * fade;
    },
  });
  const tall = matte(
    plate,
    [690, 110, 1020, 559],
    'M706 421 L773 214 L905 118 L1007 174L1003 417 L919 512L832 467Z',
    { blur: 4, edge: border },
  );
  const fold = matte(
    plate,
    [774, 405, 1086, 1008],
    'M784 493 L891 458Q1064 551 1067 853L1063 954L990 958L898 886L856 715Z',
    { blur: 5, edge: (x, y, b, j) => border(x, y, b, j) * sm(977, 934, y) },
  );
  // Continue the bib under the mobile mandible. The unprojected texture
  // apron is invisible in the resting pose but catches light on a head lift.
  const torso = matte(
    plate,
    [200, 630, 1086, 1215],
    'M233 1142L359 757Q569 645 877 718L1048 1151L796 1241L420 1205Z',
    {
      blur: 10,
      edge(x, y, a, i) {
        const l = 422 - 0.417 * (y - 762);
        const r = 904 + 0.32 * (y - 770);
        const p = sm(l - 30, l + 12, x) * sm(r + 16, r - 24, x);
        const src = mix(
          sm(35, 101, a[i + 1]) * sm(38, 74, a[i] - a[i + 2]),
          1,
          sm(l, l + 63, x) * sm(r, r - 44, x),
        );
        return mix(mix(p, src * sm(r + 36, r - 2, x), sm(838, 929, y)), 1, sm(977, 1038, y));
      },
      patch(c) {
        const clip = c.getImageData(-200, -630, W, H);
        const dat = clip.data,
          source = dat.slice();
        for (let y = 696; y < 1020; y++)
          for (let x = 326; x < 1050; x++) {
            let k = max(sm(919, 844, y) * sm(347, 409, x), sm(810, 866, x) * sm(1019, 949, y));
            if (!k) continue;
            let u = Math.round(376 + (x - 359) * 0.733 + 3 * cos(x * 0.022 + y * 0.042));
            let v = Math.round(878 + 0.387 * (y - 690) + 1.6 * cos(x * 0.038 - y * 0.02));
            const i = (y * W + x) * 4,
              j = (v * W + u) * 4;
            for (let z = 0; z < 3; z++) dat[i + z] = mix(dat[i + z], source[j + z], k);
          }
        c.putImageData(clip, -200, -630);
      },
    },
  );
  const body = shell(scene, torso, chest, 1, { step: 5 });
  const earZ = (x, y) => 22 + 54 * dome(x - 876 + 0.31 * (y - 302), y - 302, 90, 209);
  const left = joint(head),
    top = world(847, 465, 55);
  const pin = shell(left, tall, earZ, 2, { step: 4 });
  const right = joint(head),
    hinge = world(885, 552, 75);
  shell(right, fold, (x, y) => 50 + 52 * dome(x - 974 - 0.18 * (y - 704), y - 704, 95, 254), 2.5, {
    step: 5,
  });
  const face = shell(head, front, skull, 4, {
    step: 4,
    finish: eye,
    decl: 'uniform float lid,brightness;uniform vec2 offset;',
    extra: { lid: { value: 0 }, brightness: { value: 0 }, offset: { value: [0, 0] } },
  });
  const velvet = matte(
    plate,
    [0, 907, W, H],
    'M-25 1064 Q129 1017 315 1006L348 1067L398 1071Q543 1051 701 1078L951 1016L971 981L1087 962V1450H-25Z',
    { blur: 3, edge: scope ? (x) => sm(19, 294, x) : null },
  );
  const cloth = shell(scene, velvet, (x, y) => 105 + 1.45 * (y - 1141), 0.1, { step: 18 });
  if (scope) {
    // Continue the rolled hem behind the right paw past the wide film gate.
    cloth.each((i, x, y, X, Y, Z) => {
      const fold = sm(930, 1086, x);
      cloth.pos.setXYZ(i, X + fold * 159, Y + 28 * fold, Z - 56 * fold);
    });
    cloth.pos.needsUpdate = true;
  }
  const foci = [];
  face.each((i, x, y, X, Y, Z) => {
    const a = hill(x - 478, y - 649, 43, 22),
      b = hill(x - 481, y - 683, 64, 29),
      f = sm(824, 881, x) * sm(717, 918, y);
    if (a + b + f > 0.001) foci.push([i, X, Y, Z, a, b, f]);
  });
  const chestRig = [];
  body.each((i, x, y, X, Y, Z) =>
    chestRig.push([i, X, Y, Z, sm(1066, 788, y), sm(1058, 934, y) * (x - 658) * 0.016]),
  );
  const sky = scope?.shells ?? pyro(),
    snow = flurries(2731, 151),
    edges = filmEdges(0.42, '#10091d');
  const rand = rng(1720);
  const town = range(61, (i) => [rand() * 1086, 810 + rand() * 183, rand(), rand()]);
  const hairs = range(20, (i) => {
    const f = i / 19;
    return [412 + rand() * 60, 625 + rand() * 57, f * 1.43 - 0.72, 78 + rand() * 115, rand() * 2];
  });
  return (c, t) => {
    const [a, b, k] = turn(t),
      [a0, b0, k0] = turn(t - 0.135);
    const [px, py, pz] = lean(t),
      [dx, dy, dz] = lean(t - 0.17);
    const breath = sin(t * 3.28 + 0.57 * sin(2.2 * t)) + 0.12 * sin(6.5 * t);
    const sniff = (at) =>
      (0.5 + 0.5 * sin(23.4 * at + 0.95 * sin(at * 2.55))) *
      (0.38 +
        0.71 * bell(at, 0.85, 0.42) +
        0.5 * bell(at, 4.51, 0.65) +
        0.8 * bell(at, 7.63, 0.48) +
        0.65 * bell(at, 12.2, 0.43) +
        0.57 * bell(at, 16.55, 0.57));
    const pulse = sniff(t),
      lip = sniff(t - 0.064);
    const [x, y, z] = track(t);
    st.camera(x, y + 8, z, 29 * sin(0.56 * t), 14 * cos(0.71 * t), 0.58 * sin(0.7 * t));
    const flash = sky.glow(t);
    const day = 0.845 + 0.01 * breath + 0.02 * sm(8, 14, t);
    g.dye.value.set(day, day + 0.03, day + 0.116);
    g.flash.value.fromArray(flash.hue).multiplyScalar(0.196);
    g.light.value.fromArray(flash.focus);
    const headPose = pivot(base, axis(a, b + 0.42 * breath, k), V(px, py + 4 * breath, pz));
    head.pose(headPose);
    const [er, tip, nod] = ear(t),
      old = ear(t - 0.11);
    left.pose(pivot(top, axis(nod, tip, er + 0.43 * (k0 - k) + 0.35 * breath)));
    right.pose(
      pivot(
        hinge,
        axis(0.52 * (a0 - a), 0.41 * (b0 - b), 0.67 * (k0 - k) - 0.41 * k + 0.66 * sin(3 * t)),
      ),
    );
    pin.each((i, x, y, X, Y, Z) => {
      const f = sm(370, 151, y);
      pin.pos.setXYZ(
        i,
        X + f * (old[0] - er) * 3.22,
        Y + f * (old[0] - er) * 0.81,
        Z + f * (old[1] - tip) * 4.4,
      );
    });
    pin.pos.needsUpdate = true;
    for (const [i, X, Y, Z, v, s] of chestRig)
      body.pos.setXYZ(
        i,
        X + v * dx * 0.62 + s * breath,
        Y + v * (dy * 0.55 + 4 * breath),
        Z + v * (breath * 19 + dz * 0.44),
      );
    body.pos.needsUpdate = true;
    for (const [i, X, Y, Z, u, v, f] of foci) {
      face.pos.setXYZ(
        i,
        X - pulse * 3 * u + f * 0.57 * (a - a0),
        Y + u * pulse * 7.6 - v * lip * 3.9 + f * 0.85 * (k0 - k),
        Z + pulse * u * 5 + f * 1.8 * (a0 - a),
      );
    }
    face.pos.needsUpdate = true;
    face.u.lid.value = blink(t);
    face.u.brightness.value = flash.strength * 1.4;
    face.u.offset.value = [-0.13 * a - 0.79, 0.27 * b - 1.1];
    const offset = 15 * (z / 650),
      sx = 1.036 + z / 15500;
    if (!scope) {
      c.drawImage(back, 320 * (1 - sx) - 0.145 * x - 3, 724 * (1 - sx) + offset, W * sx, H * sx);
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (const [x, y, v, f] of town)
        halo(c, x, y, 7 + v * 31, '#ff8e38', 0.2 + 0.17 * sin(4.9 * t + f * 44));
      c.restore();
      sky.draw(c, t);
      snow(c, t, { wind: -29, speed: 0.63, opacity: 0.54 });
    }
    c.drawImage(st.paint(t), ...(scope?.view ?? [0, 0, W, H]));
    function anchor(x, y) {
      return st.project(world(x, y, skull(x, y)).applyMatrix4(headPose));
    }
    const n = anchor(478, 648),
      e = anchor(699, 616);
    c.save();
    c.lineCap = 'round';
    for (const [hx, hy, ang, len, f] of hairs) {
      const [x, y] = anchor(hx, hy);
      const a = ang + (k - 4) * rad + 0.064 * sniff(t - 0.1) + 0.03 * sin(4 * t + f);
      const l = len * (1 + z / D);
      c.strokeStyle = '#fff0be';
      c.globalAlpha = 0.26 + f * 0.15;
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x - 0.54 * l, y + 0.4 * l * sin(a) - 0.25 * l, x - l * cos(a), y + l * sin(a));
      c.stroke();
    }
    c.restore();
    c.save();
    c.globalCompositeOperation = 'lighter';
    halo(c, 0, 577, 495, '#ff992c', 0.06 + 0.1 * flash.strength);
    halo(c, 346, 693, 170, '#ff8628', 0.26 + 0.1 * flash.strength);
    for (let j = 0; j < 8; j++) {
      halo(
        c,
        ((j * 713) % 1192) - 47,
        1401 + 58 * cos(j * 25 + t) - 8 * t,
        14 + 6 * j,
        '#ff972b',
        0.11 + 0.06 * cos(t + j),
        1,
      );
    }
    c.restore();
    if (!scope) {
      c.drawImage(edges, 0, 0, W, H);
      snow(c, t, { wind: -23, speed: 0.74, opacity: 0.47, front: true });
      countdown(c, t, 211, 280, 105, 'rabbit');
      wish(c, t, 304, 182, 399, '岁岁有你', 0, 1.18);
    }
    return {
      eye: e,
      nose: n,
      ear: st.project(world(913, 164, 25).applyMatrix4(left.matrix).applyMatrix4(headPose)),
      lid: blink(t),
    };
  };
}
