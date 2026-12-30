import { W, H, ease } from './acting.mjs';
import { rabbit } from './anatomy.mjs';
import { encounter } from './encounter.mjs';
import { foil } from './foil.mjs';
export async function stage(canvas, w = 720) {
  const actor = await rabbit(w),
    c = canvas.getContext('2d', { alpha: false });
  const insect = encounter(actor.original),
    overlay = foil();
  const foilLayer = document.createElement('canvas');
  foilLayer.width = 960;
  foilLayer.height = 1280;
  const title = foilLayer.getContext('2d');
  function size(width) {
    canvas.width = width;
    canvas.height = (width * 4) / 3;
    actor.size(width);
  }
  size(w);
  function draw(t, clean = false, loop = false) {
    c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    const state = actor.update(t, loop),
      m = insect.placement(t, state);
    if (t > 0) {
      const energy = m.emerge * (0.592 - 0.19 * m.touch);
      c.drawImage(actor.render(m.pos, energy, [m.x, m.y]), 0, 0, W, H);
      insect.draw(c, t, state, m);
    }
    if (t < 0.135 || (loop && t > 15.878)) {
      c.globalAlpha = t < 0.135 ? ease(0.135, 0, t) : ease(15.878, 16, t);
      c.drawImage(actor.original, 0, 0, W, H);
      c.globalAlpha = 1;
    }
    if (!clean && (t < 1.32 || t >= 12.22)) {
      overlay(title, t);
      c.drawImage(foilLayer, 0, 0, W, H);
    }
    return { nose: state.project(state.nose), insect: [m.x, m.y] };
  }
  return { size, draw, loop: (t) => draw(t, true, true) };
}
