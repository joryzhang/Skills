"""Verify timing, motion, audio, local controls and the bytes inside each distribution."""

import argparse
from pathlib import Path
import base64
import json
import mimetypes
import re
import shutil
import subprocess as sp
import zipfile

import numpy as np
from playwright.sync_api import sync_playwright
from delivery import HERE, NAMES, TITLES


def film(path, width, height, fps, seconds, decode=True, comparison_filter=None):
    meta = json.loads(
        sp.check_output(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_streams",
                "-show_packets",
                "-show_entries",
                "packet=stream_index,pts_time",
                "-of",
                "json",
                str(path),
            ]
        )
    )
    v, a = meta["streams"]
    assert v["codec_name"] == "h264" and v["pix_fmt"] == "yuv420p"
    assert v["color_range"] == "tv" and v["color_space"] == "bt709"
    assert (v["width"], v["height"]) == (width, height), path
    assert v["avg_frame_rate"] == f"{fps}/1"
    assert int(v["nb_frames"]) == fps * seconds
    assert a["codec_name"] == "aac" and a["sample_rate"] == "48000" and a["channels"] == 2
    assert all(abs(float(stream["start_time"])) < 0.00001 for stream in (a, v))
    assert all(abs(float(stream["duration"]) - seconds) < 0.0011 for stream in (a, v)), path
    stamps = sorted(float(p["pts_time"]) for p in meta["packets"] if p["stream_index"] == 0)
    assert len(stamps) == fps * seconds
    assert np.max(np.abs(np.array(stamps) - np.arange(len(stamps)) / fps)) < 0.000001
    print("Timing OK", path.name, width, height, fps, seconds, flush=True)
    if not decode:
        return
    opts = [
        "ffmpeg",
        "-nostdin",
        "-hide_banner",
        "-loglevel",
        "error",
        "-xerror",
        "-threads",
        "2",
        "-i",
        str(path),
        "-filter_threads",
        "1",
    ]
    picture = sp.check_output(
        [
            *opts,
            "-map",
            "0:v:0",
            "-vf",
            comparison_filter or "scale=90:-1:flags=area,format=gray",
            "-pix_fmt",
            "gray",
            "-f",
            "rawvideo",
            "-",
        ]
    )
    frames = np.frombuffer(picture, dtype=np.uint8).reshape(seconds * fps, -1)
    dif = np.abs(np.diff(frames.astype("int16"), axis=0)).mean(axis=1)
    # Every one-second window contains motion, including the quieter final poses.
    assert np.all(frames.std(axis=1) > 8), path
    assert min(dif[j : j + fps - 1].mean() for j in range(0, len(frames), fps)) > 0.009, path
    sound = sp.check_output(
        [*opts, "-map", "0:a:0", "-t", str(seconds), "-ac", "2", "-ar", "48000", "-f", "f32le", "-"]
    )
    x = np.frombuffer(sound, "<f4").reshape(seconds, 48000, 2).astype(np.float64)
    peak = np.max(np.abs(x))
    rms = np.sqrt(np.mean(x * x, axis=(1, 2)))
    stereo = np.sqrt(np.mean((x[..., 0] - x[..., 1]) ** 2))
    assert peak < 1 and np.min(rms) > 0.002 and stereo > 0.003, (path, peak, rms, stereo)
    print(
        f"Motion and stereo OK, peak {20 * np.log10(peak):.1f} dBFS, "
        f"quietest second {20 * np.log10(min(rms)):.1f} dBFS",
        flush=True,
    )
    return frames


