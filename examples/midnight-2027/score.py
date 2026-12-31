"""Original cues for the four night scenes and their montage, synthesized locally."""

import argparse
import ast
from pathlib import Path
import re

import numpy as np

from instruments import Mix, TAU, clock, smooth, gate, decay, hz, phase, sine

HERE = Path(__file__).resolve().parent


def marks(module, name):
    text = (HERE / "src" / f"{module}.mjs").read_text()
    section = text.split("const " + name + " = ", 1)[1].split(";", 1)[0]
    return ast.literal_eval(re.sub("//.*", "", section))


def fireworks(m, start, pan, size):
    r = m.rng
    boom = start + 0.083 + 0.091 * (1 - size)
    t = clock(0.93)
    a = m.noise(t, 39, 137)
    b = m.noise(t, 260, 2390)
    x = sine(phase(51 + 58 * decay(-t * 15))) * decay(-t * 6.8)
    x += 0.52 * a * decay(-t * 4.6)
    x += 0.314 * b * decay(-t * 25)
    x *= gate(t, 0.005, 0.93, 0.19)
    gain = 0.10 + 0.36 * size
    m.put(boom, x, gain, pan, 0.84)
    m.put(boom + 0.141, x, 0.2 * gain, -0.77 * pan, 0.74)
    if size > 0.46:
        m.air(start - 0.94, 0.984, 0.014 * size, pan * 0.66, 730, 3180, 0.77)
        m.sweep(start - 0.79, 0.73, 790 + 290 * r.random(), 1730, 0.014 * size, pan * 0.62)
    for _ in range(int(size * 39)):
        t = clock(0.053)
        velocity = r.random()
        tap = (
            m.noise(t, 650, 7210) * decay(-t * (100 + 60 * velocity)) * gate(t, 0.0008, 0.053, 0.018)
        )
        m.put(
            boom + 0.14 + r.random() ** 1.27 * 1.29,
            tap,
            (0.023 + 0.066 * velocity) * size,
            np.clip(pan + 0.8 * (r.random() - 0.5), -1, 1),
            0.28,
        )


def rabbit():
    m = Mix(22701, 2.16, 0.237)
    # Uneven, gentle piano attacks leave room for the fountain firework.
    harmony = [
        (0, [38, 45, 54, 61, 64]),
        (2, [35, 42, 50, 57, 61]),
        (4, [31, 43, 50, 59, 66]),
        (6, [33, 45, 52, 59, 64]),
        (8, [33, 40, 52, 57, 61]),
        (10, [38, 45, 54, 57, 64, 69]),
        (12, [31, 43, 50, 59, 62, 66]),
        (14, [35, 42, 50, 57, 61]),
        (15, [33, 40, 52, 57, 61]),
        (16, [38, 45, 54, 62, 64]),
    ]
    for i, (at, ch) in enumerate(harmony):
        duration = 1.4 if at in [14, 15] else 2.9
        gain = 0.078 if at < 6 else 0.056 if at < 10 else 0.118
        m.chord("strings", max(0, at - 0.27), ch[1:], duration, gain, 0.75, 0.047, 0.65)
        m.note("piano", at + 0.016, ch[0], duration, 0.243, -0.18, 0.35)
        steps = [0, 1, 2, 4, 3, 2] if at < 14 else [0, 2, 3]
        for j, k in enumerate(steps):
            if 6 <= at < 10 and j > 2:
                continue
            a = at + [0, 0.27, 0.51, 0.89, 1.25, 1.53][j]
            m.note(
                "piano",
                a + m.rng.uniform(0.002, 0.021),
                ch[k] + (12 if k < 2 else 0),
                1.31,
                0.118 if j % 2 == 0 else 0.087,
                -0.53 + 0.14 * j,
                0.38,
            )
    # A rising sixth, an answering pair, then a high variation after midnight.
    melody = [
        (0.165, 69),
        (0.74, 78),
        (1.066, 76),
        (1.54, 73),
        (2.04, 71),
        (2.88, 74),
        (3.27, 78),
        (3.55, 73),
        (4.08, 71),
        (4.49, 78),
        (5.18, 81),
        (5.57, 76),
        (6.04, 73),
        (6.41, 69),
        (6.91, 64),
        (7.37, 71),
        (7.73, 69),
        (8.46, 73),
        (8.81, 76),
        (9.36, 73),
        (10, 78),
        (10.49, 81),
        (10.77, 85),
        (11.24, 83),
        (11.56, 81),
        (12.09, 79),
        (12.91, 78),
        (13.27, 76),
        (13.51, 71),
        (14.08, 73),
        (14.53, 78),
        (15.04, 76),
        (15.58, 73),
        (16, 74),
        (16.52, 81),
        (16.915, 86),
    ]
    for j, (at, pitch) in enumerate(melody):
        a = 0.278 if j % 4 == 0 else 0.221
        m.note("piano", at, pitch, 1.46, a, 0.16, 0.38)
        if at > 6.7 or j % 3 == 1:
            m.note("celeste", at + 0.009, pitch + 12, 1.38, a * 0.31, 0.41, 0.58)
    m.metallic(10, hz(62), 0.258, -0.03, 3.7)
    m.metallic(10.014, hz(78), 0.092, 0.48, 1.88)
    for i, n in enumerate([62, 69, 74, 78, 81, 86, 90, 97]):
        m.note("glass", 9.613 + 0.067 * i, n, 1.45, 0.076, -0.52 + 0.143 * i, 0.79)
    for start, x, _, size, _, _ in marks("sparks", "shells"):
        fireworks(m, start, (x - 543) / 730, size / 365)
    # Paired nose breaths and cotton ruching on the ear movements.
    for at in [0.85, 4.51, 7.63, 12.2, 16.55]:
        m.air(at - 0.195, 0.124, 0.016, 0.16, 1050, 4700, 0.64)
        m.air(at + 0.086, 0.159, 0.012, 0.16, 1360, 4500, 0.65)
    for at in [0.47, 1.75, 4.02, 6.07, 9.31, 13.96, 15.67]:
        m.air(at, 0.31, 0.008, 0.37, 230, 1670, 0.37)
    for side in [-0.77, 0.77]:
        m.air(0, 17.99, 0.008, side, 79, 351, 0.46)
    return m


