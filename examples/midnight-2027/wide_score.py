"""Six 13-second mixes at 48 kHz for the 2:1 gate. No sound from the reference."""

import argparse
from pathlib import Path

from instruments import RATE, Mix, clock, hz, sine, smooth
from score import rabbit, lion, train, whale, fireworks, drum, plates, whistle, whale_voice, surf
from first_light import sunrise

BASE = dict(rabbit=rabbit, lion=lion, whale=whale, train=train, spring=sunrise)


def recut(name):
    # Match the same 3.000..16.000-second interval used for picture. Retain
    # both dry and send buses and score the new resolution before mixdown.
    cue = BASE[name]()
    m = Mix(1227998, cue.tail, cue.room, duration=13)
    t = clock(13)
    at, bass, chord, ins = {
        "rabbit": (11.97, 38, [50, 57, 62, 66, 74], "piano"),
        "lion": (12.09, 38, [50, 57, 62, 66, 74], "koto"),
        "whale": (11.92, 33, [45, 52, 59, 61, 69], "glass"),
        "train": (12.015, 31, [43, 50, 55, 59, 67], "celeste"),
        "spring": (12.033, 38, [50, 57, 62, 66, 74], "koto"),
    }[name]
    k = (smooth(t / 0.173) * (1 - 0.96 * smooth((t - at + 0.17) / 0.38)))[:, None]
    m.mix[:] = k * cue.mix[3 * RATE : 16 * RATE]
    m.send[:] = k * cue.send[3 * RATE : 16 * RATE]
    # The opening draws in from a live, moving scene.
    m.air(-0.125, 0.69, 0.022, -0.22, 133, 965, 0.26)
    m.note("piano", at, bass, 1.1, 0.24, -0.18, 0.47)
    m.chord(ins, at, chord, 1.2, 0.151, 0.47, 0.018, 0.47)
    m.note("glass", at + 0.091, chord[-1] + 12, 1.03, 0.115, 0.28, 0.71)
    if name == "lion":
        drum(m, at, 0.51, 79, 0.03)
        plates(m, at + 0.018, 0.105, 0.13, 0.69)
    if name == "rabbit":
        fireworks(m, 12.68, 0.31, 0.129)
    if name == "whale":
        m.chord("choir", at - 0.17, chord[1:], 1.28, 0.067, 0.59, 0.012, 0.74)
        m.air(at - 0.3, 1.26, 0.019, -0.33, 360, 2473, 0.48)
    if name == "train":
        for i in range(3):
            m.air(at + 0.31 * i, 0.24, 0.021, -0.2, 112, 1098, 0.16)
        m.metallic(at + 0.046, hz(79), 0.072, 0.23, 0.93)
    if name == "spring":
        m.note("flute", at + 0.012, 74, 0.934, 0.162, -0.23, 0.53, -1)
        m.air(at - 0.085, 0.58, 0.037, 0.22, 142, 527, 0.25)
    return m