def archives(out):
    with zipfile.ZipFile(out / "vertical-2027.zip") as z:
        assert z.testzip() is None
        for name in (*NAMES, "quartet"):
            fn = name + ".mp4"
            assert (out / "vertical" / fn).read_bytes() == z.read(fn), fn
    print("Portrait series OK", flush=True)
    for item in (
        "midnight-2027.zip",
        "midnight-2027-hd.zip",
        "midnight-source.zip",
        "letters-2027.zip",
        "greetings-2027.zip",
        "covers-2027.zip",
        "landscapes.zip",
        "materials-2027.zip",
        "canvas-2027.zip",
    ):
        with zipfile.ZipFile(out / item) as z:
            assert z.testzip() is None, item
            assert len(set(z.namelist())) == len(z.namelist())
            assert not any(Path(p).is_absolute() or ".." in Path(p).parts for p in z.namelist())
            if item in ("midnight-2027.zip", "midnight-2027-hd.zip"):
                hd = item.endswith("-hd.zip")
                assert z.read("index.html") == (out / "index.html").read_bytes()
                for name in (*NAMES, "quartet"):
                    fn = "cards/" + name + ".jpg"
                    assert z.read(fn) == (out / fn).read_bytes()
                for name in NAMES:
                    assert (
                        z.read("covers/" + name + ".jpg")
                        == (HERE / "art" / (name + ".jpg")).read_bytes()
                    )
                    assert (
                        z.read("films/" + name + ".mp4")
                        == (out / ("films" if hd else "phone") / (name + ".mp4")).read_bytes()
                    )
                assert (
                    z.read("quartet.mp4")
                    == (out / ("vertical" if hd else "phone") / "quartet.mp4").read_bytes()
                )
            elif item == "midnight-source.zip":
                for f in z.namelist():
                    assert (HERE / f).read_bytes() == z.read(f), f
            elif item == "greetings-2027.zip":
                for name in (*NAMES, "quartet"):
                    assert z.read(name + ".jpg") == (out / "cards" / (name + ".jpg")).read_bytes()
            elif item == "letters-2027.zip":
                for name in NAMES:
                    assert (
                        z.read(name + ".html") == (out / "letters" / (name + ".html")).read_bytes()
                    )
            elif item == "canvas-2027.zip":
                for name in NAMES:
                    assert z.read(name + ".html") == (out / "canvas" / (name + ".html")).read_bytes()
            elif item in ("materials-2027.zip", "covers-2027.zip"):
                for name in NAMES:
                    for prefix, ext in [("art/", ".png"), ("covers/", ".jpg")]:
                        fn = prefix + name + ext
                        assert z.read(fn) == (out / fn).read_bytes(), fn
                if item == "materials-2027.zip":
                    for name in (*NAMES, "quartet"):
                        fn = "sound/" + name + ".wav"
                        assert z.read(fn) == (out / fn).read_bytes(), fn
            if item in ("landscapes.zip", "materials-2027.zip"):
                for name in NAMES:
                    fn = name + "-world.png"
                    original = out / "spring/world.png" if name == "spring" else HERE / "art" / fn
                    key = "landscapes/" + fn if item == "materials-2027.zip" else fn
                    assert z.read(key) == original.read_bytes(), key
        print("Archive OK", item, flush=True)


def size_of_jpeg(path):
    data = sp.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "stream=codec_name,width,height",
            "-of",
            "json",
            str(path),
        ]
    )
    (stream,) = json.loads(data)["streams"]
    assert stream["codec_name"] == "mjpeg", path
    return stream["width"], stream["height"]


def covers(out, full=True):
    for name in NAMES:
        f = out / "covers" / (name + ".jpg")
        assert f.stat().st_size <= 500000
        assert f.read_bytes() == (HERE / "art" / f.name).read_bytes()
        assert size_of_jpeg(f) == (957, 1278), name
    if full:
        for name in (*NAMES, "quartet"):
            assert size_of_jpeg(out / "cards" / (name + ".jpg")) == (1080, 1920), name
        print("All greeting cards OK", flush=True)
    print("All cover JPEGs OK", flush=True)


def bounds(page):
    w, h, sw, sh = page.evaluate(
        "() => [innerWidth,innerHeight,document.body.scrollWidth,document.body.scrollHeight]"
    )
    assert w + 1 >= sw and h + 1 >= sh, (w, h, sw, sh)
    media = page.locator("#frame").bounding_box()
    assert media and media["x"] > 0 and media["y"] > 0 and media["y"] + media["height"] < h


def check_highlight_layout(page):
    assert page.locator(".date").is_visible()
    assert page.locator(".date").text_content() == "2027"
    assert page.locator("#skip").is_visible()
    assert page.evaluate("""() => {
        const rect = id => document.querySelector(id).getBoundingClientRect();
        const stamp = rect('.stamp'), actions = rect('.actions');
        const note = rect('#hint'), button = rect('#skip');
        return stamp.right + 4 <= actions.left && note.right + 4 <= button.left &&
               button.bottom <= innerHeight + 1 && button.height >= 43 &&
               note.height <= rect('footer').height + 1;
    }""")


