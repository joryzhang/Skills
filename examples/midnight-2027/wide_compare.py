"""Create an offline comparison viewer from matching decoded MP4 frames."""

import argparse
import base64
import json
from pathlib import Path
import subprocess as sp

from delivery import HERE, TITLES
from panorama import FPS, SUBJECTS, FORMATS, output_path, measurements
from wide_delivery import STILLS

# A point of interest in the unrotated frame, as fractions of width and height.
DETAIL = {
    "rabbit": (0.808, 0.455, "帽沿上的蕾丝和眼里的烟花"),
    "lion": (0.493, 0.466, "醒狮的绒毛和金线"),
    "whale": (0.49, 0.47, "胸鳍下散开的水珠"),
    "train": (0.322, 0.651, "车轮、连杆和车窗里的灯光"),
    "spring": (0.563, 0.449, "纸鹤翅膀的折痕与金边"),
}


def decoded_frame(path, frame):
    # No resizing, sharpening, or simulated compression. Present the pixels of
    # each video upright. The browser aligns the two playback sizes.
    payload = sp.check_output(
        [
            "ffmpeg",
            "-hide_banner",
            "-loglevel",
            "error",
            "-nostdin",
            "-xerror",
            "-filter_threads",
            "1",
            "-threads",
            "2",
            "-ss",
            f"{frame / FPS:.8f}",
            "-i",
            str(path),
            "-map",
            "0:v:0",
            "-vf",
            "transpose=cclock,scale=iw:ih:in_color_matrix=bt709:in_range=tv:"
            "out_range=pc:flags=accurate_rnd+full_chroma_int,format=bgra",
            "-frames:v",
            "1",
            "-c:v",
            "libwebp",
            "-lossless",
            "1",
            "-compression_level",
            "2",
            "-f",
            "image2pipe",
            "-",
        ]
    )
    assert payload[:4] == b"RIFF" and payload[8:16] == b"WEBPVP8L"
    return "data:image/webp;base64," + base64.b64encode(payload).decode()


def compare(out, names=SUBJECTS):
    rows = []
    for name in names:
        x, y, detail = DETAIL[name]
        frame = STILLS[name]
        row = dict(name=TITLES[name][0], x=x, y=y, detail=detail, time=f"{frame / FPS:.2f}")
        for kind, slot in [("reference-size", "standard"), ("sideways", "high")]:
            file = output_path(out, kind, name)
            src = decoded_frame(file, frame)
            rate = int(measurements(file)["bit_rate"]) / 1e6
            w, h = FORMATS[kind]
            row[slot] = dict(url=src, rate=f"{rate:.2f}", size=f"{w} × {h}")
        rows.append(row)
        print("Decoded both sizes", name, frame, flush=True)
    template = (HERE / "wide/clarity.html").read_text()
    page = template.replace(
        "__FILM_FRAMES__", json.dumps(rows, ensure_ascii=False).replace("<", r"\u003c")
    )
    dest = out / ("clarity.html" if len(rows) > 1 else f"{names[0]}-clarity.html")
    part = dest.with_suffix(".partial")
    part.write_text(page)
    part.replace(dest)
    print("Comparison", dest, dest.stat().st_size, flush=True)
    return dest


def inspect(path, names, screens=None):
    import shutil
    from playwright.sync_api import sync_playwright

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        page = browser.new_page(offline=True, viewport={"width": 1280, "height": 830})
        page.set_default_timeout(90000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)[:100]))
        page.on(
            "request",
            lambda req: errors.append(req.url[:80]) if req.url.startswith("http") else None,
        )
        page.set_content(path.read_text())
        if screens:
            screens.mkdir(parents=True, exist_ok=True)
        for i, name in enumerate(names):
            if len(names) > 1:
                page.locator("nav button").nth(i).click()
            assert page.locator("h2").inner_text() == TITLES[name][0]
            assert page.evaluate("""async ()=>{
                const images=Array.from(document.querySelectorAll(".layer img"));
                await Promise.all(images.map(img=>img.decode()));
                return images.map(img=>[img.naturalWidth,img.naturalHeight])
            }""") == [[2304, 1152], [1152, 576]]
            if screens:
                page.screenshot(path=screens / (name + "-desktop.jpg"), quality=91)
        for w, h in [(320, 568), (390, 844), (430, 932), (844, 390), (1366, 768)]:
            page.set_viewport_size({"width": w, "height": h})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (w, h)
            if screens and w < 400:
                page.screenshot(path=screens / f"{w}.jpg", quality=92, full_page=True)
            for factor in (1, 5, 3):
                page.locator(f'[data-z="{factor}"]').click()
                box = page.locator("section")
                assert box.get_attribute("data-zoom") == str(factor)
                assert page.evaluate("""()=>{
                    const [lo,hi]=[...document.querySelectorAll('.layer img')].map(el=>el.getBoundingClientRect());
                    return Math.abs(lo.x-hi.x)<.1 && Math.abs(lo.y-hi.y)<.1 &&
                    Math.abs(lo.width-hi.width)<.1 && Math.abs(lo.height-hi.height)<.1;
                }"""), (w, h, factor)
        slider = page.locator("#split")
        for k, value in [("Home", "0"), ("End", "100"), ("ArrowLeft", "99")]:
            slider.press(k)
            assert slider.input_value() == value
        for selector, expected in [("#small", "100"), ("#large", "0"), ("#large", "50")]:
            page.locator(selector).click()
            assert slider.input_value() == expected
        box = slider.bounding_box()
        page.mouse.move(box["x"] + box["width"] * 0.5, box["y"] + box["height"] * 0.5)
        page.mouse.down()
        page.mouse.move(box["x"] + box["width"] * 0.28, box["y"] + box["height"] * 0.5, steps=3)
        page.mouse.up()
        assert 26 <= int(slider.input_value()) <= 30
        assert not errors, errors[:3]
        browser.close()
        print("Comparison passed offline controls and layout checks", flush=True)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--out", type=Path, default=HERE / "build/delivery")
    p.add_argument("--scenes", nargs="+", choices=SUBJECTS)
    p.add_argument("--test", action="store_true", help="Check the standalone page in Chromium")
    p.add_argument("--screens", type=Path)
    args = p.parse_args()
    names = args.scenes or SUBJECTS
    page = compare(args.out.resolve(), names)
    if args.test or args.screens:
        inspect(page, names, args.screens)
