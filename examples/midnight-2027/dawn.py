"""Render the independent morning greeting, including both aspect ratios."""

from pathlib import Path
import argparse
import subprocess as sp

from first_light import sunrise
from render import encode, HERE


def draw(out, cache):
    sp.run(
        [
            "node",
            "--expose-gc",
            str(HERE / "morning.mjs"),
            "--test",
            "--out",
            str(out),
            "--cache",
            str(cache),
        ],
        check=True,
    )
    return cache / (cache / "morning-frames.txt").read_text()


def export(out, folder):
    assert all((folder / f"{i:04}.jpg").exists() for i in range(540))
    encode("spring", folder, 30, out, portrait=True)
    encode("spring", folder, 30, out, crop=True)
    sp.run(["node", str(HERE / "spring-player.cjs"), str(out)], check=True)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out", type=Path, default=HERE / "build/delivery")
    ap.add_argument("--cache", type=Path, default=HERE / "build/frames")
    ap.add_argument("--from-frames", type=Path, help="Use a complete 540-frame portrait render")
    args = ap.parse_args()
    output = args.out.resolve()
    if not args.from_frames or not (output / "sound/spring.wav").exists():
        sunrise().bounce(output / "sound/spring.wav")
    frames = args.from_frames or draw(output, args.cache.resolve())
    export(output, frames)