def drum(m, at, gain=1, pitch=92, pan=0, rim=False):
    t = clock(0.65)
    f = pitch * (1 + 0.688 * decay(-t * 42))
    p = phase(f)
    thump = sine(p) * decay(-t * 10)
    thump += 0.447 * sine(1.586 * p) * decay(-t * 14) + 0.28 * sine(2.17 * p + 0.42) * decay(-t * 19)
    thump += 0.251 * sine(3.31 * p + 0.02) * decay(-t * 33) + 0.28 * sine(1.025 * p) * decay(
        -t * 13.7
    )
    thump += 0.278 * m.noise(t, 320, 4030) * decay(-t * 53)
    thump *= gate(t, 0.00145, 0.65, 0.11)
    m.put(at, thump, gain, pan, 0.42)
    if rim:
        t = clock(0.20)
        rim = 0.86 * sine(t * TAU * 600) + sine(t * TAU * 1136) + m.noise(t, 1500, 5200) * 0.54
        m.put(at, rim * gate(t, 0.001, 0.20, 0.036) * decay(-t * 44), gain * 0.39, -pan, 0.31)


def plates(m, at, gain, pan, duration):
    r = m.rng
    t = clock(duration)
    x = np.zeros_like(t)
    for k in range(29):
        f = 1481 + r.random() ** 1.4 * 8300
        x += 0.13 * sine(t * TAU * f + r.random() * TAU) * decay(-t * r.uniform(2, 9) / duration)
    x += m.noise(t, 2147, 9980) * 0.42 * decay(-t * 4 / duration)
    m.put(at, x * gate(t, 0.004, duration, 0.097), gain, pan, 0.38)


