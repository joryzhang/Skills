"""Make the two offline players and a phone-size bundle, preserving the masters."""
import argparse
import base64
from pathlib import Path
import subprocess
import tempfile
import zipfile

HERE = Path(__file__).resolve().parent
SOURCES = (
    "README.md", "ASTRA-LICENSE", "THREE-LICENSE", "cover.jpg", "original.png",
    "package.json", "package-lock.json", "build.cjs",
    "live.html", "live.mjs", "stage.mjs", "motion.mjs", "acting.mjs", "anatomy.mjs",
    "coat.mjs", "expression.mjs", "encounter.mjs", "butterfly.mjs", "foil.mjs", "score.mjs",
    "loop.template.html", "player.template.html", "bake_score.py", "bake.py",
    "package.py", "verify.py", "verify_delivery.py",
)


def embed(template, still, movie, dest):
    page = (HERE / template).read_text(encoding="utf-8")
    for placeholder, content, mime in [
        (still.name, still, "image/jpeg"),
        ("loop.mp4" if template == "loop.template.html" else "opening.mp4", movie, "video/mp4"),
    ]:
        data = base64.b64encode(content.read_bytes()).decode()
        assert page.count(placeholder) == 1
        page = page.replace(placeholder, f"data:{mime};base64,{data}")
    dest.write_text(page, encoding="utf-8")


def pack(folder):
    embed("player.template.html", folder / "poster.jpg", folder / "mobile.mp4", folder / "rabbit.html")
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        for movie in ("loop.mp4", "opening.mp4", "inside.mp4"):
            # A consistent resolution and frame rate keep these easy to share.
            subprocess.run([
                "ffmpeg", "-v", "error", "-y", "-threads", "2", "-i", str(folder / movie),
                "-vf", "fps=30,scale=960:1280:flags=lanczos",
                "-c:v", "libx264", "-threads", "3", "-preset", "fast", "-crf", "20",
                "-maxrate", "4200k", "-bufsize", "6M", "-c:a", "copy", "-movflags", "+faststart",
                str(work / movie)
            ], check=True)
            if movie == "loop.mp4":
                embed("loop.template.html", folder / "cover.jpg", work / movie, folder / "loop.html")
        output = folder / "bunny-blessing.zip"
        with zipfile.ZipFile(output, "w", zipfile.ZIP_DEFLATED, compresslevel=5) as z:
            for name in ("rabbit.html", "canvas.html", "cover.jpg"):
                z.write(folder / name, name)
            # The archive includes the clip once. The separate download above
            # embeds exactly that clip to work without sibling files.
            z.write(HERE / "loop.template.html", "loop.html")
            for movie in ("loop.mp4", "opening.mp4", "inside.mp4"):
                z.write(work / movie, movie)
            z.write(HERE / "README.md", "使用说明.md")
            # Keep local renders, private references and other working files out.
            for name in SOURCES:
                z.write(HERE / name, "source/" + name)
    print("Finished", output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path, default=HERE / "build/film", nargs="?")
    pack(parser.parse_args().folder)
