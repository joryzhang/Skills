"""Capture the live 3D set in a local browser. The keyed poses are seekable."""
import argparse
import base64
import hashlib
from pathlib import Path
import shutil
import subprocess
import tempfile
import time

from playwright.sync_api import sync_playwright

from bake_score import bake

HERE = Path(__file__).resolve().parent
FPS, WIDTH, SECONDS = 60, 1080, 16
START = 80  # First frame without a clasp or flap.


def ffmpeg(*args):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *map(str, args)], check=True)


def reuse(source, dest):
    try:
        dest.hardlink_to(source)
    except OSError:
        shutil.copyfile(source, dest)


def capture(output, work, markup):
    script = markup.replace("<script>", f"<script>window.renderWidth={WIDTH};", 1)
    errors = []
    normal, loop = work / "story", work / "loop"
    normal.mkdir(exist_ok=True)
    loop.mkdir(exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=shutil.which("chromium"), args=["--enable-unsafe-swiftshader"]
        )
        page = browser.new_page(offline=True)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.set_content(script)
        page.wait_for_function("!!window.stage")
        export = """([t,loop]) => {
          if (loop) window.stage.loop(t);
          else window.stage.draw(t);
          return document.querySelector("canvas").toDataURL("image/jpeg",.985).split(",")[1]
        }"""
        start = time.monotonic()
        for frame in range(SECONDS * FPS):
            for directory in (normal, loop):
                dest = directory / f"{frame:04}.jpg"
                if dest.exists():
                    continue
                # Both cuts use identical poses and lighting between these cues.
                if directory == loop and START <= frame <= int(12.22 * FPS):
                    reuse(normal / dest.name, dest)
                    continue
                raw = page.evaluate(export, [frame / FPS, directory == loop])
                if errors:
                    raise RuntimeError(errors[0])
                photo = base64.b64decode(raw, validate=True)
                temp = dest.with_suffix(".part")
                temp.write_bytes(photo)
                temp.replace(dest)
            if frame % FPS == 0:
                print(f"{frame}/{SECONDS * FPS}  {time.monotonic() - start:.1f}s", flush=True)
        shutil.copyfile(normal / "0000.jpg", output / "poster.jpg")
        browser.close()


def previews(work, output):
    # Sample the source frames so both animations start on the exact cover.
    palette = ("[0:v]scale=246:328:flags=lanczos,split[x][y];"
               "[x]palettegen=max_colors=256:reserve_transparent=0[p];"
               "[y][p]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle")
    for rate, name, options in [
        (12, "preview.gif", ["-filter_complex", palette]),
        (20, "preview.webp", ["-vf", "scale=396:528:flags=lanczos", "-c:v", "libwebp_anim",
                              "-q:v", 80, "-compression_level", 3]),
    ]:
        with tempfile.TemporaryDirectory(dir=work) as tmp:
            for i in range(rate * SECONDS):
                frame = i * FPS // rate
                reuse(work / "loop" / f"{frame:04}.jpg", Path(tmp) / f"{i:04}.jpg")
            ffmpeg("-threads", 2, "-filter_threads", 1, "-filter_complex_threads", 1,
                   "-framerate", rate, "-i", Path(tmp) / "%04d.jpg", *options, "-loop", 0, output / name)


def render(output, cache, make_previews=False):
    output.mkdir(exist_ok=True, parents=True)
    for name in ("cover.jpg", "original.png"):
        shutil.copyfile(HERE / name, output / ("cover.png" if name == "original.png" else name))
    canvas = HERE / "build/canvas.html"
    shutil.copyfile(canvas, output / "canvas.html")
    markup = canvas.read_text()
    key = hashlib.sha256((markup + str((FPS, WIDTH, SECONDS))).encode()).hexdigest()[:16]
    work = cache / key
    work.mkdir(exist_ok=True, parents=True)
    bake(work / "score.wav")
    capture(output, work, markup)
    # The canvas JPEGs have full-range BT.601 coefficients. Convert the samples
    # as well as signalling limited-range HD video to mobile decoders.
    convert = ["-vf", "colorspace=ispace=bt470bg:irange=pc:iprimaries=bt709:itrc=bt709:"
               "all=bt709:range=tv:format=yuv420p:fast=1"]
    video = ["-c:v", "libx264", "-preset", "fast", "-threads", "3", "-pix_fmt", "yuv420p",
             "-color_range", "tv", "-colorspace", "bt709", "-color_trc", "bt709",
             "-color_primaries", "bt709", "-movflags", "+faststart"]
    sound = ["-c:a", "aac", "-b:a", "160k"]
    ffmpeg("-framerate", FPS, "-i", work / "story/%04d.jpg", "-i", work / "score.wav",
           *convert, *video, *sound, "-crf", 17, output / "opening.mp4")
    ffmpeg("-framerate", FPS, "-start_number", START, "-i", work / "story/%04d.jpg",
           "-ss", START / FPS, "-i", work / "score.wav", "-af", "afade=t=in:d=0.12",
           *convert, *video, *sound, "-crf", 17, output / "inside.mp4")
    ffmpeg("-framerate", FPS, "-i", work / "loop/%04d.jpg", "-an", *convert, *video, "-crf", 17,
           output / "loop.mp4")
    ffmpeg("-i", output / "opening.mp4", "-vf", "fps=30,scale=720:960:flags=lanczos",
           *video, "-c:a", "copy", "-crf", 19, "-maxrate", "3800k", "-bufsize", "6M",
           output / "mobile.mp4")
    if make_previews:
        previews(work, output)
    print("Finished", output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, default=HERE / "build/film", nargs="?")
    parser.add_argument("--cache", type=Path, help="Optional frame directory for resumable renders")
    parser.add_argument("--previews", action="store_true", help="Also make real-time GIF and WebP loops")
    opt = parser.parse_args()
    if opt.cache:
        render(opt.output.resolve(), opt.cache.resolve(), opt.previews)
    else:
        with tempfile.TemporaryDirectory() as tmp:
            render(opt.output.resolve(), Path(tmp), opt.previews)