def lion():
    m = Mix(53821, 1.37, 0.174)
    r = m.rng
    hits = marks("lion", "drum")
    for i, at in enumerate(hits):
        big = at in [1.94, 3.94, 6.18, 10, 12.38, 14.37, 16.75]
        pan = 0.207 * (-1) ** i
        pitch = (76 if big else 94 if i % 3 else 133) * r.uniform(0.95, 1.043)
        g = 0.754 if big else r.uniform(0.33, 0.575)
        drum(m, at, g, pitch, pan, not big and (i % 2 or i < 4))
        if big:
            drum(m, at + 0.016, g * 0.46, pitch * 1.47, -pan)
            plates(m, at + 0.021, 0.243 if at == 10 else 0.147, -pan, 0.73 if at == 10 else 0.39)
        if at in [0.79, 1.94, 3.94, 5.06, 6.18, 10, 11.93, 14.37, 16.75]:
            m.metallic(
                at,
                0.995 * hz(50 if big else 57),
                0.16 if big else 0.079,
                (-1) ** i * 0.32,
                1.95 if at == 10 else 0.92,
                True,
            )
    # Between the head nods the drummer plays a syncopated roll.
    for j, at in enumerate([6.83, 7.22, 7.36, 7.67, 7.82, 8.37, 8.47, 8.66, 9.12]):
        accent = j in (3, 7)
        drum(m, at, 0.58 if accent else 0.215, 78 if accent else 127, 0.13 * (-1) ** j, not accent)
        if accent:
            plates(m, at + 0.023, 0.122, -0.17, 0.48)
    for at in [1.71, 3.77, 5.74, 6.62, 9.43, 13.53, 16.43]:
        for j in range(4):
            drum(m, at + 0.053 * j, 0.088 + 0.05 * j, 141 - 7 * j, 0.14 * (-1) ** j)
    for j in range(6):
        drum(m, 9.766 + 0.037 * j, 0.16 + 0.043 * j, 105, -0.03 + 0.038 * j)
    # A short call on a bamboo flute. The answering reed joins at the leap.
    refrain = [
        (1.86, 69, 0.19, 2),
        (2.01, 74, 0.47, 0),
        (2.53, 78, 0.22, 0),
        (2.73, 76, 0.29, -2),
        (2.97, 74, 0.31, 0),
        (3.26, 71, 0.2, 0),
        (3.43, 69, 0.42, 0),
        (3.94, 78, 0.45, 0),
        (4.3, 81, 0.22, 0),
        (4.54, 78, 0.28, -2),
        (4.84, 74, 0.34, 0),
        (5.23, 76, 0.19, 0),
        (5.42, 78, 0.26, 0),
        (5.67, 81, 0.63, 2),
        (6.345, 78, 0.29, 0),
        (6.84, 69, 0.47, 2),
        (7.26, 71, 0.23, 0),
        (7.55, 74, 0.51, 1),
        (8.09, 76, 0.29, -2),
        (8.44, 74, 0.18, 0),
        (8.67, 78, 0.74, 2),
        (10, 81, 0.46, 0),
        (10.38, 83, 0.22, 0),
        (10.618, 81, 0.32, 0),
        (10.92, 78, 0.71, 1),
        (11.58, 76, 0.37, -2),
        (11.936, 74, 0.37, 0),
        (12.37, 69, 0.22, 0),
        (12.605, 71, 0.25, 0),
        (12.83, 74, 0.51, 2),
        (13.56, 78, 0.22, 0),
        (13.797, 76, 0.27, 0),
        (14.02, 74, 0.32, -3),
        (14.36, 69, 0.36, 0),
        (14.73, 74, 0.422, 0),
        (15.13, 78, 0.36, 0),
        (15.52, 81, 0.48, 2),
        (16, 78, 0.29, -2),
        (16.38, 76, 0.21, -2),
        (16.75, 74, 0.76, 0),
    ]
    for i, (at, n, d, bend) in enumerate(refrain):
        m.note("flute", at, n, d, 0.31, 0.24, 0.53, bend)
        if at >= 10:
            m.note("horn", at + 0.014, n - 12, d, 0.142, -0.21, 0.29, bend)
        if i % 3 == 1:
            m.note("koto", at + 0.01, n - 12, 0.61, 0.168, -0.49, 0.23)
    for i, (at, n) in enumerate(
        [
            (0, 38),
            (1.94, 38),
            (2.95, 35),
            (3.94, 31),
            (5.06, 33),
            (6.18, 38),
            (6.84, 33),
            (7.67, 38),
            (8.66, 33),
            (10, 38),
            (10.92, 35),
            (11.93, 31),
            (12.84, 38),
            (13.56, 33),
            (14.37, 31),
            (15.16, 38),
            (16, 33),
            (16.75, 38),
        ]
    ):
        m.note("pluck", at, n, 0.92, 0.32, -0.14, 0.18)
        for j, interval in enumerate([12, 19, 26 if n != 33 else 24]):
            m.note(
                "koto",
                at + 0.035 + 0.186 * j,
                n + interval,
                0.648,
                0.215 - 0.037 * j,
                -0.42 + 0.39 * j,
                0.21,
            )
    for at in [1.54, 2.65, 3.53, 5.64, 6.53, 9.71, 10.48, 12.036, 13.627, 15.08, 16.246]:
        m.air(at, 0.402, 0.046, 0.33, 164, 1900, 0.531)
    for i in range(45):
        time = 10.02 + r.random() ** 1.49 * 2.65
        m.air(time, 0.043, 0.029, r.uniform(-0.9, 0.9), 2800, 9200, 0.28)
    m.metallic(17.47, hz(86), 0.082, -0.16, 0.46, False)
    return m


