"""Check the cover CLI and the finished artwork shipped with the skill."""

import os
import random
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile

from PIL import Image, ImageChops


ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / "skills/wechat-red-packet-cover"
TOOL = SKILL / "scripts/cover_tool.py"
SIZE = (957, 1278)


class CoverAssetTest(unittest.TestCase):
    def test_finished_covers_ship_unmodified(self):
        covers = sorted((SKILL / "assets/covers").glob("*.jpg"))
        self.assertTrue(covers)
        with ZipFile(ROOT / "dist" / f"{SKILL.name}.skill") as bundle:
            for cover in covers:
                with self.subTest(cover=cover.name):
                    entry = cover.relative_to(SKILL.parent).as_posix()
                    self.assertEqual(bundle.read(entry), cover.read_bytes())
                    self.assertLessEqual(cover.stat().st_size, 500_000)
                    with Image.open(cover) as image:
                        image.load()
                        self.assertEqual((image.format, image.mode, image.size), ("JPEG", "RGB", SIZE))
                        self.assertEqual(image.getexif().get(274, 1), 1)


class CoverToolTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.source = self.root / "原图.png"
        self.cover = self.root / "cover.jpg"

    def cli(self, *args, success=True, needs_font=False):
        result = subprocess.run(
            [sys.executable, "-B", TOOL, *args], cwd=self.root,
            capture_output=True, text=True, timeout=30,
        )
        if needs_font and "No Chinese font found" in result.stderr:
            self.skipTest("No Chinese font found")
        self.assertNotIn("Traceback", result.stderr)
        self.assertEqual(result.returncode == 0, success, result.stdout + result.stderr)

    def test_center_crop_and_white_background(self):
        wide = Image.new("RGBA", (957, 426), "red")
        wide.paste("blue", (319, 0, 638, 426))
        wide.paste((0, 0, 0, 0), (425, 150, 530, 275))
        wide.save(self.source)
        self.cli("export", self.source, self.cover)
        with Image.open(self.cover) as image:
            self.assertEqual((image.format, image.size, image.mode), ("JPEG", SIZE, "RGB"))
            for x in (20, 936):
                r, g, b = image.getpixel((x, 639))
                self.assertGreater(b - max(r, g), 220)
            self.assertGreater(min(image.getpixel((478, 639))), 245)

    def test_exif_rotation(self):
        landscape = Image.new("RGB", (426, 319), "black")
        landscape.paste("white", (0, 0, 213, 319))
        exif = Image.Exif()
        exif[274] = 6  # Rotate 90 degrees clockwise.
        landscape.save(self.source, exif=exif)
        self.cli("export", self.source, self.cover)
        with Image.open(self.cover) as image:
            self.assertGreater(min(image.getpixel((200, 100))), 245)
            self.assertLess(max(image.getpixel((200, 1178))), 10)

    def test_noisy_image_fits_byte_limit(self):
        data = random.Random(42).randbytes(SIZE[0] * SIZE[1] * 3)
        Image.frombytes("RGB", SIZE, data).save(self.source)
        self.cli("export", self.source, self.cover)
        self.assertLessEqual(self.cover.stat().st_size, 500_000)
        with Image.open(self.cover) as image:
            self.assertEqual(image.size, SIZE)
            image.load()

    def test_overwrite_protection(self):
        source = self.root / "input.jpg"
        Image.new("RGB", (100, 100), "red").save(source)
        original = source.read_bytes()
        alias = self.root / "alias.jpg"
        os.link(source, alias)
        for target in (source, alias):
            self.cli("export", source, target, "--force", success=False)
            self.assertEqual(target.read_bytes(), original)
        self.cover.write_bytes(b"keep")
        self.cli("export", source, self.cover, success=False)
        self.assertEqual(self.cover.read_bytes(), b"keep")
        self.cli("export", source, self.cover, "--force")
        self.assertEqual(source.read_bytes(), original)
        with Image.open(self.cover) as image:
            self.assertEqual(image.size, SIZE)

    def test_preview(self):
        source = Image.new("RGB", SIZE, "teal")
        source.save(self.source)
        avatar = self.root / "avatar.png"
        photo = Image.new("RGBA", (78, 78), "magenta")
        photo.paste((255, 0, 0, 0), (30, 30, 48, 48))
        photo.save(avatar)
        original = avatar.read_bytes()
        preview = self.root / "preview.png"
        self.cli(
            "preview", self.source, preview, "--avatar", avatar,
            "--name", "小明", "--greeting", "新年快乐", needs_font=True,
        )
        with Image.open(preview) as image:
            self.assertEqual((image.format, image.size), ("PNG", SIZE))
            rgb = image.convert("RGB")
            header = rgb.crop((0, 0, SIZE[0], 130))
            colors = {color for _, color in header.getcolors(header.width * header.height)}
            self.assertIn((255, 0, 255), colors)
            self.assertNotIn((255, 0, 0), colors)
            diff = ImageChops.difference(source, rgb)
            self.assertIsNotNone(diff.crop((0, 130, 957, 250)).getbbox())
            self.assertIsNone(diff.crop((0, 300, 957, 750)).getbbox())
            self.assertIsNotNone(diff.crop((0, 850, 957, 1278)).getbbox())

        self.cli("export", preview, self.cover, success=False)
        self.assertFalse(self.cover.exists())
        self.cli("preview", self.source, avatar, "--avatar", avatar, "--force", success=False)
        self.assertEqual(avatar.read_bytes(), original)

    def test_preview_rejects_text_that_does_not_fit(self):
        Image.new("RGB", SIZE, "teal").save(self.source)
        too_long = self.root / "long.png"
        self.cli("preview", self.source, too_long, "--greeting", "福" * 200,
                 success=False, needs_font=True)
        self.assertFalse(too_long.exists())

    def test_seal_only_changes_avatar(self):
        cover = SKILL / "assets/covers/xian-changan.jpg"
        plain = self.root / "plain.png"
        sealed = self.root / "sealed.png"
        self.cli("preview", cover, plain, needs_font=True)
        self.cli("preview", cover, sealed, "--seal", "安", needs_font=True)
        with Image.open(plain) as first, Image.open(sealed) as second:
            changes = ImageChops.difference(first, second).getbbox()
            self.assertIsNotNone(changes)
            self.assertLessEqual(changes[3], 130)
            self.assertLessEqual(changes[2] - changes[0], 78)

    def test_seal_rejects_multiple_characters_and_avatar_conflict(self):
        Image.new("RGB", SIZE, "teal").save(self.source)
        output = self.root / "invalid.png"
        self.cli("preview", self.source, output, "--seal", "安", "--avatar", self.source,
                 success=False)
        for invalid in ("长安", " ", ""):
            self.cli("preview", self.source, output, "--seal", invalid, success=False,
                     needs_font=True)
        self.assertFalse(output.exists())

    def test_invalid_arguments(self):
        Image.new("RGB", SIZE, "teal").save(self.source)
        self.cli("export", self.source, self.root / "wrong.png", success=False)
        self.cli("preview", self.source, self.cover, success=False)
        self.assertFalse(self.cover.exists())
        self.assertFalse((self.root / "wrong.png").exists())


if __name__ == "__main__":
    unittest.main()
