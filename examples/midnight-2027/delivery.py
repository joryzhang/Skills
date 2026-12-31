"""Build phone copies, offline red envelopes and distributable archives."""

import argparse
import base64
import json
from pathlib import Path
import subprocess as sp
import zipfile

HERE = Path(__file__).resolve().parent
TITLES = {
    "rabbit": ["小兔等零点", "钟楼", "愿每一年的第一束烟花，都有人陪你看。"],
    "lion": ["醒狮开门红", "醒狮", "好事跟着鼓点来，一件接着一件。"],
    "whale": ["鲸跃星海", "星海", "愿你跃过的每一道浪，都在身后变成星光。"],
    "train": ["开往春天", "雪夜", "雪落在身后，下一站就是春天。"],
    "spring": ["纸鹤衔春", "纸鹤", "一双纸鹤越过青山，把春天送到窗前。"],
}
NAMES = tuple(TITLES)


def phone(scene, dest):
    compact(
        dest / "films" / (scene + ".mp4"),
        dest / "sound" / (scene + ".wav"),
        dest / "phone" / (scene + ".mp4"),
        "fps=30,scale=720:960:flags=lanczos,setsar=1",
    )


def compact(source, audio, target, filters, maxrate="2620k", bufsize="4192k"):
    target.parent.mkdir(parents=True, exist_ok=True)
    # A capped rate keeps the single-file edition compact enough for mobile.
    sp.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-nostats",
            "-loglevel",
            "error",
            "-y",
            "-threads",
            "2",
            "-i",
            str(source),
            "-i",
            str(audio),
            "-map",
            "0:v:0",
            "-map",
            "1:a:0",
            "-filter_threads",
            "2",
            "-vf",
            filters,
            "-c:v",
            "libx264",
            "-threads",
            "3",
            "-preset",
            "fast",
            "-crf",
            "20",
            "-maxrate",
            maxrate,
            "-bufsize",
            bufsize,
            "-g",
            "60",
            "-pix_fmt",
            "yuv420p",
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
            "-ar",
            "48000",
            "-b:a",
            "144k",
            "-ac",
            "2",
            "-movflags",
            "+faststart",
            str(target),
        ],
        check=True,
    )
    print("Phone copy", target, target.stat().st_size, flush=True)


def b64(path):
    return base64.b64encode(path.read_bytes()).decode("ascii")


def page(dest, names=NAMES, linked=False):
    root = HERE / "art"
    entries = []
    for name in names:
        title, label, poem = TITLES[name]
        if linked:
            image = "covers/" + name + ".jpg"
            film = "films/" + name + ".mp4"
        else:
            image = "data:image/jpeg;base64," + b64(root / (name + ".jpg"))
            film = "data:video/mp4;base64," + b64(dest / "phone" / (name + ".mp4"))
        entries.append(dict(name=name, title=title, label=label, poem=poem, image=image, film=film))
    return compose(entries, root / "letter.woff")


def compose(entries, font):
    html = (HERE / "letter.html").read_text()
    html = html.replace("/*FONT*/", b64(font))
    html = html.replace(
        "/*STORIES*/", json.dumps(entries, ensure_ascii=False, separators=(",", ":"))
    )
    html += "\n<!--\n" + (HERE / "BRUSH-LICENSE").read_text().replace("--", "—") + "\n-->\n"
    return html


def envelopes(dest, names=NAMES):
    if tuple(names) == NAMES:
        (dest / "midnight-2027.html").write_text(page(dest))
        (dest / "index.html").write_text(page(dest, linked=True))
    (dest / "letters").mkdir(exist_ok=True, parents=True)
    for name in names:
        (dest / "letters" / (name + ".html")).write_text(page(dest, [name]))
    print("Offline envelopes ready", ", ".join(names), flush=True)


def companion(out):
    compact(
        out / "vertical" / "quartet.mp4",
        out / "sound" / "quartet.wav",
        out / "phone" / "quartet.mp4",
        "scale=720:1280:flags=lanczos,setsar=1",
        "2880k",
        "5240k",
    )


def contents(zipout, filename, origin):
    # Stable timestamps and paths work across zip extractors and build machines.
    member = zipfile.ZipInfo(filename, (2026, 12, 31, 0, 0, 0))
    member.external_attr = 0o100644 << 16
    data = origin.read_bytes() if isinstance(origin, Path) else origin.encode()
    compress = (
        zipfile.ZIP_STORED
        if filename.endswith((".png", ".mp4", ".jpg", ".woff"))
        else zipfile.ZIP_DEFLATED
    )
    zipout.writestr(member, data, compress_type=compress, compresslevel=4)


def bundle(out, filename, items):
    dest = out / filename
    with zipfile.ZipFile(dest.with_suffix(".tmp"), "w") as obj:
        for target, file in items:
            contents(obj, target, file)
    dest.with_suffix(".tmp").replace(dest)
    with zipfile.ZipFile(dest) as obj:
        assert obj.testzip() is None
    print("Verified", filename, dest.stat().st_size, flush=True)