def whale_voice(m, at, duration, nodes, pan, gain):
    """A baleen-like portamento with two formants in the throat."""
    t = clock(duration)
    base = np.interp(t, np.linspace(0, duration, len(nodes)), nodes)
    f = base * (1 + 0.031 * sine(10.51 * t) * sine(2.41 * t) + 0.007 * sine(21 * t))
    a = phase(f)
    x = sine(a + 0.23 * sine(6 * t)) + 0.238 * sine(2 * a + 0.14) + 0.084 * sine(3 * a)
    x += 0.42 * sine(a * 0.496 + 0.27 * sine(t * 3.52))
    x += m.noise(t, 123, 890) * 0.048
    m.put(at, x * gate(t, duration * 0.275, duration, duration * 0.473), gain, pan, 0.93)


def surf(m, at, length, strength, pan):
    """Short low impact, hiss and delayed close splashes."""
    t = clock(length)
    rng = m.rng
    e = gate(t, 0.068, length, length * 0.83)
    x = m.noise(t, 54, 210) * decay(-t * 3.15)
    x += sine(phase(39 + 77 * decay(-t * 13))) * decay(-t * 3.6) * 0.74
    m.put(at - 0.029, x * e, strength, pan, 0.62)
    for side in [-1, 1]:
        x = m.noise(t, 126 + 17 * side, 924)
        y = m.noise(t, 1023, 6398 + 79 * side)
        v = 0.79 + 0.164 * sine(21 * t) + 0.12 * sine(9 * t + side)
        spread = pan * 0.65 + side * 0.33
        m.put(at + 0.062 * side, (x * 0.26 + y * 0.096) * e * v, strength, spread, 0.39)
        for _ in range(round(97 * strength)):
            a = rng.random()
            start = at + 0.06 + length * 0.73 * a**1.56
            m.sweep(
                start,
                0.010 + rng.random() * 0.054,
                543 + 1100 * rng.random(),
                1375 + rng.random() * 2700,
                strength * (1 - 0.81 * a) * 0.043,
                spread,
                0.29,
            )


