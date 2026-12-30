// 绒兔送福 · an original 16-second miniature in D. All times below are seconds.
export function schedule(ctx, dest, startTime) {
  const rate = ctx.sampleRate;
  let seed = 1738;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const mix = ctx.createGain(),
    master = ctx.createGain();
  const end = startTime + 16;
  mix.connect(master).connect(dest);
  master.gain.value = 1.39;
  master.gain.setValueAtTime(1.39, end - 0.95);
  master.gain.linearRampToValueAtTime(0, end - 0.03);

  // A shared stereo room with a short pre-delay and a dark, diffuse tail.
  const room = ctx.createConvolver(),
    damp = ctx.createBiquadFilter();
  const impulse = ctx.createBuffer(2, Math.ceil(1.35 * rate), rate);
  const noise = ctx.createBuffer(1, 2 * rate, rate);
  const white = noise.getChannelData(0);
  for (let i = 0; i < white.length; i++) white[i] = random() * 2 - 1;
  for (let ch = 0; ch < 2; ch++) {
    const ir = impulse.getChannelData(ch);
    for (let i = Math.round(rate * 0.026); i < ir.length; i++)
      ir[i] = ((random() * 2 - 1) * Math.exp((-4.6 * i) / rate) * 2.14) / Math.sqrt(rate);
  }
  room.normalize = false;
  room.buffer = impulse;
  damp.frequency.value = 4100;
  mix.connect(room).connect(damp).connect(master);

  const panners = new Map();
  function voice(src, at, len, amp, pan, attack, filter, hold = 0) {
    const t = startTime + at,
      stop = Math.min(end, t + len);
    const env = ctx.createGain();
    if (!panners.has(pan)) {
      const side = ctx.createStereoPanner();
      side.pan.value = pan;
      side.connect(mix);
      panners.set(pan, side);
    }
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(amp, t + attack);
    if (hold) env.gain.linearRampToValueAtTime(amp * 0.85, t + hold);
    env.gain.exponentialRampToValueAtTime(amp * 0.004, t + len);
    if (filter) src.connect(filter).connect(env);
    else src.connect(env);
    env.connect(panners.get(pan));
    if (filter) src.start(t, random() * 0.85);
    else src.start(t);
    src.stop(stop);
  }

  function tone(at, hz, len, amp, pan, attack = 0.006, to = hz) {
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(hz, startTime + at);
    osc.frequency.exponentialRampToValueAtTime(to, startTime + at + len * 0.5);
    voice(osc, at, len, amp, pan, attack);
  }

  function brush(at, hz, len, amp, pan, attack = 0.004, to = hz) {
    const src = ctx.createBufferSource(),
      band = ctx.createBiquadFilter();
    src.buffer = noise;
    band.type = 'bandpass';
    band.Q.value = 1.4;
    band.frequency.setValueAtTime(hz, startTime + at);
    band.frequency.exponentialRampToValueAtTime(to, startTime + at + len * 0.68);
    voice(src, at, len, amp * Math.sqrt(rate / hz), pan, attack, band);
  }

  const pitch = (n) => 293.665 * 2 ** (n / 12);
  const strings = ctx.createPeriodicWave(
    new Float32Array(9),
    Float32Array.of(0, 1, 0.52, 0.3, 0.17, 0.11, 0.07, 0.04, 0.02)
  );
  function chord(at, notes, amp) {
    for (const n of notes)
      for (const side of [-1, 1]) {
        const osc = ctx.createOscillator();
        osc.setPeriodicWave(strings);
        osc.frequency.value = pitch(n);
        osc.detune.value = side * (3 + random() * 4);
        voice(osc, at + random() * 0.04, 2.24, amp, side * 0.55, 0.47, null, 1.29);
      }
  }

  function pluck(at, n, amp, pan) {
    const f = pitch(n);
    tone(at, f * 1.005, 1.83, amp, pan, 0.007, f * 0.998);
    tone(at, f * 2.001, 0.97, amp * 0.51, pan);
    tone(at, f * 3.009, 0.58, amp * 0.29, pan);
    tone(at, f * 5.031, 0.28, amp * 0.1, pan);
    brush(at, 1740, 0.084, amp * 0.13, pan);
  }

  function glass(at, n, amp, pan) {
    const f = pitch(n);
    tone(at, f, 1.74, amp, pan, 0.009);
    tone(at, f * 1.004, 1.08, amp * 0.36, -pan);
    tone(at, f * 2.03, 0.62, amp * 0.18, pan);
    tone(at, f * 3.92, 0.31, amp * 0.067, pan);
  }

  // A rocking bass and offbeat zither answer beneath the glass melody.
  const harmony = [
    [-12, -5, 2],
    [-12, -5, 4],
    [-15, -8, 0],
    [-19, -12, -3],
    [-20, -12, -5],
    [-22, -15, -7],
    [-17, -10, -5],
    [-20, -12, -5],
    [-19, -12, -3],
    [-15, -8, 0],
    [-17, -10, -5],
    [-24, -12, 4],
  ];
  harmony.forEach(([bass, mid, top], i) => {
    const at = [0.17, 1.41, 2.71, 4.01, 5.24, 6.61, 8.08, 9.3, 10.53, 11.81, 13.1, 14.4][i];
    chord(at - 0.14, [bass, mid, top], i < 2 ? 0.035 : i < 7 ? 0.046 : 0.055);
    pluck(at, bass, i ? 0.153 : 0.09, -0.13);
    pluck(at + 0.34, mid + 12, 0.085, -0.38);
    if (i < 11) pluck(at + (i % 2 ? 0.97 : 0.67), top + 12, 0.065, 0.32);
  });
  for (const [at, n, level = 1] of [
    [0.82, 7, 0.65],
    [1.16, 9, 0.52],
    [1.41, 16],
    [1.94, 14, 0.75],
    [2.24, 9, 0.8],
    [2.71, 12],
    [3.18, 9, 0.8],
    [3.37, 7, 0.72],
    [3.72, 4, 0.6],
    [4.02, 9],
    [4.53, 12, 0.84],
    [4.85, 14, 0.72],
    [5.22, 19],
    [5.83, 16],
    [6.64, 14, 0.85],
    [7.3, 9, 0.66],
    [8.11, 14],
    [8.58, 12, 0.73],
    [8.88, 9, 0.7],
    [9.3, 16],
    [9.82, 19, 0.83],
    [10.51, 21],
    [11.13, 19, 0.76],
    [11.46, 14, 0.67],
    [11.82, 16],
    [12.42, 12, 0.87],
    [13.11, 14],
    [13.64, 9, 0.66],
    [13.98, 7, 0.65],
    [14.43, 12],
    [14.79, 19, 0.51],
  ])
    glass(at, n, 0.127 * level, 0.17);

  // Clasp, paper, ear flicks and wing tips.
  brush(0.12, 1640, 0.075, 0.125, 0);
  tone(0.12, 883, 0.38, 0.124, 0);
  tone(0.14, 2120, 0.16, 0.045, 0.15);
  brush(0.62, 540, 0.56, 0.044, -0.28, 0.11, 1430);
  brush(0.72, 2250, 0.36, 0.024, 0.36, 0.086, 880);
  for (const at of [1.4, 1.55, 2.76, 2.87, 3.49, 3.58, 4.26, 4.35, 4.82])
    brush(at, 990, 0.19, 0.018, Math.sin(at * 3) * 0.65, 0.055, 1920);
  for (const [at, n, pan] of [
    [2.79, 24, -0.5],
    [3.52, 21, 0.5],
    [4.31, 19, -0.24],
    [4.83, 26, 0.36],
  ])
    glass(at, n, 0.032, pan);

  // The portrait stays on the mat. Soft close sounds replace the old
  // impacts. Sniffs have a quick intake and a much quieter breath out.
  function sniff(t, pan, level) {
    brush(t, 1480, 0.129, 0.012 * level, pan, 0.043, 2380);
    brush(t + 0.081, 1040, 0.172, 0.005 * level, pan, 0.053, 760);
  }
  for (const [t, pan, level] of [
    [2.46, -0.12, 0.48],
    [4.59, -0.23, 0.55],
    [5.047, -0.28, 1],
    [5.262, -0.28, 0.85],
    [5.489, -0.28, 0.73],
    [7.28, -0.19, 0.36],
    [9.78, 0.15, 0.48],
    [10.12, 0.14, 0.39],
    [11.59, -0.04, 0.74],
    [11.86, -0.06, 0.92],
    [12.11, -0.08, 0.4],
    [14.96, 0.02, 0.71],
    [15.25, 0.02, 0.42],
  ])
    sniff(t, pan, level);

  // A small rustle travels from left to right with the butterfly.
  for (const [at, pan, volume] of [
    [5.89, -0.2, 0.01],
    [6.21, -0.4, 0.018],
    [6.65, -0.55, 0.012],
    [7.76, -0.16, 0.012],
    [8.09, 0.14, 0.013],
    [8.387, 0.4, 0.01],
    [9.15, 0.52, 0.007],
    [10.31, 0.43, 0.016],
    [10.73, 0.13, 0.014],
    [11.17, -0.15, 0.012],
  ]) {
    brush(at, 850, 0.333, volume, pan, 0.081, 1870);
    brush(at + 0.106, 2060, 0.21, volume * 0.48, pan, 0.057, 987);
  }
  brush(6.23, 486, 0.282, 0.025, -0.22, 0.052, 1036);
  brush(6.65, 645, 1.08, 0.014, 0, 0.51, 1850);
  for (const [i, n] of [2, 7, 9, 14, 19, 21, 26].entries())
    glass(6.78 + i * 0.17, n, 0.039 - i * 0.003, i * 0.17 - 0.52);
  brush(9.45, 760, 0.42, 0.013, 0.28, 0.12, 1360);
  glass(10.62, 19, 0.031, 0.24);
  glass(11.51, 21, 0.025, -0.2);
  glass(11.862, 28, 0.036, -0.08);
  brush(11.847, 960, 0.176, 0.01, 0, 0.022, 754);
  for (const [i, n] of [12, 16, 19, 14, 19, 21, 24].entries()) {
    glass(12.29 + i * 0.3, n, 0.022, Math.sin(i) * 0.47);
    brush(12.27 + i * 0.3, 1650, 0.159, 0.007, 0.37, 0.032, 890);
  }
  // End with a single light seal, leaving the last breath audible.
  tone(14.405, 226, 0.164, 0.067, 0.12, 0.008, 119);
  brush(14.406, 973, 0.13, 0.049, 0.16, 0.012, 479);
  tone(14.417, 387, 0.151, 0.044, 0.16);
}
