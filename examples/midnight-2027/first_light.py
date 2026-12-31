"""Original 18-second dawn cue. Flute, bridged zither and paper wing foley."""

import argparse
from pathlib import Path

import numpy as np

from instruments import Mix, TAU, clock, gate, phase, sine


def sunrise():
    m = Mix(65382, tail=2.37, room=0.31)
    # Leave a little open air ahead of the first answer on the bamboo flute.
    for when, span, left in [
        (-0.7, 10.3, -0.77),
        (1.19, 11.1, 0.63),
        (8.1, 11.6, -0.44),
        (9.7, 9.3, 0.81),
    ]:
        m.air(when, span, 0.021, left, 58, 844, 0.51, 0.22)
        m.air(when + 0.04, span, 0.006, left, 733, 3260, 0.53, 0.25)
    for at, pan, pitch in [
        (0.09, -0.61, 1820),
        (0.69, -0.34, 1450),
        (2.98, 0.77, 1260),
        (10.03, -0.56, 1680),
        (15.96, 0.59, 1520),
    ]:
        for offset, length, shift in [(0, 0.123, 1), (0.146, 0.27, 1.18), (0.49, 0.115, 0.9)]:
            t = clock(length)
            u = t / length
            f = (
                (1.112 + 0.38 * sine(0.95 * 3.14159 * u - 0.34) - 0.22 * u + 0.051 * sine(16 * u))
                * pitch
                * shift
            )
            a = phase(f)
            m.put(
                at + offset,
                (sine(a) + 0.113 * sine(2.02 * a)) * gate(t, 0.028, length, 0.074),
                0.024,
                pan,
                0.72,
            )
    # Accents fall just after each fast downstroke as the folded edge flexes.
    beats = [
        (0.06, -0.17),
        (0.98, 0.06),
        (2.38, 0.41),
        (3.87, -0.35),
        (4.94, 0.04),
        (5.92, 0.7),
        (6.87, -0.61),
        (7.91, 0.07),
        (9.1, 0.12),
        (10.3, 0.12),
        (11.62, -0.27),
        (12.92, -0.08),
        (13.96, 0.04),
        (15.13, -0.28),
        (16.47, 0.17),
        (17.6, 0.37),
    ]
    for n, (at, pan) in enumerate(beats):
        v = 0.76 + 0.32 * np.sin(2.3 * n)
        m.air(at - 0.22, 0.59, 0.074 * v, pan, 87, 389, 0.29, 0.14)
        m.air(at - 0.13, 0.34, 0.037 * v, pan, 534, 2627, 0.32, 0.31)
        for j in range(8):
            dt = m.rng.uniform(0, 0.15)
            m.air(
                at + dt - 0.021,
                0.017 + m.rng.random() * 0.057,
                0.009 * v,
                pan,
                2115,
                9940,
                0.39,
                0.07,
            )
    # Eight unequal spaces between melodic replies make room for the fly-by.
    fields = [
        (0, [38, 50, 57, 62, 66]),
        (2.23, [33, 52, 57, 64, 71]),
        (4.44, [35, 54, 59, 62, 69]),
        (6.67, [31, 50, 55, 62, 71]),
        (8.89, [40, 47, 55, 59, 66]),
        (10.56, [33, 52, 57, 62, 64]),
        (12.78, [31, 50, 55, 59, 66]),
        (14.44, [33, 52, 57, 64, 69]),
        (15.56, [38, 50, 57, 62, 66]),
    ]
    for j, (at, notes) in enumerate(fields):
        d = 2.45 if j < 7 else 1.84
        m.chord(
            "strings", at - 0.22, notes[:-1], d + 0.42, 0.066 if j < 5 else 0.084, 0.74, 0.022, 0.61
        )
        m.note("piano", at + 0.02, notes[0] + 12, 2.36, 0.244, -0.14, 0.47)
        for k, p in enumerate([1, 2, 3, 4, 3, 2]):
            if j == 7 and k >= 3:
                break
            if j == 8 and k > 3:
                break
            m.note(
                "koto",
                at + 0.038 + 0.27778 * k + 0.022 * sin_drift(j, k),
                notes[p],
                1.56,
                0.161 if k % 3 == 0 else 0.106,
                -0.74 + 0.23 * p,
                0.49,
                bend=0.16 if k == 3 else 0,
            )
    for at, key, d, turn in [
        (0.32, 69, 0.41, 0),
        (0.86, 74, 0.61, 0),
        (1.53, 76, 0.23, 0),
        (1.81, 78, 1.12, -2),
        (3.07, 76, 0.49, 0),
        (3.61, 71, 0.66, 0),
        (4.48, 69, 0.39, 0),
        (5.01, 74, 1.27, 2),
        (6.45, 78, 0.25, 0),
        (6.74, 81, 0.68, 0),
        (7.51, 79, 0.21, -1),
        (7.79, 78, 0.78, 0),
        (8.95, 76, 1.21, -2),
        (10.25, 71, 0.34, 0),
        (10.87, 69, 0.23, 0),
        (11.19, 76, 0.86, 2),
        (12.31, 81, 0.44, 0),
        (12.83, 83, 0.95, -2),
        (13.93, 78, 0.49, 0),
        (14.49, 76, 0.78, -2),
        (15.63, 74, 1.68, 0),
    ]:
        m.note("flute", at, key, d, 0.161 if key > 78 else 0.182, 0.16, 0.61, turn)
    for at, keys in [
        (0.02, [81, 78, 74]),
        (5.87, [66, 69, 74, 78, 81]),
        (10.26, [57, 62, 64, 69, 74, 76, 78, 81]),
        (15.42, [74, 78, 81, 86]),
    ]:
        for i, key in enumerate(keys):
            m.note(
                "glass",
                at + i * (0.102 if len(keys) > 4 else 0.23),
                key,
                1.85,
                0.088,
                -0.56 + 0.127 * i,
                0.72,
            )
    m.metallic(11.12, 587.32, 0.064, 0.43, 2.22)
    m.air(11.32, 0.85, 0.038, -0.51, 1186, 5490, 0.32)
    # The small wood block is the seal meeting the paper.
    t = clock(0.18)
    m.put(
        13.038,
        (sine(TAU * 293 * t) + 0.31 * sine(TAU * 474 * t) + 0.39 * m.noise(t, 440, 3500))
        * np.exp(-44 * t)
        * gate(t, 0.002, 0.18, 0.11),
        0.25,
        0.43,
        0.49,
    )
    m.note("celeste", 13.068, 83, 1.2, 0.089, 0.38, 0.47)
    return m


def sin_drift(j, k):
    return np.sin(j * 3.03 + k * 4.7)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--out", type=Path, default=Path(__file__).resolve().parent / "build/delivery"
    )
    sunrise().bounce(parser.parse_args().out / "sound" / "spring.wav")