def preload(page):
    page.wait_for_function(
        """() => document.getElementById('poster').naturalWidth>0
      && document.getElementById('movie').readyState>=2""",
        timeout=90000,
    )
    page.evaluate("document.fonts.ready")


def download(page, path, name):
    with page.expect_download(timeout=20000) as saved:
        page.locator("#save").click()
    file = saved.value
    assert file.suggested_filename == TITLES[name][0] + path.suffix
    assert file.path().read_bytes() == path.read_bytes(), path
    file.delete()


def run_movie(page, name, seek=True, high=False, downloads=None):
    wait = page.wait_for_function
    preload(page)
    assert page.locator("#title").text_content() == TITLES[name][0]
    assert page.locator("#hint").text_content().strip()
    assert (
        page.locator("#jumpLabel").text_content()
        == {
            "rabbit": "看满城烟花",
            "lion": "看醒狮拜年",
            "whale": "看鲸跃出海",
            "train": "看漫天流星",
            "spring": "看白鹤衔梅",
        }[name]
    )
    assert "2027" in page.locator(".edition").text_content()
    assert not re.search(r"23:59|倒数|倒计时", page.locator("body").inner_text())
    assert page.locator("#save").get_attribute("download") == TITLES[name][0] + ".jpg"
    w, h, d = page.evaluate("() => [movie.videoWidth,movie.videoHeight,movie.duration]")
    assert (w, h) == ((1080, 1440) if high else (720, 960)) and abs(d - 18) < 0.0011
    bounds(page)
    if downloads:
        download(page, downloads / "covers" / (name + ".jpg"), name)
    page.locator("#open").click()
    wait("() => document.body.dataset.view==='live' && movie.currentTime>.05 && !movie.paused")
    assert page.locator("#save").get_attribute("download") == TITLES[name][0] + ".mp4"
    assert page.evaluate("!movie.muted")
    page.locator("#pause").click()
    assert page.evaluate("movie.paused")
    if downloads:
        download(page, downloads / "phone" / (name + ".mp4"), name)
    page.locator("#sound").click()
    assert page.evaluate("movie.muted")
    page.locator("#sound").click()
    assert not page.evaluate("movie.muted")
    bounds(page)
    if seek:
        page.locator("#scrub").evaluate("s=>{s.value=17.87;s.dispatchEvent(new Event('input'))}")
        wait("()=>movie.currentTime>17.82 && !movie.seeking")
        page.locator("#play").click()
        wait("()=>movie.ended")
        page.locator("#replay").click()
        wait("()=>!movie.paused && movie.currentTime<8")
    page.locator("#close").click()
    wait("()=>document.body.dataset.view==='cover' && movie.paused && movie.currentTime<.01")
    print("Playback OK", name, flush=True)


def monitor(tab, errors):
    tab.on("pageerror", lambda e: errors.append(str(e)[:300]))
    tab.set_default_timeout(90000)


def live_drawings(out, names, screens):
    """Exercise playback, arbitrary seeking and text visibility without a network."""
    with sync_playwright() as play:
        errors = []
        browser = play.chromium.launch(
            executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader", "--disable-gpu-watchdog"],
        )
        context = browser.new_context(offline=True, viewport=dict(width=375, height=740))
        context.on(
            "request",
            lambda req: errors.append(req.url[:90]) if req.url.startswith("http") else None,
        )
        for name in names:
            page = context.new_page()
            monitor(page, errors)
            page.set_content((out / "canvas" / (name + ".html")).read_text(), timeout=90000)
            page.wait_for_function("() => !!window.stage || !!window.renderError")
            assert not page.evaluate("window.renderError"), (name, errors)
            screen = page.locator("canvas")
            # Stop from the first moving frame. Waiting for another pair of
            # stable frames before clicking can overrun an 18 s film on a
            # software-only WebGL host that's also encoding other scenes.
            page.evaluate(
                """() => {
                  const button=document.querySelector('#toggle');
                  function stopAtFirstFrame(){
                    if(document.querySelector('input').valueAsNumber > .01) {
                      if(button.textContent==='暂停') button.click();
                      window.stoppedAt=Number(document.querySelector('input').value);
                    } else requestAnimationFrame(stopAtFirstFrame);
                  }
                  requestAnimationFrame(stopAtFirstFrame);
                }"""
            )
            screen.click()
            page.wait_for_function("() => window.stoppedAt > .01")
            assert page.locator("#toggle").text_content() == "播放", (
                name,
                page.evaluate("stoppedAt"),
            )
            seek = """(slider,t) => {
              slider.value=t; slider.dispatchEvent(new Event('input'));
              return document.querySelector('canvas').toDataURL('image/jpeg',.73)
            }"""
            bar = page.locator("input")
            one = bar.evaluate(seek, 14.54)
            two = bar.evaluate(seek, 4.883)
            assert one != two and one == bar.evaluate(seek, 14.54), name
            if screens:
                page.screenshot(path=screens / (name + "-canvas.jpg"), quality=93)
            if name == "spring":
                page.locator("#word").click()
                assert one != bar.evaluate(seek, 14.54)
                page.locator("#word").click()
                assert one == bar.evaluate(seek, 14.54)
            # Assert the reset in the replay handler, before the host can run
            # several seconds of the next pass between two browser commands.
            state = page.locator("#replay").evaluate(
                """button => {
                  button.click();
                  const toggle = document.querySelector('#toggle');
                  const status = [document.querySelector('input').valueAsNumber, toggle.textContent];
                  toggle.click();
                  return status;
                }"""
            )
            assert state == [0, "暂停"], (name, state)
            assert not errors, errors[:2]
            page.close()
            print("Canvas OK", name, flush=True)
        browser.close()


