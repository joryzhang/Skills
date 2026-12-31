import { firstMorning } from './spring.mjs';

const make = (w, h) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
};
const pick = (s) => document.querySelector(s);
const screen = pick('canvas'),
  progress = pick('input'),
  button = pick('#toggle'),
  words = pick('#word');
const width = Math.max(270, Math.min(1080, Math.round((screen.clientWidth * devicePixelRatio) / 9) * 9));
screen.width = width;
screen.height = (width * 16) / 9;
const c = screen.getContext('2d', { alpha: false });
let caption = true,
  frame = 0,
  t = 0,
  base = 0,
  resume = false;
const paint = firstMorning(make);
c.scale(width / 1080, width / 1080);
function show(time) {
  t = Math.min(18, Math.max(0, time));
  paint(c, t, { caption });
  progress.value = t;
}
function status() {
  const action = frame ? '暂停' : t >= 18 ? '重播' : '播放';
  button.textContent = action;
  screen.setAttribute('aria-label', action);
}
function stop() {
  cancelAnimationFrame(frame);
  frame = 0;
  status();
}
function step(now) {
  show((now - base) / 1000);
  if (t >= 18) stop();
  else frame = requestAnimationFrame(step);
}
function flip() {
  if (frame) return stop();
  if (t === 18) show(0);
  base = performance.now() - 1000 * t;
  frame = requestAnimationFrame(step);
  status();
}
async function ready() {
  await document.fonts.load('64px Spring', '花开见喜春');
  show(0);
  status();
  window.stage = { draw: show };
  screen.onclick = button.onclick = flip;
  pick('#replay').onclick = () => {
    stop();
    show(0);
    flip();
  };
  words.onclick = () => {
    caption = !caption;
    words.textContent = caption ? '藏字' : '题字';
    words.setAttribute('aria-pressed', String(caption));
    show(t);
  };
  progress.onpointerdown = () => {
    resume = Boolean(frame);
    stop();
  };
  progress.oninput = () => {
    stop();
    show(progress.valueAsNumber);
    status();
  };
  const release = () => {
    if (resume && !frame && t < 18) flip();
    resume = false;
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stop();
      resume = false;
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.target !== document.body && e.target !== screen) return;
    if ((e.key === 'Enter' || e.code === 'Space') && !e.repeat) {
      e.preventDefault();
      flip();
    }
  });
}
ready().catch((e) => {
  document.querySelector('main').textContent = '请改用随附的 MP4 播放。';
  window.renderError = String(e);
});
