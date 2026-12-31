"""Capture 2:1 scenes and independently encode landscape and clockwise phone files."""

import argparse
from hashlib import sha256
import json
from pathlib import Path
import shutil
import subprocess as sp
import time

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
SUBJECTS = ("rabbit", "lion", "whale", "train", "spring")
PROGRAM = (*SUBJECTS, "overture")
W, H, FPS, SECONDS = 2304, 1152, 30, 13
FRAMES = FPS * SECONDS


def run(*args):
    sp.run([str(a) for a in args], check=True, cwd=HERE)


def source(scene):
    run("node", "wide/build.cjs", scene)
    return (HERE / "build" / ("scope-" + scene + ".html")).read_text()


def capture(scene, root, width, samples=None, test=False, clean_frames=None):
    markup = source(scene).replace("<script>", f"<script>window.resolution={width};", 1)
    take = scene
    if clean_frames is not None:
        take += "-clean"
        markup = markup.replace("<script>", "<script>window.titleFree=true;", 1)
    stamp = sha256(markup.encode()).hexdigest()[:16]
    folder = root / ("checks" if samples else stamp) / take
    folder.mkdir(exist_ok=True, parents=True)
    if (
        clean_frames is not None
        and not test
        and all((folder / f"{i:04d}.png").is_file() for i in clean_frames)
    ):
        (root / (take + ".txt")).write_text(str(folder.relative_to(root)))
        return folder
    omit = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=shutil.which("chromium"),
            args=["--enable-unsafe-swiftshader", "--disable-gpu-watchdog"],
        )
        page = browser.new_page(offline=True)
        page.set_default_timeout(120000)
        page.on("pageerror", lambda e: omit.append(str(e)))
        page.on(
            "request", lambda req: omit.append(req.url[:100]) if req.url.startswith("http") else None
        )
        page.set_content(markup)
        page.wait_for_function("!!window.frame || !!window.failed")
        reason = page.evaluate("window.failed")
        if reason or omit:
            raise RuntimeError(reason or omit)

        def image(t):
            # Stream a lossless frame into the local browser's download directory.
            # No PNG-to-string round trip over the automation protocol.
            with page.expect_download() as result:
                pose = page.evaluate(
                    """async t=>{
                    const state=frame(t,!!window.titleFree);
                    const bytes=await new Promise(resolve=>
                        document.querySelector("canvas").toBlob(resolve,"image/png"));
                    const a=document.createElement("a");
                    a.href=URL.createObjectURL(bytes);
                    a.download="render.png";
                    a.click();
                    setTimeout(()=>URL.revokeObjectURL(a.href),1500);
                    return state;
                }""",
                    t,
                )
            f = result.value
            data = f.path().read_bytes()
            f.delete()
            if omit:
                raise RuntimeError(omit)
            return pose, data

        if test:
            poses = {t: sha256(image(t)[1]).hexdigest() for t in [3.2, 8.9, 10.19, 15.75]}
            assert len(set(poses.values())) == len(poses)
            for t in reversed(poses):
                assert sha256(image(t)[1]).hexdigest() == poses[t], (scene, t)
            print(scene, "Seeking and repeatable poses OK", flush=True)
        ts = samples if samples else [3 + i / FPS for i in range(FRAMES)]
        start = time.monotonic()
        count = 0
        for i, t in enumerate(ts):
            if clean_frames is not None and i not in clean_frames:
                continue
            target = folder / f"{i:04d}.png"
            if samples is None and target.exists():
                continue
            pose, data = image(t)
            tmp = target.with_suffix(".partial")
            tmp.write_bytes(data)
            tmp.replace(target)
            count += 1
            if samples:
                print(scene, i, t, json.dumps(pose, ensure_ascii=False)[:180], flush=True)
            elif i % 15 == 0:
                print(f"{take} {i:3}/{FRAMES} {time.monotonic() - start:.1f}s", flush=True)
        print(
            f"{take} captured {count} frames in {time.monotonic() - start:.1f}s", folder, flush=True
        )
        browser.close()
    if not samples:
        (root / (take + ".txt")).write_text(str(folder.relative_to(root)))
    return folder


def fireworks_insert(root):
    # This shot comes after the whale. Keep its original timing and firework
    # reflections, but leave out the independent film's earlier countdown.
    return capture("rabbit", root, W, clean_frames=range(199, 250))


FORMATS = {
    "panorama": (W, H),
    "sideways": (H, W),
    "reference-size": (576, 1152),
}


def output_path(out, kind, name):
    return out / kind / (name + ".mp4")


def negatives(root, name):
    folder = root / (root / (name + ".txt")).read_text().strip()
    if not folder.resolve().is_relative_to(root.resolve()):
        raise ValueError(folder)
    if not all((folder / f"{i:04}.png").is_file() for i in range(FRAMES)):
        raise ValueError(folder)
    return folder


def yuv(w, h):
    """Convert a full-range RGB frame directly into a BT.709 encoding input."""
    return (
        f"scale={w}:{h}:flags=lanczos+accurate_rnd+full_chroma_int:"
        "in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1"
    )