def linked(browser, out, errors):
    # Serve the real files in memory. No server is opened or network used.
    context = browser.new_context(offline=True, viewport=dict(width=1280, height=800))
    page = context.new_page()
    monitor(page, errors)
    origin = "http://127.0.0.1:39841/"
    files = [
        "index.html",
        *[
            k + "/" + n + suffix
            for k, suffix in [("covers", ".jpg"), ("films", ".mp4")]
            for n in NAMES
        ],
    ]

    def local(route):
        key = route.request.url.removeprefix(origin)
        if key not in files:
            errors.append(key[:80])
            route.abort()
            return
        filename = out / key
        media = mimetypes.guess_type(filename)[0]
        ranges = route.request.headers.get("range", "")
        if ranges:
            match = re.fullmatch(r"bytes=([0-9]+)-([0-9]*)", ranges)
            assert match, ranges
            lo = int(match[1])
            total = filename.stat().st_size
            hi = min(int(match[2]) if match[2] else total - 1, total - 1)
            with filename.open("rb") as file:
                file.seek(lo)
                chunk = file.read(hi - lo + 1)
            route.fulfill(
                status=206,
                body=chunk,
                content_type=media,
                headers={
                    "Content-Range": f"bytes {lo}-{hi}/{total}",
                    "Accept-Ranges": "bytes",
                },
            )
        else:
            route.fulfill(path=filename, content_type=media)

    page.route("**/*", local)
    page.goto(origin + "index.html", wait_until="domcontentloaded")
    run_movie(page, "rabbit", high=True)
    page.locator(".choice").nth(2).click()
    run_movie(page, "whale", high=True)
    context.close()