def whale():
    m = Mix(44811, 3.51, 0.371)
    # Sparse low strings open out into a full chord as the back clears the water.
    harmony = [
        (0, 4.47, [30, 37, 49, 56, 61], 0.129),
        (3.41, 3.73, [26, 38, 45, 54, 61, 64], 0.154),
        (6.32, 2.22, [28, 40, 47, 54, 59, 66], 0.174),
        (7.91, 2.89, [33, 40, 47, 56, 61, 71], 0.183),
        (9.59, 3.78, [26, 33, 50, 57, 61, 66, 76], 0.239),
        (12.42, 2.36, [28, 40, 52, 59, 64, 71], 0.166),
        (14.10, 3.83, [33, 45, 52, 59, 61, 68], 0.129),
    ]
    for i, (at, d, ch, gain) in enumerate(harmony):
        m.chord("strings", at, ch, d, gain, 0.84, 0.027, 0.49)
        m.chord(
            "choir", at + 0.08, [k + 12 for k in ch[-4:-1]], d - 0.18, gain * 0.54, 0.66, 0.04, 0.8
        )
        m.note("piano", at + 0.23, ch[0], 2.02, gain * 1.43, 0.07, 0.58)
    for at, k in [
        (0.41, 73),
        (1.33, 68),
        (2.14, 78),
        (3.22, 76),
        (4.12, 73),
        (5.29, 69),
        (6.58, 71),
        (7.33, 76),
        (8.82, 80),
        (10, 81),
        (10.62, 85),
        (11.43, 83),
        (12.37, 76),
        (13.08, 80),
        (13.92, 71),
        (14.21, 73),
        (15.12, 68),
        (16.02, 69),
    ]:
        m.note("glass", at, k, 2.33, 0.155, 0.247, 0.77)
        m.note("piano", at - 0.018, k - 12, 2.3, 0.122, -0.11, 0.58)
    for i, k in enumerate([52, 59, 64, 71, 76, 80, 83, 88, 93, 97]):
        m.note("celeste", 8.772 + 0.139 * i, k, 1.75, 0.076, -0.54 + i * 0.115, 0.92)
    # Let the passing swell carry the breach up to the high chord.
    m.sweep(6.94, 2.63, 47, 82, 0.089, -0.18, 0.63)
    m.air(7.36, 2.58, 0.036, 0.38, 140, 2129, 0.55)
    for i, k in enumerate([38, 45, 50, 57, 62, 66, 73]):
        m.note("piano", 10 + 0.021 * i, k, 2.67, 0.226, -0.71 + i * 0.184, 0.58)
    m.metallic(10, hz(69), 0.18, 0.25, 3.72)
    m.sweep(9.17, 2.4, 42, 37, 0.29, 0.01, 0.37)
    m.air(8.34, 2.64, 0.043, -0.34, 90, 2957, 0.69)
    for i, k in enumerate([73, 81, 85, 88, 92, 97, 93, 85, 88, 81, 92, 88, 97, 100]):
        m.note("glass", 13.035 + 0.221 * i, k, 1.32, 0.072, -0.45 + i * 0.064, 0.88)
    whale_voice(m, 0.48, 2.78, [219, 204, 246, 321, 303, 291, 246, 173, 132], -0.44, 0.143)
    whale_voice(m, 4.027, 2.81, [116, 98, 126, 167, 179, 165, 151, 119, 105], 0.31, 0.157)
    whale_voice(m, 7.72, 3.87, [116, 146, 161, 185, 228, 283, 302, 303, 272, 223], 0.13, 0.099)
    whale_voice(m, 13.84, 3.84, [368, 281, 255, 216, 205, 220, 222, 184, 130], 0.48, 0.116)
    # Tide and close droplets have different widths in the stereo field.
    t = clock(18)
    for side in [-1, 1]:
        e = 0.74 + 0.33 * sine(t * 1.36 + side) + 0.15 * sine(t * 3.12 - 0.42)
        m.put(
            0,
            (m.noise(t, 60, 316) * 0.016 + m.noise(t, 529, 3700) * 0.0036) * e,
            1,
            side * 0.82,
            0.29,
        )
    for at, d, g, p in [
        (2.14, 1.16, 0.17, -0.39),
        (3.21, 1.73, 0.139, 0.29),
        (4.63, 1.68, 0.165, 0.47),
        (7.349, 2.374, 0.391, -0.24),
        (8.63, 2.15, 0.136, -0.49),
        (9.31, 1.11, 0.095, -0.66),
        (11.732, 2.549, 0.48, 0.59),
        (12.11, 2.48, 0.293, 0.164),
        (12.519, 2.81, 0.22, -0.32),
    ]:
        surf(m, at, d, g, p)
    m.sweep(0.347, 1.81, 1850, 550, 0.035, 0.44)
    return m


def whistle(m, at, d, gain, pan):
    # Three pipes share valve pressure, with a small lag between the voices.
    t = clock(d)
    pressure = 0.91 + 0.091 * smooth(t / 0.143) - 0.057 * smooth((t - d + 0.293) / 0.255)
    y = np.zeros_like(t)
    for i, f in enumerate([391.1, 493.8, 586.6]):
        a = phase(f * (pressure + 0.0022 * sine(25 * t + i)))
        y += (sine(a) + 0.21 * sine(2 * a) + 0.094 * sine(3 * a)) * gate(
            t, 0.088 + 0.03 * i, d, 0.286
        )
    y += m.noise(t, 1241, 4637) * 0.226 * gate(t, 0.069, d, 0.241)
    m.put(at, y, gain, pan, 0.79)
    m.put(at + 0.186, y, gain * 0.238, -pan, 0.34)


