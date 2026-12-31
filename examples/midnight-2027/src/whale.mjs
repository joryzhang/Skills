import * as T from 'three';
import {
  W,
  H,
  bell,
  rad,
  rng,
  lim,
  sm,
  curve,
  grad,
  halo,
  line,
  sparkle,
  disc,
  paper,
  range,
  filmEdges,
  lightDust,
} from './common.mjs';
import { joint, stage, matte, dome, pivot, V, world, axis } from './volume.mjs';
import { countdown, wish } from './time.mjs';
import { ocean, heavens, starField } from './ocean.mjs';
import { foam, trail, starMap } from './surf.mjs';
const { sin, cos, exp, sqrt, abs, PI, min, max } = Math;
const outline = `M9 863
 Q14 817 48 805 Q82 782 121 792 Q144 792 150 726
 Q164 643 245 569 Q289 529 361 496 Q393 469 344 475
 Q368 444 443 450 Q470 451 525 425
 Q638 377 741 334 L761 322 L781 318 L808 308 L819 301 L844 301 L875 292 L904 288
 L929 275 L943 277 L960 269 L984 268 L995 263 L1017 267 L1031 277
 Q1040 304 1017 329 L980 368 L963 382 L913 438
 Q838 513 771 550 Q691 612 623 629
 Q523 640 432 665 Q327 691 245 727
 Q184 763 171 802 Q169 815 202 840
 Q247 879 234 930 Q225 904 182 896 Q144 889 134 870 L122 884 L119 861
 Q89 858 61 846 Q30 836 9 863Z`;
const finNear =
  'M408 752Q477 755 551 692L568 686L622 640L633 624L657 603L667 578L690 561L695 532L722 505Q756 461 716 453 Q672 450 614 530L593 537L565 565L558 576L544 588L537 605L519 626L505 644L492 652L483 676L464 698L445 715Z';
const finFar =
  'M647 751Q689 736 717 703L741 679L758 651L760 634L774 614L778 597L774 580L784 537L746 524L707 593L698 626L690 636L688 665L675 704Z';