def encode(name, out, folder, frames=FRAMES):
    # No output relies on a display matrix or an app's auto-rotation.
    score = out / "scope-sound" / (name + ".wav")
    if not score.is_file():
        from wide_score import score as compose

        score = compose(name, out)

    # Derive both sizes from the uncompressed RGB frame.
    graph = (
        "[0:v]split=2[master][resize];"
        f"[master]{yuv(W, H)},split=2[panorama][tall];"
        "[tall]transpose=clock[sideways];"
        f"[resize]{yuv(1152, 576)},transpose=clock[reference-size]"
    )
    duration = frames / FPS
    audio = f"atrim=duration={duration},asetpts=PTS-STARTPTS"
    cmd = [
        "ffmpeg",
        "-nostdin",
        "-y",
        "-hide_banner",
        "-v",
        "error",
        "-xerror",
        "-filter_complex_threads",
        "1",
        "-framerate",
        FPS,
        "-threads",
        "2",
        "-i",
        folder / "%04d.png",
        "-i",
        score,
        "-filter_complex",
        graph,
    ]
    paths = []
    for kind in FORMATS:
        original = kind == "reference-size"
        dest = output_path(out, kind, name)
        dest.parent.mkdir(exist_ok=True, parents=True)
        tmp = dest.with_suffix(".part.mp4")
        paths.append((dest, tmp))
        cmd.extend(
            [
                "-map",
                f"[{kind}]",
                "-map",
                "1:a:0",
                "-map_metadata",
                "-1",
                "-af",
                audio,
                "-t",
                f"{duration:.9f}",
                "-c:v",
                "libx264",
                "-preset",
                "fast",
                "-threads:v",
                1 if original else 2,
                "-crf",
                "15" if original else "16",
                "-maxrate",
                "14M" if original else "45M",
                "-bufsize",
                "22M" if original else "66M",
                "-g",
                60,
                "-x264-params",
                "aq-mode=3",
                "-profile:v",
                "high",
                "-pix_fmt",
                "yuv420p",
                "-colorspace",
                "bt709",
                "-color_range",
                "tv",
                "-color_trc",
                "bt709",
                "-color_primaries",
                "bt709",
                "-c:a",
                "aac",
                "-b:a",
                "224k",
                "-ar",
                "48000",
                "-ac",
                "2",
                "-movflags",
                "+faststart",
                tmp,
            ]
        )
    run(*cmd)
    for dest, tmp in paths:
        tmp.replace(dest)
        print("Encoded", dest, dest.stat().st_size, "bytes", flush=True)


def measurements(path):
    data = sp.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-select_streams",
            "v",
            "-show_entries",
            "stream=bit_rate,display_aspect_ratio,sample_aspect_ratio:stream_side_data=rotation",
            "-of",
            "json",
            str(path),
        ]
    )
    return json.loads(data)["streams"][0]


def check(name, out, full=True):
    from verify import film
    import numpy as np

    # Invert the intended clockwise turn once for the numerical comparison.
    wide = None
    for kind, (w, h) in FORMATS.items():
        p = output_path(out, kind, name)
        vf = "scale=256:128:flags=area,format=gray"
        if kind != "panorama":
            vf = "transpose=cclock," + vf
        data = film(p, w, h, FPS, SECONDS, decode=full, comparison_filter=vf)
        stat = measurements(p)
        assert stat["display_aspect_ratio"] == ("2:1" if w > h else "1:2")
        assert stat["sample_aspect_ratio"] == "1:1"
        assert not any(e.get("rotation", 0) for e in stat.get("side_data_list", []))
        print("Video bitrate", kind, round(int(stat["bit_rate"]) / 1e6, 2), "Mbps", flush=True)
        if not full:
            continue
        if kind == "panorama":
            wide = data.astype(np.int16)
        else:
            error = np.abs(wide - data).mean(axis=1)
            assert np.max(error) < 3.2, (name, kind, np.max(error))
            print(
                "Matching frames after rotation",
                kind,
                "worst mean error",
                round(np.max(error), 3),
                flush=True,
            )


def parser():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("scenes", nargs="+", choices=PROGRAM)
    p.add_argument("--out", type=Path, default=HERE / "build/delivery")
    p.add_argument("--cache", type=Path, default=HERE / "build/scope")
    p.add_argument("--width", type=int, default=W)
    p.add_argument("--samples", nargs="+", type=float)
    p.add_argument("--test", action="store_true")
    p.add_argument("--only", choices=["draw", "encode", "check"], default=None)
    return p


def main():
    p = parser()
    args = p.parse_args()
    root = args.cache.resolve()
    out = args.out.resolve()
    if not args.samples and args.width != W:
        p.error("Use --samples with a custom resolution")
    root.mkdir(exist_ok=True, parents=True)
    for name in args.scenes:
        if args.only in (None, "draw"):
            if name == "overture":
                if args.samples:
                    p.error("The montage requires the five finished scenes")
                fireworks_insert(root)
                run("node", "--expose-gc", "wide/overture.mjs", root)
            elif name == "spring":
                run(
                    "node",
                    "--expose-gc",
                    "wide/spring.mjs",
                    root,
                    args.width,
                    int(args.test),
                    *(args.samples or []),
                )
            else:
                capture(name, root, args.width, args.samples, args.test)
        if args.samples:
            continue
        if args.only in (None, "encode"):
            encode(name, out, negatives(root, name))
        if args.only in (None, "check"):
            check(name, out)


if __name__ == "__main__":
    main()