def train():
    m = Mix(74812, 1.981, 0.254)
    # An original two-beat lilt. The right hand plays over six inner pulses.
    chords = [
        [31, 43, 50, 59, 62, 66],
        [35, 42, 50, 57, 62, 66],
        [36, 43, 52, 55, 59, 64],
        [38, 45, 54, 57, 62, 64],
        [38, 45, 52, 57, 60, 66],
        [31, 43, 50, 55, 59, 62],
        [28, 40, 47, 55, 59, 64],
        [36, 43, 52, 55, 60, 64],
        [31, 43, 50, 55, 59, 62],
    ]
    for i, c in enumerate(chords):
        a = i * 2
        m.chord(
            "strings", max(0, a - 0.23), c[1:5], 2.74, 0.08 if i < 5 else 0.112, 0.73, 0.042, 0.63
        )
        m.note("piano", a + 0.016, c[0], 1.7, 0.241, -0.23)
        m.note("pluck", a + 1.007, c[2] - 12, 0.94, 0.197, -0.24)
        for j, k in enumerate([1, 3, 4, 2, 5, 4]):
            p = a + j / 3 + 0.047 * m.rng.random()
            m.note("pluck", p, c[k], 0.79, 0.154 if j % 3 == 0 else 0.13, -0.47 + j * 0.194, 0.22)
        for j in [1, 2, 4, 5]:
            m.chord("piano", a + j / 3, c[2:5], 0.53, 0.061, 0.42, 0.012, 0.31)
    melody = [
        (0.11, 71),
        (0.69, 74),
        (1.08, 79),
        (1.7, 78),
        (2.04, 74),
        (2.84, 71),
        (3.32, 69),
        (3.67, 74),
        (4.04, 76),
        (4.69, 79),
        (5.08, 83),
        (5.72, 79),
        (6.056, 78),
        (6.41, 74),
        (6.7, 69),
        (7.02, 74),
        (7.64, 78),
        (8.07, 76),
        (8.37, 74),
        (8.68, 78),
        (9.35, 81),
        (10, 83),
        (10.66, 81),
        (11.01, 79),
        (11.71, 74),
        (12.04, 71),
        (12.38, 76),
        (12.72, 79),
        (13.08, 83),
        (13.61, 79),
        (13.85, 78),
        (14.02, 76),
        (14.72, 74),
        (15.04, 72),
        (15.4, 71),
        (15.71, 69),
        (16.012, 67),
        (16.55, 74),
        (16.916, 79),
    ]
    for i, (at, n) in enumerate(melody):
        m.note("piano", at, n, 1.47, 0.198, 0.19, 0.46)
        m.note("celeste", at + 0.012, n + (12 if n < 75 else 0), 1.29, 0.124, 0.37, 0.47)
        if i % 3 == 0 or at >= 10:
            m.note("flute", at + 0.012, n - 12, 0.61, 0.138, -0.16, 0.45)
    m.metallic(10, hz(67), 0.215, 0.1, 3.64)
    m.metallic(10.047, hz(79), 0.136, -0.26, 2.757)
    for j, k in enumerate([62, 67, 71, 74, 79, 83, 86, 91, 95]):
        m.note("glass", 9.544 + 0.088 * j, k, 1.58, 0.098, -0.51 + 0.126 * j, 0.71)
    for at, d, g, pan in [
        (2.18, 0.764, 0.054, 0.21),
        (2.945, 0.607, 0.039, 0.09),
        (5.38, 1.25, 0.071, -0.1),
        (10.176, 1.54, 0.081, -0.22),
        (14.17, 0.736, 0.042, -0.35),
    ]:
        whistle(m, at, d, g, pan)
    # Four exhaust events per turn of the driving wheel. The odometer
    # follows mileage() in viaduct.mjs, including the gentle acceleration.
    tt = np.linspace(0, 18, 1801)
    dist = 3.36 * tt - 0.31 * sine(0.72 * tt)
    for j, at in enumerate(np.interp(np.arange(0, dist[-1], TAU * 0.745 / 4), dist, tt)):
        gain = 0.63 + 0.37 * smooth(at / 6) - 0.25 * smooth((at - 13) / 5)
        pan = 0.29 - 0.61 * smooth(at / 12)
        m.air(at, 0.246, 0.024 * gain, pan, 173, 1694, 0.127)
        m.air(at + 0.018, 0.166, 0.008 * gain, pan, 1517, 4379, 0.156)
        t = clock(0.127)
        thud = sine(TAU * 127 * t) + 0.39 * sine(TAU * 324 * t) + 0.61 * m.noise(t, 257, 1068)
        thud *= gate(t, 0.003, 0.127, 0.037) * decay(-t * 37)
        m.put(at, thud, 0.056 * gain, pan, 0.33)
        if j % 3 == 1:
            m.put(at + 0.09, thud, 0.034 * gain, pan + 0.15)
        if j % 2 == 1:
            for k in range(3):
                m.metallic(at + k * 0.009, 2660 + 553 * k, 0.019, (-1) ** j * 0.38, 0.181, 0.0, 0.27)
    for at in [1.46, 4.2, 6.76, 8.479, 9.86, 11.24, 12.91, 15.74]:
        m.air(at, 0.983, 0.012, 0.39, 214, 4479, 0.25)
    return m


