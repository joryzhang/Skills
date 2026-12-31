import { photo, W, H, endTime, scenes, lim } from './common.mjs';
export async function main(name, create, art, world) {
  try {
    const canvas = document.querySelector('canvas');
    const w =
      window.renderWidth ||
      Math.max(
        300,
        Math.min(1080, Math.round((canvas.clientWidth * Math.min(2, window.devicePixelRatio)) / 3) * 3),
      );
    canvas.width = w;
    canvas.height = (4 * w) / 3;
    const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
    const [a, b] = await Promise.all([photo(art), photo(world)]);
    if ([a, b].some((p) => p.naturalWidth !== W || p.naturalHeight !== H))
      throw Error('Plate size mismatch');
    const movie = await create(w, a, b);
    const draw = (t) => {
      ctx.save();
      ctx.setTransform(w / W, 0, 0, w / W, 0, 0);
      const state = movie(ctx, lim(t, 0, endTime));
      ctx.restore();
      return state;
    };
    document.title = scenes[name][0] + ' · 2027';
    window.stage = { draw };
    if (window.renderWidth) return;
    const bar = document.querySelector('input'),
      toggle = document.querySelector('#toggle');
    let t = 0,
      ref = 0,
      frame = 0,
      resume = false;
    function set(t0) {
      t = t0;
      draw(t);
      bar.value = t;
    }
    function label() {
      const word = frame ? '暂停' : t >= endTime ? '重播' : '播放';
      toggle.textContent = word;
      canvas.setAttribute('aria-label', word);
    }
    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      label();
    }
    function tick() {
      set(lim((performance.now() - ref) / 1000, 0, endTime));
      if (t >= endTime) stop();
      else frame = requestAnimationFrame(tick);
    }
    function run() {
      if (frame) return stop();
      if (t === endTime) set(0);
      ref = performance.now() - 1000 * t;
      frame = requestAnimationFrame(tick);
      label();
    }
    canvas.onclick = toggle.onclick = run;
    document.getElementById('replay').onclick = () => {
      stop();
      set(0);
      run();
    };
    bar.onpointerdown = () => {
      resume = !!frame;
      stop();
    };
    bar.oninput = () => {
      stop();
      set(bar.valueAsNumber);
    };
    const release = () => {
      if (resume && !frame && t < endTime) run();
      resume = false;
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'BUTTON' || e.repeat) return;
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        run();
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
    });
    set(0);
    label();
  } catch (e) {
    document.querySelector('main').textContent = '实时画面需要支持 WebGL 2 的浏览器，请改用随附的 MP4。';
    window.renderError = String(e);
    console.error(e);
  }
}
