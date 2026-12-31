"""Deterministic 48 kHz instruments and room responses for The Midnight Quartet."""

from pathlib import Path

import numpy as np
from scipy import signal
from scipy.io import wavfile

RATE = 48_000
LENGTH = 18
PI = np.pi
TAU = PI * 2
sine = np.sin
decay = np.exp


def clock(d):
    return np.arange(round(d * RATE)) / RATE


def smooth(x):
    u = np.clip(x, 0, 1)
    return (3 - 2 * u) * u * u


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def phase(f):
    return TAU / RATE * np.cumsum(f)


def rolloff(x, f, kind="lowpass", order=2):
    return signal.sosfilt(signal.butter(order, f, kind, fs=RATE, output="sos"), x, axis=0)


def gate(t, attack, duration, release):
    return smooth(t / attack) * smooth((duration - t) / release)


class Mix:
    def __init__(self, seed, tail=1.82, room=0.19, duration=LENGTH):
        self.duration = duration
        self.tail = tail
        self.room = room
        self.rng = np.random.default_rng(seed)
        self.n = RATE * duration
        self.mix = np.zeros((self.n, 2))
        self.send = self.mix.copy()

    def noise(self, t, low=90, high=6100):
        x = rolloff(self.rng.standard_normal(t.shape), [low, high], "bandpass")
        return x / (x.std() + 1e-9)

    def put(self, time, wave, gain, pan=0, echo=0.2):
        i = round(time * RATE)
        j = max(i, 0)
        n = min(self.n, i + len(wave)) - j
        if n <= 1:
            return
        wave = wave[j - i : j - i + n]
        for c, s in enumerate((-1, 1)):
            col = wave * (gain * np.sqrt(0.5 + 0.495 * np.clip(pan, -1, 1) * s))
            self.mix[j : j + n, c] += col
            self.send[j : j + n, c] += col * echo

    def note(self, instrument, start, note, duration, gain, pan=0, echo=0.35, bend=0):
        t = clock(duration)
        f = hz(note)
        n = self.rng
        if instrument in ("piano", "pluck", "celeste", "koto", "glass"):
            partials, lengths, stretch, felt = {
                "piano": (
                    [1, 0.34, 0.27, 0.087, 0.079, 0.05, 0.03, 0.048, 0.017, 0.02, 0.016],
                    1.14,
                    0.00013,
                    0.018,
                ),
                "pluck": (
                    [1, 0.53, 0.16, 0.19, 0.044, 0.065, 0.02, 0.05, 0.02],
                    0.61,
                    0.00007,
                    0.042,
                ),
                "celeste": ([1, 0.13, 0.19, 0.036, 0.069], 0.94, 0.00115, 0.023),
                "koto": (
                    [1, 0.33, 0.46, 0.1, 0.18, 0.26, 0.073, 0.081, 0.067, 0.036],
                    0.67,
                    0.00022,
                    0.088,
                ),
                "glass": ([1, 0.14, 0.117, 0.024, 0.042], 1.45, 0.0021, 0.006),
            }[instrument]
            env = gate(t, 0.0049, duration, min(duration * 0.45, 0.42))
            length = lengths * min(1.6, (0.92 * (346 / f) ** 0.36))
            p = f * (t + (0.0014 if instrument == "koto" else 0.00012) * (1 - decay(-t * 27)))
            if bend:
                p += np.cumsum(smooth((t - duration * 0.45) / 0.086)) / RATE * (hz(note + bend) - f)
            x = np.zeros_like(t)
            for k, level in enumerate(partials, 1):
                ratio = k * np.sqrt(1 + stretch * k * k)
                if instrument == "celeste":
                    ratio = [1, 2.018, 3.982, 6.33, 8.94][k - 1]
                if instrument == "glass":
                    ratio = [1, 2.71, 3.77, 5.84, 7.17][k - 1]
                if ratio * f > 14100:
                    continue
                a = TAU * ratio * p + n.random() * 0.21
                v = sine(a)
                if k <= 4 and instrument in ("piano", "celeste"):
                    v = 0.59 * v + 0.41 * sine(a * 1.00131)
                x += v * level * decay(-t / (length / k**0.44)) * (1 - 0.24 * smooth(t / 0.048))
            x += self.noise(t, 640, 4800) * felt * decay(-t * 57)
            x += sine(t * TAU * 109) * felt * 2.1 * decay(-t * 29)
            x *= env
        elif instrument in ("strings", "choir", "reed"):
            x = np.zeros_like(t)
            bowed = instrument == "strings"
            for unison in [0.995, 0.999, 1.002, 1.0057] if bowed else [0.998, 1.0021]:
                freq = (
                    f
                    * unison
                    * (
                        1
                        + n.uniform(0.0016, 0.0041)
                        * sine(t * TAU * n.uniform(4.34, 5.9) + n.uniform(0, 6))
                    )
                )
                a = phase(freq)
                phi = n.random() * TAU
                co = (
                    [1, 0.29, 0.19, 0.092, 0.086, 0.016, 0.054, 0.04, 0.026]
                    if bowed
                    else [1, 0.19, 0.088, 0.051, 0.028, 0.01]
                )
                for k, level in enumerate(co, 1):
                    x += (
                        sine(k * a + phi)
                        * level
                        * (0.72 + 0.22 * sine(t * TAU * n.uniform(0.5, 2) + phi))
                    )
            x *= 0.38 if bowed else 0.5
            x *= gate(t, min(duration * 0.44, 0.44), duration, min(0.82, 0.58 * duration))
        elif instrument in ("flute", "horn"):
            freq = f * (1 - 0.037 * decay(-t * 38) + 0.0036 * sine(t * TAU * 5.5) * smooth(t / 0.16))
            freq *= 1 + (2 ** (bend / 12) - 1) * smooth((t - duration * 0.61) / 0.12)
            a = phase(freq)
            b = self.noise(t, 1200, 5540)
            amp = gate(t, 0.056, duration, min(duration * 0.38, 0.17))
            if instrument == "flute":
                x = (sine(a) + 0.166 * sine(2 * a) + 0.083 * sine(3 * a) + 0.041 * sine(5 * a)) * (
                    0.91 + 0.036 * b
                )
                x += b * (0.027 + 0.105 * decay(-t * 29))
            else:
                x = (
                    sine(a)
                    + 0.63 * sine(2 * a)
                    + 0.31 * sine(3 * a)
                    + 0.25 * sine(4 * a)
                    + 0.17 * sine(5 * a)
                )
                x += 0.112 * sine(6 * a) + 0.058 * sine(8 * a) + 0.024 * b
            x *= amp
        else:
            raise ValueError(instrument)
        self.put(start, x, gain, pan, echo)

    def chord(self, instrument, at, notes, duration, gain, stereo=0.38, strum=0.016, echo=0.4):
        for i, note in enumerate(notes):
            pan = stereo * (2 * i / max(1, len(notes) - 1) - 1)
            self.note(
                instrument,
                at + i * strum,
                note,
                duration,
                gain * self.rng.uniform(0.89, 1),
                pan,
                echo,
            )

    def metallic(self, start, freq, gain, pan, length=2, gong=False, echo=0.64):
        t = clock(length)
        x = np.zeros_like(t)
        partials = [
            (1, 1),
            (2.003, 0.43),
            (2.73, 0.21),
            (4.15, 0.33),
            (5.39, 0.18),
            (6.81, 0.062),
            (8.84, 0.075),
        ]
        if gong:
            partials = [
                (1, 1),
                (1.03, 0.35),
                (1.68, 0.48),
                (2.31, 0.42),
                (3.69, 0.285),
                (4.21, 0.26),
                (5.43, 0.22),
                (6.5, 0.15),
                (8.18, 0.21),
                (9.17, 0.13),
                (12.71, 0.16),
                (14.5, 0.051),
            ]
        for i, (ratio, level) in enumerate(partials):
            if ratio * freq > 16700:
                continue
            p = freq * (t + (0.0091 if gong else 0.00035) * decay(-t * 4.92))
            x += sine(p * TAU * ratio + i * 0.1) * level * decay(-t * (2.9 + 0.23 * i) / length)
        x *= gate(t, 0.006, length, 0.31)
        self.put(start, x, gain, pan, echo)

    def sweep(self, start, duration, f1, f2, gain, pan, echo=0.41):
        t = clock(duration)
        e = sine(PI * t / duration) ** 2
        freq = f1 * (f2 / f1) ** (t / duration)
        a = phase(freq)
        wave = (sine(a) + 0.38 * sine(a * 2.006) + 0.14 * sine(a * 3)) * e
        self.put(start, wave, gain, pan, echo)

    def air(self, start, duration, gain, pan, low=80, high=3600, attack=0.16, echo=0.25):
        t = clock(duration)
        e = gate(t, duration * attack, duration, duration * (1 - attack))
        wave = self.noise(t, low, high)
        self.put(start, e * wave, gain, pan, echo)

    def bounce(self, path):
        # Short early reflections precede a decorrelated, high-frequency-damped tail.
        mix = self.mix.copy()
        t = clock(self.tail)
        for c in (0, 1):
            h = self.noise(t, 135, 6880) * decay(-6.98 * t / self.tail) * smooth((t - 0.018) / 0.077)
            h /= np.linalg.norm(h) + 1e-10
            for i, delay in enumerate((0.016, 0.034, 0.078, 0.117, 0.163)):
                h[round((delay + 0.0048 * self.rng.random()) * RATE)] += 0.5 * 0.84**i
            wet = signal.oaconvolve(self.send[:, c] * 0.71 + self.send[:, 1 - c] * 0.55, h)
            mix[:, c] += wet[: self.n] * self.room * 2.24
        mix = rolloff(mix, 31, "highpass")
        mix = rolloff(mix, 17200)
        t = clock(self.duration)
        mix *= gate(t, 0.012, self.duration, 0.46)[:, None]
        # Gentle linked stereo compression. High transient margin for AAC.
        rms = signal.lfilter([0.001], [1, -0.999], np.mean(mix**2, axis=1))
        env = signal.lfilter([0.00041], [1, -0.99959], rms[::-1])[::-1]
        x = mix / max(np.sqrt(np.mean(env)), 1e-6)
        x /= (1 + env[:, None] / (np.mean(env) * 1.8)) ** 0.3
        x = 4.85 * np.tanh(x / 4.85)
        x *= 0.78 / np.max(abs(x))
        path = Path(path)
        path.parent.mkdir(exist_ok=True, parents=True)
        wavfile.write(path, RATE, np.round(x * 32767).astype("<i2"))
        print(path.name, "RMS", round(10 * np.log10(np.mean(x * x)), 2), "dBFS", flush=True)