def interactive(out, names, full, screens):
    with sync_playwright() as play:
        errors = []
        browser = play.chromium.launch(executable_path=shutil.which("chromium"))
        view = {"width": 390, "height": 844}
        context = browser.new_context(offline=True, viewport=view, reduced_motion="reduce")
        context.on(
            "request",
            lambda req: errors.append(req.url[:110]) if req.url.startswith("http") else None,
        )
        for name in names:
            page = context.new_page()
            monitor(page, errors)
            data = (out / "letters" / (name + ".html")).read_text()
            assert base64.b64encode((out / "phone" / (name + ".mp4")).read_bytes()).decode() in data
            page.set_content(data)
            run_movie(page, name, seek=True, downloads=out)
            check_highlight_layout(page)
            page.close()
        if full:
            page = context.new_page()
            monitor(page, errors)
            page.set_content((out / "midnight-2027.html").read_text())
            assert page.locator(".choice").count() == len(NAMES)
            for i, name in enumerate(NAMES):
                page.locator(".choice").nth(i).click()
                assert page.locator('.choice[aria-pressed="true"]').count() == 1
                run_movie(page, name, seek=True)
                if screens:
                    page.screenshot(path=screens / (name + "-phone.jpg"), quality=92)
            # A leftward swipe on the last envelope must wrap to the first one.
            page.locator("#open").evaluate(
                """el => {
                  for(const [name,x] of [['touchstart',295],['touchend',80]]) {
                    const pt = new Touch({identifier:7, target:el, clientX:x, clientY:400});
                    el.dispatchEvent(new TouchEvent(name, {
                      touches:name==='touchstart'?[pt]:[],changedTouches:[pt],cancelable:true
                    }));
                  }
                }"""
            )
            preload(page)
            assert page.locator("#title").text_content() == TITLES["rabbit"][0]
            page.locator("#open").focus()
            page.keyboard.press("Enter")
            page.wait_for_function("()=>!movie.paused && document.activeElement.id==='pause'")
            page.keyboard.press("Space")
            page.wait_for_function("()=>movie.paused")
            page.keyboard.press("Escape")
            assert page.evaluate("document.activeElement.id==='open'")
            for w, h in [
                (320, 568),
                (375, 667),
                (390, 740),
                (412, 915),
                (667, 375),
                (768, 1024),
                (1280, 800),
                (1440, 900),
            ]:
                page.set_viewport_size(dict(width=w, height=h))
                page.keyboard.press("ArrowRight")
                preload(page)
                bounds(page)
                if w <= h:
                    check_highlight_layout(page)
            for w, h in [(320, 568), (390, 844), (1440, 900)]:
                page.set_viewport_size(dict(width=w, height=h))
                for i, start in enumerate([9.22, 9.17, 6.61, 9.01, 5.81]):
                    page.locator(".choice").nth(i).click()
                    preload(page)
                    bounds(page)
                    check_highlight_layout(page)
                    page.locator("#skip").click()
                    page.wait_for_function(
                        """() => document.body.dataset.view==='live' &&
                           !movie.paused && !movie.seeking && movie.currentTime>0"""
                    )
                    position = page.evaluate("movie.currentTime")
                    assert start - 0.02 <= position < start + 3, (i, position)
                    page.keyboard.press("Escape")
                    page.wait_for_function("()=>document.body.dataset.view==='cover'")
                print("Highlight playback OK", w, h, flush=True)
                if screens:
                    page.screenshot(
                        path=screens / ("desktop.jpg" if w > 760 else f"mobile-{w}.jpg"), quality=93
                    )
            # Cancel even while the decoder is still seeking to a highlight.
            page.evaluate("""() => {
                document.getElementById('skip').click();
                window.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}));
            }""")
            page.wait_for_function("() => movie.paused && !movie.seeking")
            assert page.evaluate("""() => document.body.dataset.view==='cover' &&
                 movie.currentTime < 0.01 && document.activeElement.id==='open'""")
            page.close()
        context.close()
        if full:
            linked(browser, out, errors)
        browser.close()
        assert not errors, errors[:2]
    print("Offline browser checks passed", flush=True)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out", type=Path, default=HERE / "build" / "delivery")
    ap.add_argument("--scenes", choices=NAMES, nargs="+")
    ap.add_argument("--screens", type=Path)
    ap.add_argument("--only", choices=("films", "web", "files", "canvas"))
    ap.add_argument("--quick", action="store_true", help="Probe without decoding complete films")
    args = ap.parse_args()
    root = args.out.resolve()
    if args.screens:
        args.screens.mkdir(exist_ok=True, parents=True)
    if args.only in ("films", None):
        for scene in args.scenes or NAMES:
            rate = 30 if scene == "spring" else 60
            film(root / "films" / (scene + ".mp4"), 1080, 1440, rate, 18, not args.quick)
            film(root / "phone" / (scene + ".mp4"), 720, 960, 30, 18, not args.quick)
            portrait = root / "vertical" / (scene + ".mp4")
            if portrait.exists() or not args.scenes:
                film(portrait, 1080, 1920, 30, 18, not args.quick)
        if not args.scenes:
            film(root / "vertical/quartet.mp4", 1080, 1920, 30, 24, not args.quick)
            film(root / "phone/quartet.mp4", 720, 1280, 30, 24, not args.quick)
    if args.only in ("files", None):
        covers(root, full=not args.scenes)
        if not args.scenes:
            archives(root)
    if args.only in ("web", None):
        interactive(root, args.scenes or NAMES, not args.scenes, args.screens)
    if args.only == "canvas" or (args.only is None and not args.quick):
        live_drawings(root, args.scenes or NAMES, args.screens)
