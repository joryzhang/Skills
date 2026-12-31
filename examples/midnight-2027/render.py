"""Capture the same time-addressable WebGL sets as the offline live canvases."""

import argparse
import base64
import hashlib
import json
from pathlib import Path
import shutil
import subprocess as sp
import time

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
NAMES = ("rabbit", "lion", "whale", "train")
DURATION = 18


def draw(scene, size, fps, cache, samples=None, test=False):
    sp.run(["node", "build.cjs", scene], cwd=HERE, check=True)
    markup = (HERE / "build" / (scene + ".html")).read_text()
    markup = markup.replace("<script>", f"<script>window.renderWidth={size};", 1)
    key = hashlib.sha256((markup + str(fps)).encode()).hexdigest()[:14]
    folder = cache / (scene + "-" + key) if samples is None else cache / scene
    folder.mkdir(exist_ok=True, parents=True)
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader", "--disable-gpu-watchdog"],
        )
        page = browser.new_page(offline=True)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on(
            "request", lambda r: errors.append(r.url[:100]) if r.url.startswith("http") else None
        )
        page.set_content(markup, timeout=90000)
        page.wait_for_function("!!window.stage || !!window.renderError", timeout=90000)
        assert not errors, errors[:1]

        def picture(t):
            data, info = page.evaluate(
                """t=>{
                const state=stage.draw(t)
                return [document.querySelector("canvas").toDataURL("image/jpeg",.985).split(",")[1],state]
            }""",
                t,
            )
            if errors:
                raise RuntimeError(errors[0])
            return base64.b64decode(data, validate=True), info

        if test:
            grab = {
                t: hashlib.sha256(picture(t)[0]).digest()
                for t in (0, 0.7, 2.3, 7.3, 8.6, 9.1, 10.3, 16.1, 18)
            }
            assert len(set(grab.values())) == len(grab), scene
            for t in reversed(grab):
                assert hashlib.sha256(picture(t)[0]).digest() == grab[t], (scene, t)
            print("Seek, distinct poses and offline test OK", scene, flush=True)
        t0 = time.monotonic()
        n = 0
        times = [i / fps for i in range(fps * DURATION)] if samples is None else samples
        for j, t in enumerate(times):
            target = folder / f"{j:04}.jpg"
            if samples is None and target.exists():
                continue
            data, info = picture(t)
            tmp = target.with_suffix(".part")
            tmp.write_bytes(data)
            tmp.replace(target)
            n += 1
            if samples is not None:
                print(j, t, json.dumps(info or {})[:185], flush=True)
            elif j % fps == 0:
                print(f"{scene} {j}/{len(times)} ({time.monotonic() - t0:.1f}s)", flush=True)
        print(f"{n} frames in {time.monotonic() - t0:.2f}s at {folder}", flush=True)
        browser.close()
    return folder


def encode(scene, frames, fps, output, *, portrait=False, crop=False):
    target = output / ("vertical" if portrait else "films") / (scene + ".mp4")
    target.parent.mkdir(exist_ok=True, parents=True)
    score = output / "sound" / (scene + ".wav")
    filters = "crop=1080:1440:0:240," if crop else ""
    filters += (
        "colorspace=ispace=bt470bg:irange=pc:iprimaries=bt709:itrc=bt709:"
        "all=bt709:range=tv:format=yuv420p:fast=1"
    )
    sp.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-framerate",
            str(fps),
            "-i",
            str(frames / "%04d.jpg"),
            "-i",
            str(score),
            "-vf",
            filters,
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-threads",
            "3",
            "-preset",
            "fast",
            "-crf",
            "17",
            "-color_range",
            "tv",
            "-colorspace",
            "bt709",
            "-color_trc",
            "bt709",
            "-color_primaries",
            "bt709",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-movflags",
            "+faststart",
            str(target),
        ],
        check=True,
    )
    print("Exported", target, flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("scenes", choices=NAMES, nargs="+")
    parser.add_argument("--cache", type=Path, default=HERE / "build/frames")
    parser.add_argument("--out", type=Path, default=HERE / "build/delivery")
    parser.add_argument("--width", type=int, default=1080)
    parser.add_argument("--fps", type=int, default=60)
    parser.add_argument("--samples", nargs="+", type=float)
    parser.add_argument("--test", action="store_true")
    parser.add_argument("--frames-only", action="store_true")
    args = parser.parse_args()
    if args.width % 6:
        parser.error("Use a multiple of six for 4:2:0")
    for name in args.scenes:
        found = draw(name, args.width, args.fps, args.cache.resolve(), args.samples, args.test)
        if not args.frames_only and args.samples is None:
            encode(name, found, args.fps, args.out.resolve())
