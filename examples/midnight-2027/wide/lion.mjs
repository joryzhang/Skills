// A drum as wide as the gate. Two scrolls unroll independently and settle
// under their spindle weight. Their lettering follows the paper surface.
import { cinema as dance } from '../src/lion.mjs';
import { write, number, countdown } from '../src/time.mjs';
import { sm, bell, grad, halo, disc, sparkle, TAU, lightDust } from '../src/common.mjs';
import { W, H, drift, edges, plate } from './frame.mjs';
const { sin, cos, abs, exp } = Math;
const metal = ['#9a4612', '#ffcb59', '#ffefaa', '#ef9c29', '#fff2ad', '#ac4d05'];
function drum(c, t, hit, clean) {
  c.save();
  c.translate(1152, 973 - hit * 7);
  const gold = grad(c, -461, 0, 482, 13, metal);
  const lacquer = grad(c, -436, 7, 436, 13, ['#5a0306', '#a4130c', '#dc270d', '#b61307', '#550205']);
  c.fillStyle = lacquer;
  c.strokeStyle = gold;
  c.lineWidth = 7;
  c.beginPath();
  c.moveTo(-488, 286);
  c.lineTo(-429, 19);
  c.bezierCurveTo(-337, -7, 332, -7, 429, 19);
  c.lineTo(488, 286);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = grad(c, 0, -29, 0, 29, ['#d88032', '#ffe3a4', '#ffcb81']);
  c.beginPath();
  c.ellipse(0, 16, 429, 33, 0, 0, TAU);
  c.fill();
  c.stroke();
  c.strokeStyle = '#95120a';
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(0, 12, 390, 24, 0, 0, TAU);
  c.stroke();
  for (let i = -8; i <= 8; i++) {
    if (abs(i) < 4) continue;
    const x = 51 * i,
      y = 83 - 19 * (i / 8) ** 2;
    disc(c, x + 2, y + 4, 13, '#750700');
    disc(c, x, y, 12, grad(c, x - 9, y - 10, x + 4, y + 13, metal));
    disc(c, x - 3, y - 6, 4, '#fff6c4');
  }
  const a = sm(9.94, 10.45, t);
  if (!clean) {
    c.globalAlpha = 1 - a;
    write(c, '福', 0, 107, 85, '#760502');
    write(c, '福', 0, 103, 85, '#ffe793');
    c.globalAlpha = a;
    if (a > 0) number(c, '2027', 0, 101, 264 * a, 73 * a, gold, 700, 2);
  }
  c.restore();
}
function scroll(c, t, s, hit, clean) {
  const a = t - 10.16 - 0.11 * s;
  if (a < 0) return;
  const fall = sm(0, 0.67, a),
    ring = Math.max(0, a - 0.59);
  const y = 478 * fall + 46 * exp(-4.7 * ring) * sin(16 * ring);
  c.save();
  c.translate(1152 + s * 794, 348 + hit * 4);
  c.rotate(s * (0.038 * sin(2.2 * t) - 0.071 * exp(-1.7 * a) * sin(a * 8)));
  c.globalAlpha = sm(0, 0.22, a);
  const gold = grad(c, -139, -12, 142, y * 0.46, metal);
  c.save();
  c.shadowBlur = 33;
  c.shadowOffsetY = 19;
  c.shadowColor = '#370007cb';
  c.fillStyle = grad(c, -111, 0, 111, 0, ['#740405', '#cd160a', '#a10207', '#760000']);
  c.strokeStyle = gold;
  c.lineWidth = 5;
  c.fillRect(-112, 0, 224, y);
  c.strokeRect(-112, 0, 224, y);
  c.restore();
  c.save();
  c.beginPath();
  c.rect(-111, 0, 222, y);
  c.clip();
  c.strokeStyle = '#ffd678b9';
  c.lineWidth = 1.8;
  c.strokeRect(-100, 14, 200, 448);
  for (const j of [39, 432]) {
    sparkle(c, 0, j, 16, gold);
    disc(c, 36, j, 3, gold);
    disc(c, -36, j, 3, gold);
  }
  if (!clean) {
    const words = s < 0 ? '好事' : '连连';
    for (let i = 0; i < 2; i++) {
      const h = 148 + i * 177;
      const ink = grad(c, -69, h - 52, 73, h + 57, ['#ffcb60', '#fff9cf', '#ffe899', '#ffb73b']);
      write(c, words[i], 2, h + 5, 148, '#560200');
      write(c, words[i], 0, h, 148, ink);
    }
  }
  c.restore();
  for (const h of [0, y]) {
    const g = grad(c, 0, h - 17, 0, h + 17, metal);
    c.fillStyle = g;
    c.beginPath();
    c.roundRect(-146, h - 14, 292, 28, 11);
    c.fill();
    for (const j of [-128, 128]) {
      c.fillStyle = '#821305';
      c.fillRect(j - 3, h - 13, 6, 26);
      disc(c, j * 1.17, h, 13, g);
    }
  }
  c.restore();
}
export async function cinema(scale, actor, back) {
  const view = [-198, -132, 1490, 1620];
  const play = await dance(Math.round(1404 * scale), actor, null, view),
    gold = drift(94195, 584);
  return (c, t) => {
    const z = 0.875 + 0.019 * cos(1.62 * t);
    plate(c, back, 1.022 + 0.012 * cos(t * 0.94));
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const s of [1, -1]) {
      halo(c, 1152 + s * 942, 237, 168, '#ff8907', 0.46 + 0.12 * sin(3 * t + s));
      halo(c, 1152 + s * 784, 182, 139, '#ffb413', 0.34 + 0.13 * cos(2.7 * t + s));
    }
    c.restore();
    gold(c, t, false, 0.29, 0.74, true);
    c.save();
    c.translate(1152 - 543 * z, 6 + 10 * cos(t * 1.46) + 32 * bell(t, 10.31, 0.43));
    c.scale(z, z);
    const pose = play(c, t);
    c.restore();
    for (const side of [-1, 1]) {
      scroll(c, t, side, pose.hit, c.clean);
      if (!c.clean) {
        countdown(c, t, 1152 + side * 808, 551, 117, 'lion');
      }
      lightDust(c, t, 1152 + side * 754, 973, 669, 602 + side, 0.36 + 0.49 * pose.hit, '#fca331', 66);
    }
    drum(c, t, pose.hit, c.clean);
    gold(c, t, true, 0.33, 0.84, true);
    edges(c, '#390000', 0.32);
    return pose;
  };
}