def material(out):
    # Include the individual backgrounds since they double as blank greeting stationery.
    spring_art(out)
    for d in ("covers", "art", "canvas"):
        (out / d).mkdir(exist_ok=True, parents=True)
    gallery = []
    blank = []
    canvases = []
    for name in NAMES:
        jpg = HERE / "art" / (name + ".jpg")
        dawn = name == "spring"
        png = out / "spring/art.png" if dawn else HERE / "art" / (name + ".png")
        (out / "covers" / jpg.name).write_bytes(jpg.read_bytes())
        (out / "art" / (name + ".png")).write_bytes(png.read_bytes())
        gallery.extend([("covers/" + jpg.name, jpg), ("art/" + name + ".png", png)])
        world = out / "spring/world.png" if dawn else HERE / "art" / (name + "-world.png")
        blank.append((name + "-world.png", world))
        live = out / "spring/canvas.html" if dawn else HERE / "build" / (name + ".html")
        (out / "canvas" / (name + ".html")).write_bytes(live.read_bytes())
        canvases.append((name + ".html", live))
    bundle(out, "landscapes.zip", blank)
    bundle(out, "covers-2027.zip", gallery)
    canvases.append(
        (
            "使用.txt",
            "五份独立的实时画布。前四份使用 WebGL 2，纸鹤使用 Canvas 2D。点画面播放或暂停，拖动进度条可以检查动作。画布没有声音，请用 MP4 观看配乐版。",
        )
    )
    bundle(out, "canvas-2027.zip", canvases)
    kit = gallery + [("landscapes/" + k, v) for k, v in blank]
    for name in [*NAMES, "quartet"]:
        p = out / "sound" / (name + ".wav")
        kit.append(("sound/" + p.name, p))
    bundle(out, "materials-2027.zip", kit)


def projects(out):
    source = sorted(
        f
        for f in HERE.iterdir()
        if f.is_file()
        and (
            f.name in (".gitignore", "ASTRA-LICENSE", "THREE-LICENSE", "BRUSH-LICENSE")
            or f.suffix in (".cjs", ".html", ".json", ".md", ".mjs", ".py", ".txt")
        )
    )
    for d in ("src", "art", "wide"):
        source.extend(sorted(f for f in (HERE / d).glob("*") if f.is_file()))
    bundle(out, "midnight-source.zip", [(str(f.relative_to(HERE)), f) for f in source])


def spring_art(out):
    if not all((out / "spring" / p).exists() for p in ("world.png", "art.png", "card.jpg")):
        sp.run(["node", str(HERE / "morning.mjs"), "--out", str(out), "--stills"], check=True)
    sp.run(["node", str(HERE / "spring-player.cjs"), str(out)], check=True)


def cards(out):
    spring_art(out)
    sp.run(["node", str(HERE / "reel.mjs"), "--cards", "--out", str(out)], check=True)
    (out / "cards/spring.jpg").write_bytes((out / "spring/card.jpg").read_bytes())
    items = [(k + ".jpg", out / "cards" / (k + ".jpg")) for k in (*NAMES, "quartet")]
    bundle(out, "greetings-2027.zip", items)


def distribute(out):
    for edition, folder in [("midnight-2027.zip", "phone"), ("midnight-2027-hd.zip", "films")]:
        info = (
            "解压后先打开 index.html，浏览器里点金色“开”字。\n"
            "用缩略图或左右方向键换一封。可以切换声音、暂停、拖进度和重播。\n"
            "也能直接在 films 里播放任意一支 18 秒短片，或打开 quartet.mp4 看 24 秒竖屏合辑。\n"
            "前四支和合辑在第 7、8、9 秒倒数。想让第 10 秒赶上零点，先载好影片，在 23:59:50 按播放。\n"
            "第五支《纸鹤衔春》没有倒数，适合元旦问候。\n"
            "时间是片内设计，需要手动开始。交互只在本地网页中运行。\n"
            "covers 里有五张 957 × 1278 的无字 JPEG。实际红包展示以平台审核与裁切为准。\n"
            "cards 里有六张 1080 × 1920 的有字贺图，可以保存到相册直接分享。\n"
        )
        for name, (title, _, _) in TITLES.items():
            info += "\n" + name + "   《" + title + "》"
        info += "\nquartet   《零点来信》合辑\n"
        items = [("index.html", out / "index.html"), ("使用说明.txt", info)]
        items.extend(("covers/" + k + ".jpg", HERE / "art" / (k + ".jpg")) for k in NAMES)
        items.extend(
            ("cards/" + k + ".jpg", out / "cards" / (k + ".jpg")) for k in (*NAMES, "quartet")
        )
        items.extend(("films/" + k + ".mp4", out / folder / (k + ".mp4")) for k in NAMES)
        items.append(
            ("quartet.mp4", out / ("phone" if folder == "phone" else "vertical") / "quartet.mp4")
        )
        bundle(out, edition, items)
    if all((out / "vertical" / (k + ".mp4")).is_file() for k in NAMES):
        bundle(
            out,
            "vertical-2027.zip",
            [(k + ".mp4", out / "vertical" / (k + ".mp4")) for k in (*NAMES, "quartet")],
        )
    bundle(out, "letters-2027.zip", [(k + ".html", out / "letters" / (k + ".html")) for k in NAMES])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "step",
        choices=["phone", "pages", "materials", "cards", "source", "companion", "pack", "all"],
    )
    parser.add_argument("--out", type=Path, default=HERE / "build" / "delivery")
    parser.add_argument("--scenes", choices=NAMES, nargs="+", default=NAMES)
    args = parser.parse_args()
    dest = args.out.resolve()
    dest.mkdir(parents=True, exist_ok=True)

    def needed(step):
        return args.step in (step, "all")

    if needed("phone"):
        for scene in args.scenes:
            phone(scene, dest)
    if needed("pages"):
        envelopes(dest, args.scenes)
    if needed("materials"):
        material(dest)
    if needed("cards"):
        cards(dest)
    if needed("source"):
        projects(dest)
    if needed("companion"):
        companion(dest)
    if needed("pack"):
        distribute(dest)
