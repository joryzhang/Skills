import { cinema as breach } from '../src/whale.mjs';
import { countdown, wish } from '../src/time.mjs';
import { W, edges } from './frame.mjs';
// Keep the original water plane at 938 and the dive at 1069 in set coordinates.
// The larger projection gate must also cover the wake, splash, sky and mountains.
export async function cinema(scale, actor, back) {
  const view = [-485, 161, 2056, 1028],
    z = W / view[2];
  const performance = await breach(Math.round(W * scale), actor, back, view);
  return (c, t) => {
    c.save();
    c.scale(z, z);
    c.translate(-view[0], -view[1]);
    const pose = performance(c, t);
    c.restore();
    edges(c, '#02091f', 0.35);
    if (!c.clean) {
      countdown(c, t, 1888, 235, 133, 'whale');
      wish(c, t, 1915, 161, 494, '山海皆可越', 1, 2.42);
    }
    return pose;
  };
}