const org = world(552, 532, 92);
const root = world(618, 524, 65);
const along = V(0.878, 0.4787, 0).normalize();
const up = V(-along.y, along.x, 0);
const socket = world(709, 479, 191);
const farSocket = world(751, 552, 29);
// Two passes under the waterline. Use separate bone curves for the kick
// and the pectoral rudders. The longer second arc has a slow-motion apex.
const trajectory = curve([
  [0, -685, 1468, -628],
  [1.85, -417, 1251, -633],
  [2.32, -217, 1134, -610],
  [3.24, 187, 1076, -542],
  [3.9, 528, 1130, -558],
  [4.59, 875, 1216, -691],
  [5.23, 1151, 1444, -850],
  [5.83, 1122, 1853, -1600],
  [6.24, 360, 1953, -997],
  [6.7, 209, 1808, -299],
  [7.08, 267, 1614, -86],
  [7.64, 318, 1257, 28],
  [8.08, 365, 999, 82],
  [8.56, 407, 777, 102],
  [9.22, 465, 605, 142],
  [9.84, 529, 536, 145],
  [10.16, 559, 527, 133],
  [10.53, 575, 552, 113],
  [11.05, 597, 645, 63],
  [11.62, 628, 832, 32],
  [12.03, 656, 1037, -45],
  [12.43, 711, 1315, -134],
  [12.92, 761, 1728, -359],
  [13.5, 825, 2030, -543],
  [18, 910, 2108, -648],
]);
const turn = curve([
  [0, 0, 0, -21],
  [2.09, 9, 1, -20],
  [3.18, 2, 6, -28],
  [4.37, -9, 10, -53],
  [5.74, -3, 0, -74],
  [6.72, 8, 0, 39],
  [7.65, 4, 7, 34],
  [8.54, -1, 4, 26],
  [9.26, -7, 1, 14],
  [9.94, -3, 1, 2],
  [10.36, 3, 0, -4],
  [11.04, 9, -3, -20],
  [11.59, 13, -9, -41],
  [12.08, 21, -14, -64],
  [12.45, 18, -12, -77],
  [13.18, 14, -7, -86],
  [18, 0, 0, -91],
]);
const flex = curve([
  [0, 0, 0, 0],
  [2, 13, 5, 5],
  [2.65, -6, 9, 13],
  [3.39, 18, -13, 2],
  [3.98, 7, -19, -12],
  [4.42, -32, -6, -12],
  [4.94, -24, -12, -27],
  [6.49, -23, 9, 8],
  [7.03, 23, 3, 3],
  [7.73, -25, -12, 10],
  [8.41, 8, 14, 3],
  [8.98, 22, 18, -5],
  [9.58, 9, 7, -4],
  [10, -2, 1, 1],
  [10.5, -9, -13, 5],
  [11.08, -16, -20, 1],
  [11.6, -9, -29, -8],
  [12.18, 8, -26, -13],
  [12.52, 28, -16, -21],
  [13.1, 19, -8, -19],
  [14, 0, 0, 0],
]);
const stretch = curve([
  [0, 0.71],
  [3.71, 0.85],
  [5.94, 0.73],
  [7.36, 0.808],
  [8.9, 0.889],
  [10, 0.936],
  [10.49, 0.9],
  [11.62, 0.806],
  [12.62, 0.847],
  [14, 0.74],
]);
const surface = `
uniform float px;
uniform vec2 sensorOrigin;
float waveY(float x,float t){
 return 1069.+5.8*sin(.031*x-t*2.08)+3.*cos(.073*x+t*2.7)+1.51*sin(.13*x+.52*t);
}
`;
const wet = `
  vec2 p=gl_FragCoord.xy*px+sensorOrigin;
  float h=waveY(p.x,now)-(1448.-p.y);
  if(h<0.)discard;
  float gleam=.5+.5*sin(uvBase.y*.09+uvBase.x*.021-now*4.7+sin(.034*uvBase.x-now*1.3));
  col+=vec3(.13,.792,.94)*.12*pow(gleam,4.)*exp(-.0026*h);
  col+=vec3(.065,.59,.78)*(.36+.21*gleam)*exp(-.021*h);
  col+=vec3(.561,.919,.94)*.58*exp(-.21*h);
  float stars=exp(-.00037*pow(abs(uvBase.x+uvBase.y*.15-(now-9.06)*582.),2.));
  col+=.92*stars*vec3(1.,.782,.400)*pow(max(pixel.r-.34,0.),1.74);
`;
function bodyDepth(x, y) {
  const q = (x - 600) * 0.878 - (y - 510) * 0.479;
  const d = (x - 600) * 0.479 + (y - 510) * 0.878 + 32;
  const r = 37 + 135 * exp(-(((q - 50) / 347) ** 2));
  return 40 + r * dome(d, q, r * 1.12, 700) + 18 * sin(q * 0.007);
}
function rig(st, width, photo, view) {
  const [left, top, vw, vh] = view || [0, 0, W, H];
  const group = joint(st.scene),
    near = joint(group),
    far = joint(group);
  const prop = {
    step: 5,
    decl: surface,
    finish: wet,
    extra: { px: { value: vw / width }, sensorOrigin: { value: [left, H - top - vh] } },
    flip: true,
  };
  const inner = matte(photo, [622, 475, 799, 786], finFar, { blur: 1.3 });
  const flipper = matte(photo, [390, 416, 775, 779], finNear, { blur: 1.17 });
  const hull = matte(photo, [0, 237, 1059, 968], outline, {
    blur: 1.2,
    patch(c) {
      // A curved extension of the throat pleats under the moving flipper.
      c.save();
      const under = new Path2D('M453 722L504 632L574 549L635 517L679 477L727 501L686 648L549 704Z');
      c.clip(under);
      c.fillStyle = grad(c, 609, 523, 655, 614, [
        '#092346',
        '#193b51',
        '#2e4e65',
        '#415863',
        '#56747d',
      ]);
      c.fillRect(438, 420, 340, 316);
      for (let i = 0; i < 11; i++) {
        c.lineWidth = 3;
        c.strokeStyle = 'rgba(4,28,50,.44)';
        c.beginPath();
        c.moveTo(459, 626 + i * 9);
        c.quadraticCurveTo(615, 584 + 9 * i, 804, 418 + 13 * i);
        c.stroke();
        c.lineWidth = 1.3;
        c.strokeStyle = 'rgba(211,217,202,.31)';
        c.stroke();
      }
      c.restore();
    },
  });
  st.shell(far, inner, (x, y) => 23 - 0.184 * (y - 543), 1, prop);
  const body = st.shell(group, hull, bodyDepth, 2, prop);
  st.shell(
    near,
    flipper,
    (x, y) => 193 + 0.38 * (y - 485) + 34 * dome(x - 596, y - 593, 147, 163),
    3,
    prop,
  );
  const step = 9,
    F = Array.from({ length: 98 }, () => ({ x: 0, y: 0, z: 0, a: 0, b: 0, s: 0, c: 0 }));
  const skin = [];
  const weights = (p) => {
    const v = p.clone().sub(root);
    const d = -v.dot(along) / step;
    if (d <= 0) return null;
    return [min(96, Math.floor(d)), d % 1, v.dot(up), v.z];
  };
  body.each((i, x, y, X, Y, Z) => {
    const w = weights(V(X, Y, Z));
    if (w) skin.push([i, ...w]);
  });
  // Integrate each successive unit tangent. Bending the flukes keeps the
  // length of the tail stock constant even at maximum stroke.
  function rebind(t, kick) {
    let x = root.x,
      y = root.y,
      z = root.z;
    for (let i = 0; i < F.length; i++) {
      const u = i * step;
      const rotation =
        rad *
        (kick + 6.7 * sin(t * 3.28 - 0.0061 * u) + 7.4 * sin(t * 5.1 - 0.0138 * u) * sm(363, 551, u)) *
        sm(27, 512, u);
      const drift = rad * sin(2.2 * t - 0.006 * u) * sm(0, 521, u) * 8.7;
      const s = sin(rotation),
        c = cos(rotation),
        a = along.x * c - along.y * s,
        b = along.y * c + along.x * s;
      const tip = F[i];
      tip.x = x;
      tip.y = y;
      tip.z = z;
      tip.a = a;
      tip.b = b;
      tip.s = sin(drift);
      tip.c = cos(drift);
      x -= step * a * tip.c;
      y -= step * b * tip.c;
      z += step * tip.s;
    }
  }
  function bind(q, f, v, w, out) {
    const a = F[q],
      b = F[q + 1];
    out.x = a.x + (b.x - a.x) * f - a.b * v + w * a.s * a.a;
    out.y = a.y + (b.y - a.y) * f + a.a * v + w * a.s * a.b;
    out.z = a.z + (b.z - a.z) * f + w * a.c;
    return out;
  }
  function now(t, skinMesh = true) {
    const [x, y, z] = trajectory(t),
      [yaw, pitch, rot] = turn(t),
      [kick, angle, open] = flex(t);
    group.visible = y < 1763 && x > -584;
    if (!group.visible) return false;
    group.pose(pivot(org, axis(yaw, pitch, rot), V(x - 552, 532 - y, z), stretch(t)[0]));
    const roll = new T.Quaternion().setFromAxisAngle(along, angle * rad);
    near.pose(pivot(socket, roll.multiply(axis(-0.38 * angle, angle * 0.48, open))));
    far.pose(pivot(farSocket, axis(1.42 * angle, -angle, -0.79 * open - 3)));
    rebind(t, kick);
    if (skinMesh) {
      const m = V();
      for (const [i, q, f, v, w] of skin) {
        bind(q, f, v, w, m);
        body.pos.setXYZ(i, m.x, m.y, m.z);
      }
      body.pos.needsUpdate = true;
    }
    return true;
  }
  function project(x, y, part = 'body') {
    let p = world(x, y, bodyDepth(x, y));
    if (part === 'near') p = world(x, y, 193 + 0.38 * (y - 485)).applyMatrix4(near.matrix);
    else if (part === 'far') p = world(x, y, 23 - 0.184 * (y - 543)).applyMatrix4(far.matrix);
    else {
      const w = weights(p);
      if (w) p = bind(...w, p);
    }
    return st.project(p.applyMatrix4(group.matrix));
  }
  return { now, project };
}
export async function cinema(width, photo, back, view = null) {
  const st = stage(width, false, view);
  ocean(st, back, view);
  const whale = rig(st, width, photo, view),
    g = st.globals;
  const stars = starField(view),
    edge = filmEdges(0.26, '#010518');
  const spindrift = foam(),
    rain = trail(whale),
    map = starMap();
  g.lustre.value = 0.124;
  return (c, t) => {
    const air = whale.now(t),
      jump = bell(t, 10, 0.73);
    const nose = air ? whale.project(1021, 283) : null;
    const eye = air ? whale.project(794, 374) : null;
    const tail = air ? whale.project(157, 796) : null;
    g.flash.value.set(0.11, 0.174, 0.221).multiplyScalar(0.38 + 0.45 * jump);
    g.light.value.set(-179, 337, 395);
    g.dye.value.set(0.96 + 0.14 * jump, 1.02, 1.035);
    // Slow camera drift opens the view at the apex. Use the same optics for
    // physical droplets, the mesh and the mountain skyline.
    const zoom =
      1.014 +
      0.058 * bell(t, 3.9, 2.3) +
      0.034 * bell(t, 8, 0.86) +
      0.071 * bell(t, 12.46, 1.02) +
      0.014 * sm(14, 18, t);
    c.save();
    c.translate(
      543 + 5 * cos(0.85 * t),
      724 + 6 * sin(t * 0.75) + 3.2 * sin(26 * t) * bell(t, 12.18, 0.492),
    );
    c.scale(zoom, zoom);
    c.translate(-543, -724);
    const gate = view || [0, 0, W, H];
    c.drawImage(back, ...gate);
    c.drawImage(st.paint(t), ...gate);
    heavens(c, t, stars, view);
    spindrift(c, t);
    rain(c, t);
    if (air && eye[1] < 1057) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      const j = bell(t, 10.08, 0.37);
      halo(c, ...eye, 27, '#8ecfff', 0.32 * j);
      sparkle(c, eye[0] - 3, eye[1] - 1, 6 * j, '#ddffff', t);
      for (const [x, y, r] of [
        [463, 507, 9],
        [529, 470, 17],
        [487, 498, 12],
        [601, 427, 18],
        [645, 400, 23],
        [711, 388, 11],
        [620, 419, 15],
        [321, 548, 8],
        [252, 614, 12],
        [930, 277, 9],
      ]) {
        const p = whale.project(x, y);
        const glow = bell(t, 9.81 + (x - 456) * 0.00151, 0.29) + 0.062 * (1 + sin(0.482 * x + 6.9 * t));
        if (p[1] > 1040) continue;
        halo(c, ...p, r * 3.22, '#ffbb53', glow * 0.72);
        sparkle(c, ...p, r * glow, '#fffdca', t * 0.74);
      }
      c.restore();
    }
    map(c, t);
    c.restore();
    if (!view) {
      c.drawImage(edge, 0, 0, W, H);
      countdown(c, t, 214, 161, 104, 'whale');
      wish(c, t, 553, 162, 403, '山海皆可越', 1, 1.46);
    }
    return { nose, eye, tail };
  };
}