def overture():
    """First light. Each cut shares a ringing tail with the next environment."""
    m = Mix(192714, tail=1.84, room=0.237, duration=13)
    changes = [
        (0, [38, 50, 57, 62, 66]),
        (44 / 30, [35, 47, 54, 59, 62]),
        (82 / 30, [31, 43, 50, 57, 62]),
        (3.8, [33, 45, 52, 57, 62]),
        (5.87, [33, 45, 52, 59, 61]),
        (7, [38, 50, 54, 62, 69]),
        (8.35, [31, 43, 50, 59, 62]),
        (275 / 30, [35, 47, 54, 59, 62]),
        (314 / 30, [33, 45, 52, 57, 61]),
        (11.61, [38, 50, 57, 62, 66]),
    ]
    for i, (start, ch) in enumerate(changes):
        end = changes[i + 1][0] if i + 1 < len(changes) else 13
        span = end - start
        g = 0.104 if i not in [3, 4, 9] else 0.079
        m.note("piano", start, ch[0], 1.76, 0.289, -0.16, 0.42)
        m.chord("strings", start - 0.24, ch[1:], span + 0.674, g, 0.77, 0.022, 0.73)
        if i in [3, 4, 5, 6]:
            m.chord(
                "choir",
                start - 0.14,
                [k + 12 for k in ch[1:4]],
                span + 0.445,
                0.064,
                0.58,
                0.03,
                0.7,
            )
        if i in [3, 4]:
            continue
        for j in range(round(span * 5)):
            pitch = ch[[1, 2, 4, 3, 1, 2, 3, 4][j % 8]]
            m.note(
                "koto" if i in [1, 8, 9] else "pluck",
                start + 0.199 * j,
                pitch,
                0.527,
                0.099 if j % 3 == 0 else 0.064,
                0.53 * sine(j * 1.38),
                0.34,
            )
    # The celeste leaves the sea open for a breath of flute.
    # Its rising answer reaches the surface with the whale.
    for at, k, d in [
        (0.09, 78, 0.69),
        (0.44, 81, 0.62),
        (0.81, 76, 0.52),
        (1.14, 74, 0.63),
        (1.46, 71, 0.72),
        (1.94, 74, 0.62),
        (2.24, 78, 0.46),
        (2.58, 76, 0.56),
        (2.74, 74, 0.44),
        (3.11, 71, 0.56),
        (3.45, 69, 0.57),
        (3.82, 66, 0.72),
        (7, 78, 1.02),
        (7.66, 81, 0.89),
        (8.04, 85, 0.86),
        (8.38, 83, 0.84),
        (9.19, 78, 0.59),
        (9.59, 74, 0.45),
        (9.93, 71, 0.66),
        (10.49, 69, 0.65),
        (10.94, 76, 0.59),
        (11.25, 73, 0.43),
        (11.62, 74, 1.4),
    ]:
        m.note("flute" if at > 9 else "celeste", at, k, d, 0.155, 0.075, 0.46)
        m.note("piano", at + 0.012, k - 12, d + 0.14, 0.109, -0.18, 0.48)
        if at in (0.44, 1.46, 7, 9.19, 11.62):
            m.note("glass", at + 0.037, k + 12, d + 0.6, 0.089, 0.21, 0.7)
    fireworks(m, 0.44, -0.42, 0.51)
    fireworks(m, 9.4, 0.037, 0.71)
    fireworks(m, 9.66, -0.57, 0.49)
    for t in (1.43, 1.66, 1.82, 2.16, 2.54, 2.709):
        large = t in [1.43, 2.16, 2.709]
        drum(m, t, 0.55 if large else 0.241, 86 if large else 136, 0.061, not large)
    plates(m, 2.16, 0.117, 0.14, 0.61)
    whistle(m, 2.676, 0.856, 0.064, -0.23)
    for i in range(5):
        m.air(2.72 + 0.295 * i, 0.245, 0.046, -0.41, 0.86 * 120, 1422, 0.263)
    m.air(3.469, 5.86, 0.018, -0.23, 62, 1098, 0.27)
    whale_voice(
        m, 3.716, 4.559, [110, 131, 168, 143, 182, 209, 247, 264, 283, 243, 197], -0.11, 0.107
    )
    surf(m, 4.39, 2.53, 0.325, -0.31)
    surf(m, 5.916, 1.21, 0.115, -0.5)
    surf(m, 8.713, 1.32, 0.28, 0.38)
    m.sweep(3.98, 2.51, 45, 80, 0.089, -0.17, 0.59)
    for start, pitch, length, bend in [
        (4.23, 69, 0.88, 1),
        (5.065, 71, 0.34, 0),
        (5.37, 74, 0.43, 0),
        (5.772, 73, 0.92, -1),
    ]:
        m.note("flute", start, pitch, length, 0.124, -0.16, 0.64, bend)
    for i, pitch in enumerate((54, 57, 61, 64, 69, 73, 76, 81, 85, 90)):
        m.note("glass", 6.37 + 0.074 * i, pitch, 1.55, 0.094, -0.53 + i * 0.12, 0.51)
    m.metallic(7, hz(62), 0.269, -0.156, 2.69)
    m.metallic(7.02, hz(78), 0.124, 0.29, 1.97)
    m.sweep(6.465, 1.451, 65, 36, 0.24, 0.03)
    for i, at in enumerate((44 / 30, 82 / 30, 114 / 30, 275 / 30, 314 / 30)):
        m.air(at - 0.295, 0.632, 0.056, 0.48 * (-1) ** i, 234, 4294, 0.507)
    for at in (10.587, 11.428, 12.63):
        m.air(at - 0.18, 0.516, 0.048, 0.25, 71, 471, 0.255)
        m.air(at - 0.083, 0.292, 0.031, 0.36, 486, 2601, 0.35)
    for i, k in enumerate([74, 78, 81, 86]):
        m.note("glass", 11.607 + i * 0.103, k, 1.233, 0.097, 0.43 - i * 0.2, 0.72)
    return m


def score(name, out):
    dest = out / "scope-sound" / (name + ".wav")
    mix = overture() if name == "overture" else recut(name)
    mix.bounce(dest)
    return dest


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("scenes", nargs="+", choices=[*BASE, "overture"])
    parser.add_argument(
        "--out", type=Path, default=Path(__file__).resolve().parent / "build/delivery"
    )
    args = parser.parse_args()
    for key in args.scenes:
        score(key, args.out)
