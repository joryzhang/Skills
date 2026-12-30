"""Smoke-test the standalone drawing and interaction paths with the network off."""
import argparse
import hashlib
import math
from pathlib import Path
import shutil

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent


def verify(filename):
    source = filename.read_text(encoding="utf-8")
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader"])
        errors, requests = [], []
        for kind in ("frame", "touch", "keyboard"):
            mobile = kind == "touch"
            w, h = (390, 844) if mobile else (1366, 768)
            page = browser.new_page(viewport={"width": w, "height": h}, offline=True,
                                    has_touch=mobile, is_mobile=mobile)
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.on("request", lambda r: requests.append(r.url[:90]) if r.url.startswith("http") else None)
            if kind == "frame":
                page.set_content(source.replace("<script>", "<script>window.renderWidth=480;", 1))
                page.wait_for_function("!!window.stage")
                frames = {}

                def checksum(t, looping=False):
                    frame, state = page.evaluate("""([t, looping]) => {
                      const state = looping ? window.stage.loop(t) : window.stage.draw(t)
                      return [document.querySelector("canvas").toDataURL(), state]
                    }""", [t, looping])
                    x, y = state["nose"]
                    assert 260 < x < 780 and 610 < y < 1050, (t, state)
                    if not looping and t >= 11.9:
                        # The insect stands just above the nose, even through a breath.
                        assert 18 < math.dist(state["nose"], state["insect"]) < 38, (t, state)
                    return hashlib.sha256(frame.encode()).digest()

                for t in (0, .49, 1.64, 3.83, 5.42, 7.6, 10.58, 11.91, 12.21, 13.8, 15.22, 16):
                    frames[t] = checksum(t)
                assert len(set(frames.values())) == len(frames)
                for t in reversed(frames):
                    assert checksum(t) == frames[t], f"state leaked when seeking to {t}"
                assert checksum(0, True) == checksum(16, True), "loop seam is open"
                assert checksum(.49, True) != frames[.49], "clasp visible in plain version"
                assert checksum(13.8, True) != frames[13.8], "lettering visible in plain version"
                for t in (1.64, 5.42, 10.58, 12.21):
                    assert checksum(t, True) == frames[t], "clean middle cannot reuse story frame"
                print("OK loop seam, landing contact and shared frames", flush=True)
            else:
                page.set_content(source)
                page.wait_for_selector("main:not([aria-busy]) canvas")
                assert page.evaluate("document.body.scrollHeight<=innerHeight+1")
                surface = page.locator("#surface")
                if mobile:
                    surface.tap()
                else:
                    page.keyboard.press("Space")
                page.wait_for_function('document.querySelector("input").valueAsNumber > .25')
                surface.click()
                page.wait_for_selector("main:not(.running)")
                page.locator("#volume").click()
                page.wait_for_selector("main.muted")
                page.locator("#volume").click()
                page.locator("input").fill("7.48")
                page.locator("input").fill("15.7")
                page.locator("#toggle").click()
                page.wait_for_selector("main:not(.running)")
                assert page.locator("input").input_value() == "16"
                page.locator("#replay").click()
                page.wait_for_selector("main.running")
                assert float(page.locator("input").input_value()) < 2
            assert not errors, str(errors)[:500]
            assert not requests, requests
            page.close()
            print("OK", kind, flush=True)
        browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("page", type=Path, nargs="?", default=HERE / "build/canvas.html")
    verify(parser.parse_args().page)
