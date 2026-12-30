"""Pack the video player, finished films and standalone canvas without a server."""
import argparse
import base64
from pathlib import Path
import zipfile
import subprocess
import tempfile

HERE = Path(__file__).resolve().parent


def pack(folder):
    page = (HERE / "player.template.html").read_text(encoding="utf-8")
    for placeholder, content, mime in [
        ("poster.jpg", "poster.jpg", "image/jpeg"),
        ("opening.mp4", "mobile.mp4", "video/mp4"),
    ]:
        data = base64.b64encode((folder / content).read_bytes()).decode()
        assert page.count(placeholder) == 1
        page = page.replace(placeholder, f"data:{mime};base64,{data}")
    (folder / "rabbit.html").write_text(page, encoding="utf-8")
    names = ["rabbit.html", "canvas.html", "cover.jpg"]
    with zipfile.ZipFile(folder / "bunny-blessing.zip", "w", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for name in names:
            z.write(folder / name, name)
        # Keep the high-rate originals alongside the zip. Limit the download
        # editions to phone-friendly bitrates without dropping frames or resizing.
        with tempfile.TemporaryDirectory() as tmp:
            for movie in ("opening.mp4", "inside.mp4"):
                dest = Path(tmp) / movie
                subprocess.run([
                    "ffmpeg", "-v", "error", "-y", "-threads", "2", "-i", str(folder / movie),
                    "-c:v", "libx264", "-threads", "3", "-preset", "fast", "-crf", "20",
                    "-maxrate", "7700k", "-bufsize", "11M", "-c:a", "copy", "-movflags", "+faststart",
                    str(dest)
                ], check=True)
                z.write(dest, movie)
        z.write(HERE / "README.md", "使用说明.md")
        for src in sorted(HERE.iterdir()):
            if src.is_file() and not src.name.startswith("."):
                z.write(src, "source/" + src.name)
    print("Finished", folder / "bunny-blessing.zip")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path, default=HERE / "build/film", nargs="?")
    pack(parser.parse_args().folder)