def quartet():
    """One continuous 24-second arrangement matched to the vertical edit."""
    m = Mix(12272027, 2.48, 0.26, duration=24)
    # Four timbres exchange a single phrase. The pad continues over each cut.
    chords = [
        (0, [38, 50, 57, 61, 66]),
        (2.53, [35, 47, 54, 59, 62]),
        (4.52, [31, 43, 50, 59, 62]),
        (6.511, [33, 45, 52, 59, 64]),
        (8, [33, 45, 52, 57, 61]),
        (10, [38, 50, 57, 62, 66]),
        (11.43, [35, 47, 54, 62, 66]),
        (13.16, [31, 43, 50, 57, 62]),
        (14.52, [33, 45, 52, 61, 64]),
        (15.865, [38, 50, 57, 62, 66]),
        (17.75, [35, 47, 54, 57, 62]),
        (19.72, [31, 43, 50, 59, 66]),
        (21.0, [33, 45, 52, 61, 64]),
        (22, [38, 50, 57, 62, 66]),
    ]
    for i, (at, ch) in enumerate(chords):
        d = (chords[i + 1][0] if i + 1 < len(chords) else 24) - at
        g = 0.079 if at < 6 else 0.14 if at < 10 else 0.125
        m.chord("strings", max(0, at - 0.29), ch[1:], d + 0.827, g, 0.71, 0.031, 0.51)
        m.note("piano", at + 0.01, ch[0], 2.18, 0.29, -0.14, 0.5)
        if 6.51 <= at < 11:
            m.chord("choir", at - 0.16, [k + 12 for k in ch[-3:]], d + 0.58, 0.069, 0.63, 0.02, 0.71)
            continue
        for j in range(round(d * 4)):
            k = ch[[1, 2, 3, 4, 2, 3, 1, 2][j % 8]]
            ins = "koto" if 2.51 <= at < 4 or 11.4 <= at < 13 else "pluck"
            m.note(
                ins,
                at + 0.246 * j,
                k,
                0.696,
                0.104 if j % 2 == 0 else 0.069,
                0.44 * sine(j * 1.79),
                0.32,
            )
    tune = [
        (0.12, 74),
        (0.61, 81),
        (1.25, 76),
        (1.51, 78),
        (2.04, 73),
        (2.56, 71),
        (3.01, 74),
        (3.26, 78),
        (3.74, 76),
        (4.08, 71),
        (4.54, 74),
        (5.06, 79),
        (5.31, 78),
        (5.65, 74),
        (6.04, 71),
        (6.51, 69),
        (7.13, 64),
        (7.56, 71),
        (8.32, 69),
        (8.68, 73),
        (9.21, 76),
        (10, 78),
        (10.57, 81),
        (10.96, 85),
        (11.46, 83),
        (11.85, 78),
        (12.18, 76),
        (12.55, 74),
        (12.82, 71),
        (13.16, 74),
        (13.77, 79),
        (14.06, 83),
        (14.56, 81),
        (14.93, 76),
        (15.343, 73),
        (15.91, 74),
        (16.36, 81),
        (16.84, 78),
        (17.12, 76),
        (17.53, 73),
        (17.84, 71),
        (18.35, 74),
        (18.66, 78),
        (19.16, 81),
        (19.72, 83),
        (20.19, 79),
        (20.54, 74),
        (21.03, 76),
        (21.42, 73),
        (21.67, 69),
        (22.03, 74),
        (22.52, 81),
        (22.91, 86),
    ]
    for i, (a, k) in enumerate(tune):
        if 2.55 < a < 4.5 or 11.4 < a < 13.15:
            instrument = "flute"
        elif 6.5 < a < 11.4:
            instrument = "glass"
        else:
            instrument = "piano"
        d = (tune[i + 1][0] if i + 1 < len(tune) else 24) - a
        m.note(
            instrument,
            a,
            k,
            min(0.79, d + 0.08) if instrument == "flute" else 1.74,
            0.25 if instrument != "glass" else 0.169,
            0.12,
            0.57,
        )
        if i % 3 == 1 or 10 <= a < 17:
            m.note("celeste", a + 0.016, k + 12, 1.398, 0.067, -0.31, 0.57)
    m.air(0.22, 0.72, 0.058, -0.18, 340, 4410, 0.59)
    m.metallic(0.655, hz(86), 0.107, 0.31, 0.742)
    m.metallic(0.738, hz(74), 0.108, -0.05, 1.85)
    fireworks(m, 1.26, -0.41, 0.421)
    for i, a in enumerate((2.56, 4.54, 6.48, 11.414, 13.146, 15.833, 19.71)):
        side = 0.43 * (-1) ** i
        m.air(a - 0.26, 0.521, 0.068, side, 330, 3742, 0.487)
        m.sweep(a - 0.24, 0.386, 534, 1761, 0.023, -side, 0.61)
        m.metallic(a + 0.039, hz([71, 79, 81, 83, 79, 78, 86][i]), 0.076, -side, 1.06)
    for at in [
        2.56,
        2.861,
        3.276,
        3.559,
        4.282,
        11.514,
        11.583,
        11.657,
        11.773,
        12.383,
        12.687,
        13.12,
        19.73,
        22.016,
    ]:
        big = at in [3.276, 11.773, 19.73, 22.016]
        drum(m, at, 0.64 if big else 0.28, 79 if big else 126, 0.146, not big)
        if big:
            plates(m, at + 0.005, 0.138, 0.26, 0.79)
    whistle(m, 5.531, 0.89, 0.053, 0.1)
    whistle(m, 14.818, 0.87, 0.057, -0.37)
    for base in [4.585, 13.236]:
        for j in range(6):
            m.air(base + 0.337 * j, 0.212, 0.028, -0.26, 168, 1340, 0.18)
    m.air(6.211, 5.452, 0.022, 0.38, 48, 336, 0.46)
    whale_voice(
        m, 6.446, 4.58, [99, 110, 145, 183, 178, 220, 244, 286, 277, 212, 182], -0.114, 0.114
    )
    surf(m, 7.388, 2.41, 0.27, -0.36)
    surf(m, 8.774, 1.81, 0.124, 0.21)
    m.sweep(6.917, 2.71, 42, 76, 0.081, 0.14, 0.56)
    for i, k in enumerate([57, 61, 64, 69, 73, 76, 81, 85, 90]):
        m.note("glass", 9.411 + 0.079 * i, k, 1.51, 0.103, -0.48 + i * 0.12, 0.58)
    m.metallic(10, hz(62), 0.26, -0.17, 3.24)
    m.metallic(10.018, hz(78), 0.127, 0.21, 1.87)
    m.sweep(9.435, 1.498, 61, 37, 0.24, 0.01)
    for at, x, _, s, _, _ in marks("sparks", "shells"):
        if 10 <= at <= 13.88:
            fireworks(m, at + 5.938, (x - 543) / 725, s / 410)
    for j, k in enumerate([62, 69, 74, 78, 81, 86, 90]):
        m.note("glass", 21.851 + 0.162 * j, k, 1.37, 0.092, -0.24 + 0.088 * j, 0.76)
    return m


if __name__ == "__main__":
    scenes = dict(rabbit=rabbit, lion=lion, whale=whale, train=train, quartet=quartet)
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("scenes", choices=tuple(scenes), nargs="+")
    ap.add_argument("--out", type=Path, default=HERE / "build/delivery")
    opts = ap.parse_args()
    for name in opts.scenes:
        scenes[name]().bounce(opts.out / "sound" / f"{name}.wav")
