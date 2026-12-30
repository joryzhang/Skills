"""Bake the same seekable WebGL scene as the player in an offline browser."""
import argparse
import base64
from pathlib import Path
import shutil
import subprocess
import tempfile
import time

from playwright.sync_api import sync_playwright

from bake_score import bake

HERE = Path(__file__).resolve().parent
FPS = 30
WIDTH = 960
SECONDS = 16


def ffmpeg(*args):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *map(str, args)], check=True)


def capture(output, folder):
    markup = (HERE / "build/canvas.html").read_text()
    markup = markup.replace("<script>", f"<script>window.renderWidth={WIDTH};", 1)
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=shutil.which("chromium"), args=["--enable-unsafe-swiftshader"]
        )
        page = browser.new_page(offline=True)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.set_content(markup)
        page.wait_for_function("!!window.stage")
        export = """t => {
          window.stage.draw(t);
          return document.querySelector("canvas").toDataURL("image/jpeg",.985).split(",")[1]
        }"""
        start = time.monotonic()
        for frame in range(SECONDS * FPS):
            raw = page.evaluate(export, frame / FPS)
            if errors:
                raise RuntimeError(errors[0])
            photo = base64.b64decode(raw, validate=True)
            (folder / f"{frame:04}.jpg").write_bytes(photo)
            if frame == 0:
                (output / "poster.jpg").write_bytes(photo)
            if frame % FPS == 0:
                print(f"{frame}/{SECONDS * FPS}  {time.monotonic() - start:.1f}s", flush=True)
        browser.close()


def render(output):
    output.mkdir(exist_ok=True, parents=True)
    shutil.copyfile(HERE / "cover.jpg", output / "cover.jpg")
    shutil.copyfile(HERE / "build/canvas.html", output / "canvas.html")
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        bake(work / "score.wav")
        capture(output, work)
        video = ["-c:v", "libx264", "-preset", "fast", "-threads", "3", "-pix_fmt", "yuv420p",
                 "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart"]
        ffmpeg("-framerate", FPS, "-i", work / "%04d.jpg", "-i", work / "score.wav",
               *video, "-crf", 16, output / "opening.mp4")
        ffmpeg("-framerate", FPS, "-start_number", 40, "-i", work / "%04d.jpg",
               "-ss", 40 / FPS, "-i", work / "score.wav", "-af", "afade=t=in:d=0.12",
               *video, "-crf", 17, output / "inside.mp4")
        ffmpeg("-i", output / "opening.mp4", "-vf", "scale=720:960:flags=lanczos",
               *video, "-crf", 20, output / "mobile.mp4")
    print("Finished", output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, default=HERE / "build/film", nargs="?")
    render(parser.parse_args().output.resolve())
