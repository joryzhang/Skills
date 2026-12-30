"""Synthesize the original 18-second Ascension cue and effects with NumPy."""

import argparse
import wave

import numpy as np


RATE = 48_000
TAU = 2 * np.pi


def times(seconds):
    return np.arange(round(seconds * RATE)) / RATE


def pitch(steps):
    """Semitones from D4."""
    return 293.665 * 2 ** (steps / 12)


def render():
    rng = np.random.default_rng(621)
    mix = np.zeros((18 * RATE, 2))

    def put(at, signal, gain, pan=0):
        first = round(at * RATE)
        n = min(len(signal), len(mix) - first)
        mono = signal[:n] * gain
        edge = min(n // 5, 720)
        mono[-edge:] *= np.linspace(1, 0, edge)
        angle = (1 + np.broadcast_to(pan, signal.shape)[:n]) * np.pi / 4
        mix[first:first+n] += mono[:, None] * np.column_stack((np.cos(angle), np.sin(angle)))

    def noise(t, center, octaves=0.85):
        f = np.fft.rfftfreq(len(t), 1 / RATE)
        band = np.exp(-0.5 * (np.log2(np.maximum(f, 1) / center) / octaves) ** 2)
        band *= (f > 42) & (f < 12200)
        y = np.fft.irfft(np.fft.rfft(rng.standard_normal(len(t))) * band, n=len(t))
        return y / y.std()

    def hit(at, hz, decay, gain, pan=0, width=0.72):
        t = times(5 * decay)
        envelope = -np.expm1(-t / min(0.009, decay * 0.07)) * np.exp(-t / decay)
        put(at, envelope * noise(t, hz, width), gain, pan)

    def sweep(at, length, hz, gain, direction=0):
        t = times(length)
        x = t / length
        air = noise(t, hz) + 0.48 * (1 - x) * noise(t, 3 * hz)
        put(at, np.sin(np.pi * x) ** 2 * air, gain, direction * np.tanh(6 * x - 3))

    def scatter(at, length, gain, wet=False):
        for delta in rng.uniform(0, length, round(length * 58)):
            pan = rng.uniform(-0.93, 0.93)
            level = gain * (1 - 0.85 * delta / length)
            if wet:  # Air bubbles rise in pitch as they break away from the splash.
                t = times(0.08)
                phase = TAU * rng.uniform(720, 2850) * t * (1 + 1.6 * t)
                put(at + delta, np.sin(phase) * np.exp(-102 * t), level * 0.51, pan)
                hit(at + delta, 1860, 0.011, level * 0.46, pan)
            else:
                hit(at + delta, rng.uniform(960, 5000), rng.uniform(0.006, 0.026), level, pan, 0.42)

    def drum(at, gain, pan=0):
        t = times(1.5)
        p = TAU * (72 * t + 2.4 * (1 - np.exp(-29 * t)))
        skin = np.sin(p) + 0.6 * np.sin(1.586*p) + 0.32 * np.sin(2.17*p) + 0.18 * np.sin(3.66*p)
        put(at, skin * np.exp(-5.9 * t) * -np.expm1(-380 * t), gain, pan)
        hit(at, 276, 0.055, gain * 0.52, pan)
        hit(at, 1470, 0.018, gain * 0.18, pan)

    def bronze(at, hz, gain, decay, pan=0):
        t = times(4 * decay)
        y = np.zeros_like(t)
        for ratio, amp in [(1, 1), (1.005, 0.36), (1.503, 0.45), (2.18, 0.4), (3.97, 0.21), (5.6, 0.12)]:
            y += amp * np.sin(TAU * ratio * hz * t) * np.exp(-ratio**0.69 * t / decay)
        put(at, y * -np.expm1(-580 * t), gain, pan)
        hit(at, 1420, 0.018, gain * 0.49, pan)

    def zheng(at, step, gain, pan, bend=0):
        t = times(1.9)
        # After the attack, bend the string and let high partials decay first.
        hz = pitch(step) * (1 + bend * np.exp(-((t - 0.22) / 0.13)**2) + 0.003 * np.sin(32*t))
        p = TAU * np.cumsum(hz) / RATE
        y = sum(np.sin(k * p * (1 + k*k*0.000095)) * np.exp(-(1.9 + 0.94*k)*t)
                * np.sin(0.73*k) / k**0.7 for k in range(1, 10))
        put(at, y * -np.expm1(-900*t), gain, pan)
        hit(at, 2250, 0.02, gain * 0.14, pan)

    def sustain(at, length, steps, gain, flute=False):
        t = times(length)
        env = np.minimum(1, t / 0.105) * np.minimum(1, (length - t) / 0.32)
        for step in steps:
            drift = 0.004 * np.sin(31*t) + 0.0017 * noise(t, 5, 0.8) if flute else 0.001 * np.sin(21*t)
            p = np.cumsum(TAU * pitch(step) / RATE * (1 + drift - 0.026 * np.exp(-22*t)))
            if flute:
                y = np.sin(p) + 0.19*np.sin(2*p) + 0.073*np.sin(3*p) + 0.063*noise(t, 1470)
                put(at, env * y, gain, 0.21)
            else:
                for side in [-1, 1]:
                    q = p * (1 + side * 0.0034) + rng.uniform(-np.pi, np.pi)
                    y = sum(np.sin(k*q) / k**1.35 for k in range(1, 9))
                    put(at, y * env * (0.57 + 0.43*np.sin(np.pi*t/length)), gain, side * 0.52)

    # Unlock the clasp and accelerate through the gate.
    hit(0.016, 162, 0.04, 0.17)
    bronze(0.15, 1075, 0.14, 0.14)
    hit(0.188, 2300, 0.017, 0.1)
    sweep(0.19, 1.1, 356, 0.068, 0.62)
    bronze(0.78, pitch(-5), 0.103, 0.83)
    scatter(0.79, 0.81, 0.039)
    for at, step in [(0.86, 7), (1.12, 10), (1.25, 14), (1.42, 12)]:
        zheng(at, step, 0.105, -0.35)
    sustain(0.24, 1.82, [-24, -17], 0.054)
    sweep(1.36, 0.91, 198, 0.16, -0.72)
    sweep(1.69, 0.46, 837, 0.057, 0.96)

    # Waterfall, a school of fish, and one leap towards the ring of light.
    drum(2.07, 0.24)
    for pan in [-0.71, 0.71]:
        sweep(1.82, 4.1, 730, 0.032, pan)
    scatter(2.17, 0.89, 0.045, wet=True)
    sweep(2.44, 0.78, 430, 0.108, -0.98)
    sustain(2.06, 2.1, [-24, -12, -5], 0.043)
    for at, step, pan in [(2.16, 0, 0.51), (2.55, 7, 0.39), (2.69, 10, 0.11),
                          (2.81, 12, -0.25), (2.95, 19, -0.62), (3.35, 15, -0.4)]:
        zheng(at, step, 0.17, pan, 0.043 if at == 3.35 else 0)
    hit(3.76, 324, 0.25, 0.096, -0.34)
    scatter(3.77, 1.22, 0.066, wet=True)
    sweep(3.52, 1.81, 278, 0.118, 0.97)
    sustain(3.78, 1.61, [-19, -12, -2], 0.059)
    sustain(3.79, 0.81, [10], 0.083, True)
    sustain(4.39, 1.15, [12], 0.098, True)
    for i, step in enumerate([-5, 0, 3, 7, 12, 15, 19, 22, 24]):
        zheng(4.67 + i*0.138, step, 0.121 - i*0.006, i/6 - 0.6)
    sweep(4.95, 1.23, 578, 0.117, -0.64)
    for at, gain in [(3.71, 0.26), (4.32, 0.17), (4.84, 0.2), (5.23, 0.16), (5.52, 0.2), (5.72, 0.13)]:
        drum(at, gain)
    mix[round(5.86*RATE):] *= np.maximum(0, 1 - times(12.14)[:, None] / 0.245)

    # The dragon breaks through. Modulated vocal folds against a turbulent low roar.
    drum(6.24, 0.406)
    hit(6.245, 114, 0.37, 0.241)
    hit(6.248, 590, 0.13, 0.217)
    hit(6.254, 1740, 0.25, 0.051)
    bronze(6.24, pitch(-12), 0.134, 1.15)
    scatter(6.30, 1.02, 0.056)
    sustain(6.21, 2.15, [-24, -17, -12, -5], 0.072)
    t = times(2.64)
    hz = np.interp(t, [0, 0.54, 1.2, 1.56, 2.64], [52, 102, 77, 88, 49])
    p = TAU * np.cumsum(hz * (1 + 0.04*np.sin(71*t) + 0.021*noise(t, 77))) / RATE
    growl = np.tanh(1.9*np.sin(p) + 1.12*np.sin(2.03*p) + 0.47*np.sin(3.02*p))
    throat = (0.58 + growl * 0.55) * (noise(t, 366, 0.41) + 0.77*noise(t, 980, 0.56))
    rasp = np.sin(5.02*p + 1.1*np.sin(2*p)) * (0.52 + 0.3*np.sin(88*t))
    put(6.51, (0.77*growl + throat + rasp) * np.sin(np.pi*t/2.64)**0.69, 0.16, 0.44*np.sin(3*t))
    sustain(8.02, 1.74, [-21, -14, -9], 0.069)
    sweep(8.53, 1.27, 207, 0.199, -0.98)
    sweep(8.92, 0.58, 736, 0.073, -0.88)
    for at, level in [(6.87, 0.17), (7.21, 0.13), (7.52, 0.214), (8.12, 0.26),
                      (8.52, 0.138), (8.76, 0.175), (9.17, 0.284)]:
        drum(at, level, rng.uniform(-0.4, 0.4))

    # Return through thunder to the illuminated city and the final seal.
    sustain(9.31, 1.95, [-22, -15, -10], 0.054)
    sustain(9.51, 1.08, [14], 0.077, True)
    sustain(10.32, 1.46, [7], 0.095, True)
    hit(10.31, 480, 0.08, 0.114, 0.33)
    for k in range(6):
        hit(10.34 + k*0.21, 108 + k*7, 0.32, 0.119 - k*0.013, 0.51 - k*0.18)
    sweep(10.81, 1.45, 342, 0.082, 0.85)
    for at, note in [(10.35, -5), (10.76, 0), (11.24, 2), (11.52, 7), (11.87, 14)]:
        zheng(at, note, 0.155, -0.38)
    for at, notes in [(11.69, [-17, -10, -5]), (12.27, [-24, -17, -5]), (13.39, [-21, -14, -9]),
                      (14.57, [-19, -12, -5]), (15.25, [-24, -17, -12, 0])]:
        sustain(at, 2.35 if at > 15 else 1.42, notes, 0.056)
    for i, at in enumerate([12.35, 12.90, 13.46, 14.10, 14.85, 15.38, 16.35, 16.78]):
        pan = (-1)**i * rng.uniform(0.21, 0.76)
        level = 0.16 if i < 6 else 0.092
        sweep(at - 0.23, 0.25, 1200, 0.016, pan)
        hit(at, rng.uniform(118, 163), 0.17, level, pan, 0.54)
        hit(at, 573, 0.063, level * 0.57, pan)
        scatter(at + 0.061, 0.54, level * 0.247)
    for at, step, gain in [(12.3, 12, 0.12), (12.87, 19, 0.094), (13.4, 15, 0.1),
                           (14.1, 10, 0.092), (14.68, 7, 0.08), (15.19, 12, 0.125)]:
        sustain(at, 1.63 if at > 15 else 0.81, [step], gain, True)
        zheng(at, step - 12, 0.161, -0.3, 0.035)
    drum(12.3, 0.257)
    drum(13.41, 0.18)
    sweep(14.42, 1.07, 468, 0.094)
    bronze(15.01, pitch(7), 0.096, 0.83)
    drum(15.18, 0.223)
    sweep(15.95, 0.29, 665, 0.048)
    hit(16.22, 241, 0.055, 0.307, width=0.39)
    hit(16.221, 1160, 0.013, 0.134)
    bronze(16.23, pitch(12), 0.089, 0.55)

    # A pair of dark, decorrelated courtyard reflections. Leave room for AAC peaks.
    t = times(2.4)
    n = 1 << (len(mix) + len(t) - 1).bit_length()
    direct = np.fft.rfft(mix.mean(axis=1), n)
    for channel in mix.T:
        ir = noise(t, 752, 1.64) * (t > 0.041) * np.exp(-t / 0.41)
        ir *= 0.19 / np.linalg.norm(ir)
        channel += np.fft.irfft(direct * np.fft.rfft(ir, n), n)[:len(channel)]
    mix = np.tanh(1.18 * mix)
    mix[-RATE:] *= np.cos(np.linspace(0, np.pi / 2, RATE)[:, None]) ** 2
    return np.rint(mix * (24576 / np.abs(mix).max())).astype("<i2")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", help="Destination WAV file")
    args = parser.parse_args()
    with wave.open(args.output, "wb") as track:
        track.setparams((2, 2, RATE, 0, "NONE", "not compressed"))
        track.writeframes(render().tobytes())
