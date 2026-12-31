"""Verify and pack the three widescreen exports independently of the portrait series."""

import argparse
import json
from pathlib import Path
import re
import shutil
import subprocess as sp
import zipfile

from delivery import HERE, TITLES, bundle
from panorama import (
    FORMATS,
    FRAMES,
    FPS,
    PROGRAM,
    SUBJECTS,
    check,
    measurements,
    negatives,
    output_path,
    yuv,
)

STILLS = {
    "rabbit": 232,
    "lion": 243,
    "whale": 217,
    "train": 309,
    "spring": 317,
    "overture": 310,
}


def fidelity(name, folder, target, kind, points):
    """Compare each export against uncompressed frames in its own native layout."""
    results = []
    w, h = FORMATS[kind]
    transform = yuv(w, h) if w > h else yuv(h, w) + ",transpose=clock"
    graph = (
        f"[0:v]{transform},setpts=0[raw];[1:v]trim=end_frame=1,setpts=0[result];[raw][result]ssim"
    )
    for i in points:
        source = folder / f"{i:04}.png"
        cmd = [
            "ffmpeg",
            "-nostdin",
            "-hide_banner",
            "-xerror",
            "-filter_complex_threads",
            "1",
            "-threads",
            "1",
            "-i",
            str(source),
            "-threads",
            "2",
            "-ss",
            f"{i / FPS:.8f}",
            "-i",
            str(target),
            "-filter_complex",
            graph,
            "-an",
            "-frames:v",
            "1",
            "-f",
            "null",
            "-",
        ]
        log = sp.run(cmd, check=True, stderr=sp.PIPE, text=True).stderr
        match = re.search(r"All:([\d.]+)", log)
        if not match:
            raise ValueError(log[-900:])
        results.append(float(match[1]))
    print(name, kind, "SSIM", results, flush=True)
    assert min(results) > 0.96, (name, kind, results)
    return results


def description(kind):
    if kind == "panorama":
        return "正向 2∶1 宽银幕。横屏播放，适合电脑、平板或将手机旋转后全屏观看。"
    return "画面按样片方向顺时针侧放。固定手机竖屏后旋转手机，让机顶朝左观看。"


def package(dest):
    sp.run(["node", str(HERE / "wide/showcase.mjs"), str(dest)], check=True)
    sheet = dest / "panorama-2027.jpg"
    for kind, (w, h) in FORMATS.items():
        notes = [
            description(kind),
            f"{w} × {h}，30 帧每秒，13 秒，H.264 视频和 AAC 双声道音频。",
            "",
            "overture   《从零点到天明》  五景合辑",
            *(f"{n}   《{TITLES[n][0]}》" for n in SUBJECTS),
            "",
            "除纸鹤外，第 4、5、6 秒分别出现 3、2、1，第 7 秒迎新。可在 23:59:53 手动播放，播放器启动会带来少许延迟。",
            "《纸鹤衔春》不含倒数，适合元旦清晨。请保留 MP4 原文件，聊天平台可能压缩画质。",
        ]
        files = [("观看说明.txt", "\n".join(notes) + "\n"), ("总览.jpg", sheet)]
        files.extend(
            (name + ".mp4", output_path(dest, kind, name)) for name in ("overture", *SUBJECTS)
        )
        filename = kind + "-2027.zip"
        bundle(dest, filename, files)
        with zipfile.ZipFile(dest / filename) as z:
            for name in PROGRAM:
                p = output_path(dest, kind, name)
                assert p.read_bytes() == z.read(p.name)
    original = [("stills/" + k + ".png", dest / "scope" / (k + ".png")) for k in PROGRAM]
    original.extend(
        [
            ("panorama-2027.jpg", sheet),
            ("stills/title.png", dest / "scope/title.png"),
            ("stills/overture-open.png", dest / "scope/overture-open.png"),
        ]
    )
    original.extend(("scores/" + k + ".wav", dest / "scope-sound" / (k + ".wav")) for k in PROGRAM)
    original.extend(
        ("plates/" + k + ".png", HERE / "wide" / (k + ".png")) for k in SUBJECTS if k != "spring"
    )
    bundle(dest, "panorama-art-2027.zip", original)


def inspect(root, dest, name, full, ssim):
    check(name, dest, full=full)
    folder = negatives(root, name)
    still = folder / f"{STILLS[name]:04}.png"
    (dest / "scope").mkdir(exist_ok=True, parents=True)
    shutil.copyfile(still, dest / "scope" / (name + ".png"))
    if name == "overture":
        shutil.copyfile(folder / "0044.png", dest / "scope/overture-open.png")
    report = {"name": name, "frames": FRAMES, "fps": FPS, "streams": {}}
    for kind, (w, h) in FORMATS.items():
        f = output_path(dest, kind, name)
        info = measurements(f)
        report["streams"][kind] = dict(
            width=w, height=h, video_bps=int(info["bit_rate"]), bytes=f.stat().st_size
        )
        if ssim:
            points = [8, 139, 211, STILLS[name], 377]
            report["ssim_frames"] = points
            report["streams"][kind]["ssim"] = fidelity(name, folder, f, kind, points)
    if full:
        (dest / "scope" / (name + "-check.json")).write_text(
            json.dumps(report, ensure_ascii=False, indent=2) + "\n"
        )
    return report


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--out", type=Path, default=HERE / "build/delivery")
    p.add_argument("--cache", type=Path, default=HERE / "build/scope")
    p.add_argument("--scenes", nargs="+", choices=PROGRAM)
    p.add_argument("--quick", action="store_true", help="Only check timing and shape")
    p.add_argument("--ssim", action="store_true", help="Assess compression against original frames")
    p.add_argument("--pack", action="store_true")
    opts = p.parse_args()
    output = opts.out.resolve()
    rows = []
    for item in opts.scenes or PROGRAM:
        rows.append(inspect(opts.cache.resolve(), output, item, not opts.quick, opts.ssim))
    if opts.pack:
        package(output)
    if not opts.scenes:
        (output / "scope" / "measurements.json").write_text(
            json.dumps(rows, ensure_ascii=False, indent=2) + "\n"
        )
