import { stage } from './stage.mjs';
import { schedule } from './score.mjs';

const canvas = document.querySelector('canvas');
const duration = 16;

// Render one seekable stereo buffer locally. The audible context starts only on a gesture.
async function score() {
  const offline = new OfflineAudioContext(2, duration * 32000, 32000);
  schedule(offline, offline.destination, 0);
  return offline.startRendering();
}

async function player() {
  const main = document.querySelector('main');
  const surface = document.querySelector('#surface');
  const toggle = document.querySelector('#toggle');
  const volume = document.querySelector('#volume');
  const timeline = document.querySelector('input');
  let context,
    buffer,
    source,
    level,
    muted = false;
  const prepared = score().then((data) => {
    buffer = data;
  }, noSound);
  const pixels = canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2);
  const scene = await stage(canvas, Math.min(960, Math.round((pixels || 720) / 3) * 3));
  scene.draw(0);
  main.removeAttribute('aria-busy');

  let t = 0,
    origin = 0,
    playing = false,
    dragging = false,
    frame = 0;
  const now = () => performance.now() / 1000;
  const elapsed = () => Math.min(duration, now() - origin);

  function stopSound() {
    if (!source) return;
    // Taper the cut so an in-flight note never clicks on pause or seek.
    const at = context.currentTime;
    level.gain.setTargetAtTime(0, at, 0.002);
    source.stop(at + 0.014);
    source = null;
  }

  function syncSound() {
    if (!frame || muted || !buffer || source || context?.state !== 'running') return;
    const offset = elapsed();
    if (offset >= duration) return;
    source = context.createBufferSource();
    source.buffer = buffer;
    level = context.createGain();
    level.gain.value = 0;
    level.gain.setTargetAtTime(1, context.currentTime, 0.002);
    source.connect(level).connect(context.destination);
    source.start(0, offset);
  }

  function noSound() {
    muted = true;
    volume.hidden = true;
  }

  function enableSound() {
    if (muted) return;
    try {
      context ??= new AudioContext();
      context.resume().then(syncSound, noSound);
    } catch {
      noSound();
    }
  }

  function controls() {
    main.classList.toggle('running', playing);
    main.classList.toggle('cover', !playing && t === 0);
    const label = playing ? '暂停' : t === duration ? '重播' : '播放';
    toggle.setAttribute('aria-label', label);
    surface.setAttribute('aria-label', !playing && !t ? '开红包' : label);
  }

  function paint(time) {
    t = time;
    timeline.value = t;
    timeline.style.setProperty('--progress', (100 * t) / duration + '%');
    scene.draw(t);
  }

  function tick() {
    const time = elapsed();
    if (time >= duration) {
      paint(duration);
      pause();
      return;
    }
    // Limit GPU work to 30 fps and skip missed frames on slower phones.
    if (Math.floor(time * 30) !== Math.floor(t * 30)) paint(time);
    frame = requestAnimationFrame(tick);
  }

  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    main.classList.remove('waiting');
    stopSound();
    playing = false;
    controls();
  }

  function start() {
    if (!playing || frame) return;
    main.classList.remove('waiting');
    origin = now() - t;
    frame = requestAnimationFrame(tick);
    syncSound();
  }

  function play() {
    if (playing) return;
    if (t >= duration) paint(0);
    playing = true;
    controls();
    enableSound();
    if (muted || buffer) start();
    else {
      main.classList.toggle('waiting', t === 0);
      prepared.then(start);
    }
  }

  function togglePlay() {
    if (playing) pause();
    else play();
  }
  surface.onclick = toggle.onclick = togglePlay;
  document.querySelector('#replay').onclick = () => {
    pause();
    paint(0);
    play();
  };
  volume.onclick = () => {
    muted = !muted;
    main.classList.toggle('muted', muted);
    volume.setAttribute('aria-label', muted ? '开启声音' : '静音');
    if (muted) {
      stopSound();
      start();
    } else {
      enableSound();
      prepared.then(syncSound);
    }
  };
  timeline.onpointerdown = () => {
    dragging = playing;
    pause();
  };
  timeline.oninput = () => {
    const resume = playing;
    pause();
    paint(timeline.valueAsNumber);
    controls();
    if (resume && t < duration) play();
  };
  function release() {
    if (dragging && t < duration && !document.hidden) play();
    dragging = false;
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  window.addEventListener('keydown', (event) => {
    if (event.code !== 'Space') return;
    event.preventDefault();
    if (!event.repeat) togglePlay();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  window.addEventListener('pagehide', pause);
}

async function init() {
  if (window.renderWidth) {
    window.stage = await stage(canvas, window.renderWidth);
    return;
  }
  await player();
}
init().catch((error) => {
  console.error(error);
  const main = document.querySelector('main');
  main.removeAttribute('aria-busy');
  main.textContent = '画面加载失败，请刷新或使用支持 WebGL 的浏览器。';
});
