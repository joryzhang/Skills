"""Render the eight-second Chang'an sound effects. Requires NumPy."""

import argparse
import wave

import numpy as np


RATE = 48_000
LENGTH = 8 * RATE


def render():
    rng = np.random.default_rng(108)
    mix = np.zeros((LENGTH, 2))

    def emit(start, signal, gain, pan=0):
        # Equal-power pan. Each gesture has a short release to avoid cut-off clicks.
        pos = round(start * RATE)
        n = min(len(signal), LENGTH - pos)
        angle = (np.asarray(pan) + 1) * np.pi / 4
        tail = min(n // 4, RATE // 100)
        mono = signal[:n] * gain
        mono[-tail:] *= np.linspace(1, 0, tail)
        mix[pos:pos + n] += mono[:, None] * np.stack((np.cos(angle), np.sin(angle)), axis=-1)

    def noise(t, center, width=0.83):
        # Sculpt air, paper, and distant impacts in octaves around a center frequency.
        f = np.fft.rfftfreq(len(t), 1 / RATE)
        response = np.exp(-0.5 * (np.log2(np.maximum(f, 1) / center) / width) ** 2)
        response *= (f > 62) & (f < 11500)
        data = np.fft.irfft(np.fft.rfft(rng.standard_normal(len(t))) * response, n=len(t))
        return data / np.std(data)

    def puff(start, center, peak, decay, gain, pan=0, width=0.83):
        t = np.arange(round((peak + decay * 6) * RATE)) / RATE
        envelope = (1 - np.exp(-t / peak)) * np.exp(-t / decay)
        emit(start, noise(t, center, width) * envelope, gain, pan)

    def sweep(start, duration, color, gain, direction):
        t = np.arange(round(duration * RATE)) / RATE
        phase = t / duration
        env = np.sin(np.pi * phase) ** 2 * (0.87 + 0.13 * np.cos(t * 28))
        air = noise(t, color, 0.62) + noise(t, 3 * color, 0.52) * (0.47 - 0.35 * phase)
        emit(start, air * env, gain, direction * (2 * phase - 1))

    def flecks(start, span, count, gain):
        for _ in range(count):
            delay = rng.random()
            puff(start + delay * span, rng.uniform(1500, 5400), 0.001, rng.uniform(0.004, 0.021),
                 gain * (1 - 0.79 * delay), rng.uniform(-0.9, 0.9), 0.37)

    # Finger contact and two closely spaced strikes of a metal latch.
    puff(0.008, 175, 0.002, 0.026, 0.22)
    puff(0.014, 1150, 0.001, 0.009, 0.093)
    for start, gain in [(0.10, 0.26), (0.134, 0.12)]:
        puff(start, 1680, 0.0007, 0.014, gain * 0.55)
        t = np.arange(RATE // 2) / RATE
        ring = sum(amp * np.sin(2 * np.pi * freq * t) * np.exp(-t / decay)
                   for freq, amp, decay in [(1346, 0.9, 0.073), (2348, 0.55, 0.104),
                                            (3655, 0.28, 0.058), (5620, 0.14, 0.041)])
        emit(start, ring * (1 - np.exp(-t / 0.001)), gain, -0.12)

    # Paper folds apart, sparks scatter, the glow expands.
    sweep(0.18, 0.51, 620, 0.075, -0.55)
    sweep(0.27, 0.54, 1650, 0.037, 0.65)
    flecks(0.22, 0.65, 43, 0.042)
    sweep(0.56, 0.66, 240, 0.135, 0.22)
    puff(0.88, 115, 0.013, 0.18, 0.15)
    puff(0.88, 2850, 0.029, 0.24, 0.027)
    flecks(0.88, 0.65, 24, 0.052)

    # The distant ribbon and the closer pass travel in opposite directions.
    sweep(1.15, 1.59, 435, 0.048, -0.86)
    sweep(1.42, 0.89, 1360, 0.024, -0.65)
    sweep(2.22, 1.06, 255, 0.145, 0.96)
    sweep(2.48, 0.66, 765, 0.086, 0.93)
    flecks(2.69, 0.57, 17, 0.03)

    # Distant shells, each with a short upward hiss and scattered crackle.
    for at, pan, gain, center in [(3.5, -0.48, 0.18, 134), (4.13, 0.51, 0.17, 156),
                                  (4.92, -0.21, 0.205, 113), (5.48, 0.34, 0.151, 144)]:
        sweep(at - 0.30, 0.32, 1290, 0.021, pan)
        puff(at, center, 0.009, 0.138, gain, pan, 0.62)
        puff(at + 0.011, 470, 0.003, 0.059, gain * 0.54, pan)
        puff(at + 0.04, 1240, 0.032, 0.27, gain * 0.12, pan)
        flecks(at + 0.07, 0.65, 38, gain * 0.43)

    # Short wooden stamp, then its airy tail.
    sweep(5.65, 0.25, 545, 0.055, 0.2)
    puff(5.85, 228, 0.001, 0.049, 0.29, width=0.41)
    puff(5.851, 986, 0.001, 0.015, 0.142)
    puff(5.889, 455, 0.002, 0.025, 0.071)
    puff(5.87, 780, 0.17, 0.46, 0.029)
    flecks(5.92, 0.79, 20, 0.037)

    # Independent, dark reflected fields give the courtyard some depth.
    t = np.arange(2 * RATE) / RATE
    dry = mix.mean(axis=1)
    size = 1 << (LENGTH + len(t) - 1).bit_length()
    spectrum = np.fft.rfft(dry, size)
    for channel in mix.T:
        ir = noise(t, 620, 1.45) * (t > 0.037) * np.exp(-t / 0.33)
        ir *= 0.155 / np.linalg.norm(ir)
        channel += np.fft.irfft(spectrum * np.fft.rfft(ir, size), size)[:LENGTH]

    mix *= np.minimum(1, np.arange(LENGTH) / 240)[:, None]
    mix[-RATE // 2:] *= np.linspace(1, 0, RATE // 2)[:, None]
    mix = np.tanh(1.6 * mix)
    return np.rint(mix * (24576 / np.abs(mix).max())).astype("<i2")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", help="Destination WAV file")
    args = parser.parse_args()
    with wave.open(args.output, "wb") as track:
        track.setparams((2, 2, RATE, 0, "NONE", "not compressed"))
        track.writeframes(render().tobytes())
