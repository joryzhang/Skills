"""Check the downloadable versions, including timing and offline user controls."""
import argparse
import base64
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import zipfile

from playwright.sync_api import sync_playwright

from package import SOURCES

HERE = Path(__file__).resolve().parent


def inspect(path, size, fps, count, sound):
    probe = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_streams", "-of", "json", str(path)
    ])
    streams = json.loads(probe)["streams"]
    pictures = [s for s in streams if s["codec_type"] == "video"]
    tracks = [s for s in streams if s["codec_type"] == "audio"]
    assert len(pictures) == 1 and len(tracks) == int(sound), path
    stream = pictures[0]
    assert (stream["width"], stream["height"]) == size, path
    assert stream["codec_name"] == "h264" and stream["pix_fmt"] == "yuv420p"
    assert stream["color_range"] == "tv" and stream["color_space"] == "bt709", path
    assert stream["avg_frame_rate"] == f"{fps}/1"
    assert int(stream["nb_frames"]) == count
    for track in streams:
        assert abs(float(track["start_time"])) < 0.001
        assert abs(float(track["duration"]) - count / fps) < 0.002
    if sound:
        assert tracks[0]["sample_rate"] == "48000" and tracks[0]["channels"] == 2
    print(f"OK {path.name} {size} {count} frames", flush=True)


def inspect_bundle(folder, scratch):
    with zipfile.ZipFile(folder / "bunny-blessing.zip") as bundle:
        assert bundle.testzip() is None
        assert bundle.read("cover.jpg") == (HERE / "cover.jpg").read_bytes()
        assert bundle.read("使用说明.md") == (HERE / "README.md").read_bytes()
        for page in ("rabbit.html", "canvas.html"):
            assert bundle.read(page) == (folder / page).read_bytes()
        assert bundle.read("loop.html") == (HERE / "loop.template.html").read_bytes()
        for item in ("loop.html", "cover.jpg"):
            (scratch / item).write_bytes(bundle.read(item))
        assert {f for f in bundle.namelist() if f.startswith("source/")} == {"source/" + s for s in SOURCES}
        for item in SOURCES:
            assert bundle.read("source/" + item) == (HERE / item).read_bytes(), item
        for film, frames in (("opening", 960), ("inside", 880), ("loop", 960)):
            name = film + ".mp4"
            inspect(folder / name, (1080, 1440), 60, frames, film != "loop")
            (scratch / name).write_bytes(bundle.read(name))
            inspect(scratch / name, (960, 1280), 30, frames // 2, film != "loop")
        inspect(folder / "mobile.mp4", (720, 960), 30, 480, True)
        for filename, clip in [("loop.html", scratch / "loop.mp4"), ("rabbit.html", folder / "mobile.mp4")]:
            player = (folder / filename).read_text()
            video = re.search('src="data:video/mp4;base64,([^"]+)"', player)
            assert video and base64.b64decode(video.group(1), validate=True) == clip.read_bytes()


def browser_checks(folder, scratch):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        errors = []
        for page_name in ("loop", "rabbit"):
            source = (folder / (page_name + ".html")).read_text()
            for mobile in (True, False):
                w, h = (390, 844) if mobile else (1366, 768)
                page = browser.new_page(offline=True, viewport={"width": w, "height": h},
                                        has_touch=mobile, is_mobile=mobile,
                                        reduced_motion="no-preference" if mobile else "reduce")
                page.set_default_timeout(45000)
                page.on("pageerror", lambda e: errors.append(str(e)))
                page.on("request", lambda r: errors.append(r.url[:100]) if r.url.startswith("http") else None)
                page.set_content(source)
                page.wait_for_function('document.querySelector("video").readyState >= 2')
                assert page.evaluate('document.body.scrollHeight <= innerHeight+1')
                video = page.locator("video")
                if page_name == "loop":
                    assert video.evaluate("v=>v.muted && v.loop")
                    if not mobile:
                        assert video.evaluate("v=>v.paused")
                        page.keyboard.press("Space")
                    page.wait_for_function("v.currentTime>.18")
                    video.click()
                    page.wait_for_function("v.paused")
                    page.evaluate("v.currentTime=15.77")
                    page.wait_for_function("!v.seeking")
                    if mobile:
                        video.tap()
                    else:
                        page.keyboard.press("Enter")
                    page.wait_for_function("v.currentTime<1 && !v.paused")
                else:
                    assert video.evaluate("v=>!v.muted && v.paused")
                    if mobile:
                        page.locator("#action").tap()
                    else:
                        page.keyboard.press("Enter")
                    page.wait_for_selector("[data-state=playing]")
                    page.locator("#sound").click()
                    page.wait_for_function("film.muted")
                    page.locator("#action").click()
                    page.wait_for_selector("[data-state=paused]")
                    page.evaluate("film.currentTime=15.22")
                    page.keyboard.press("Space")
                    page.wait_for_selector("[data-state=ended]")
                    assert page.evaluate("""() => {
                        const a = film.getBoundingClientRect(), b = sound.getBoundingClientRect()
                        return b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight
                            && (b.left >= a.right || b.right < a.left + .75 * a.width || b.bottom <= a.top)
                    }"""), "Sound button clips the title or leaves the viewport"
                    page.locator("#action").click()
                    page.wait_for_function("film.currentTime<1 && !film.paused")
                assert not errors, errors
                page.close()
                print("OK offline", page_name, w, flush=True)
        # Resolve the extracted files in memory so this also works in browsers
        # that block file: URLs. The page has no access to the network.
        page = browser.new_page(offline=True)
        page.on("pageerror", lambda e: errors.append(str(e)))
        root = "http://localhost/bundle/"
        files = {root + name: scratch / name for name in ("loop.html", "loop.mp4", "cover.jpg")}

        def respond(route):
            asset = files.get(route.request.url)
            if asset is None:
                errors.append(route.request.url[:100])
                route.abort()
            else:
                route.fulfill(path=asset)

        page.route("**/*", respond)
        page.goto(root + "loop.html")
        page.wait_for_function("v.currentTime>.18")
        assert page.evaluate("v.loop && v.muted && v.videoWidth === 960 && v.videoHeight === 1280")
        assert not errors, errors
        print("OK extracted loop player", flush=True)
        browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path, default=HERE / "build/film", nargs="?")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        inspect_bundle(args.folder, Path(tmp))
        browser_checks(args.folder, Path(tmp))
