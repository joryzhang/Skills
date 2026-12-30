#!/usr/bin/env python3
"""Prepare a static cover and produce a clearly illustrative red-packet preview."""

import argparse
from io import BytesIO
from pathlib import Path
import sys

try:
    from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont, ImageOps
    from PIL.PngImagePlugin import PngInfo
except ImportError:
    sys.exit("Pillow is required: python3 -m pip install 'Pillow>=10'")

SIZE = (957, 1278)
LIMIT = 500_000
PREVIEW_TAG = "wechat-red-packet-cover.preview"


def load_cover(path):
    with Image.open(path) as original:
        if original.info.get(PREVIEW_TAG):
            raise ValueError("This is a simulated preview. Use the original cover instead.")
        image = ImageOps.exif_transpose(original).convert("RGBA")
    image = ImageOps.fit(image, SIZE, method=Image.Resampling.LANCZOS, centering=(0.5, 0.5))
    background = Image.new("RGBA", SIZE, "white")
    return Image.alpha_composite(background, image).convert("RGB")


def check_output(target, force, *sources):
    path = Path(target)
    if path.is_symlink():
        raise ValueError("Output must not be a symbolic link")
    if not path.exists():
        return
    if any(path.samefile(source) for source in sources if source):
        raise ValueError("Input and output must be different files")
    if not force or not path.is_file():
        raise ValueError(f"Output exists: {target}. Use a new file or --force to replace a file.")


def write_output(target, data, force):
    path = Path(target)
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("wb" if force else "xb") as output:
        output.write(data)


def export(source, target, force=False):
    check_output(target, force, source)
    if Path(target).suffix.lower() not in (".jpg", ".jpeg"):
        raise ValueError("Export output must end in .jpg or .jpeg")
    image = load_cover(source)
    best = None
    # Encoding sizes are not guaranteed to be monotonic; choose the highest
    # quality that actually fits, without assuming a binary-search ordering.
    for quality in range(95, 19, -1):
        buf = BytesIO()
        # Optimizing high-entropy 4:4:4 images can exhaust Pillow's JPEG buffer.
        image.save(buf, format="JPEG", quality=quality, optimize=quality < 90,
                   subsampling=0 if quality >= 90 else 2)
        if buf.tell() <= LIMIT:
            best = (quality, buf.getvalue())
            break
    if best is None:
        raise ValueError("Cannot fit this image within 500,000 bytes at acceptable quality")
    write_output(target, best[1], force)
    print(f"Exported {target}: {SIZE[0]}x{SIZE[1]}, {len(best[1])} bytes, JPEG quality {best[0]}")


def font_path(user_font):
    if user_font:
        if not Path(user_font).is_file():
            raise ValueError(f"Font not found: {user_font}")
        return user_font
    paths = [
        "/System/Library/Fonts/PingFang.ttc",
        "/System/Library/Fonts/STHeiti Light.ttc",
        "C:/Windows/Fonts/msyh.ttc",
        "C:/Windows/Fonts/simhei.ttf",
        "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
        "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc",
        "/usr/share/fonts/opentype/noto/NotoSansCJKsc-Regular.otf",
    ]
    return next((p for p in paths if Path(p).is_file()), None)


def fit_label(text, font, size, max_width):
    if "\n" in text or "\r" in text:
        raise ValueError("Nickname and greeting must each fit on one line")
    for point_size in range(size, 19, -1):
        face = ImageFont.truetype(font, point_size)
        if face.getlength(text) <= max_width:
            return face
    raise ValueError("Nickname or greeting is too long for this preview")


def seal_avatar(text, font):
    """Typeset a single gold character on a cinnabar seal for the mockup."""
    if len(text) != 1 or not text.isprintable() or text.isspace():
        raise ValueError("A seal must contain one visible character")
    seal = Image.new("RGBA", (312, 312), "#ae2619")
    draw = ImageDraw.Draw(seal)
    draw.ellipse((3, 3, 308, 308), outline="#f9cb7b", width=9)
    draw.ellipse((22, 22, 289, 289), outline="#edaa55", width=3)
    face = ImageFont.truetype(font, 184)
    x0, y0, x1, y1 = face.getbbox(text)
    draw.text((156 - (x0 + x1) / 2, 156 - (y0 + y1) / 2), text,
              font=face, fill="#ffe1a0")
    return seal.resize((78, 78), Image.Resampling.LANCZOS)


def draw_header(image, name, greeting, avatar, font, seal):
    w = image.width
    name_font = fit_label(name, font, 40, w - 196)
    greeting_font = fit_label(greeting, font, 44, w - 96)
    left = round((w - 78 - (20 + name_font.getlength(name) if name else 0)) / 2)
    photo = Image.new("RGBA", (78, 78), "#ffebc6")
    if seal is not None:
        photo = seal_avatar(seal, font)
    elif avatar:
        with Image.open(avatar) as original:
            photo = ImageOps.fit(ImageOps.exif_transpose(original).convert("RGBA"), photo.size,
                                 method=Image.Resampling.LANCZOS)
    else:
        icon = ImageDraw.Draw(photo)
        icon.ellipse((25, 14, 53, 42), fill="#bc643e")
        icon.ellipse((12, 43, 66, 94), fill="#bc643e")
    mask = Image.new("L", (234, 234))
    ImageDraw.Draw(mask).ellipse((0, 0, 233, 233), fill=255)
    mask = mask.resize(photo.size, Image.Resampling.LANCZOS)
    image.paste(photo, (left, 52), ImageChops.multiply(mask, photo.getchannel("A")))

    # Keep labels readable on both dark paintings and light photographs.
    brightness = image.crop((w // 4, 52, 3 * w // 4, 220)).convert("L").resize((1, 1)).getpixel((0, 0))
    ink, outline = ("#fff8e7", "#58241a") if brightness < 150 else ("#331b17", "#fff8e7")
    draw = ImageDraw.Draw(image)
    draw.text((left + 98, 89), name, font=name_font, fill=ink, anchor="lm",
              stroke_width=1, stroke_fill=outline)
    draw.text((w // 2, 185), greeting, font=greeting_font, fill=ink, anchor="mm",
              stroke_width=1, stroke_fill=outline)


def draw_pocket(image, font):
    """Draw the illustrative flap and button at double resolution for smooth curves."""
    top = 900
    w, h = 2 * image.width, 2 * (image.height - top)
    cx, cy, radius = w // 2, 2 * (1100 - top), 224
    layer = Image.new("RGBA", (w, h))
    curve = [(x, round(cy - 220 * ((x - cx) / cx) ** 2)) for x in range(w)]
    mask = Image.new("L", layer.size)
    ImageDraw.Draw(mask).polygon(curve + [(w, h), (0, h)], fill=255)
    gradient = Image.linear_gradient("L")
    red = ImageOps.colorize(gradient, "#f04837", "#c92225")
    layer.paste(red.resize(layer.size), (0, 0), mask)
    ImageDraw.Draw(layer).line(curve, fill="#ff9e5e", width=7)

    side = 2 * radius
    circle = Image.new("L", (side, side))
    ImageDraw.Draw(circle).ellipse((0, 0, side-1, side-1), fill=255)
    shadow = Image.new("RGBA", layer.size)
    shadow.paste((89, 14, 0, 145), (cx-radius, cy-radius+21, cx+radius, cy+radius+21), circle)
    layer.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(16)))
    gold = ImageOps.colorize(gradient, "#ffdf8c", "#f6b04a")
    layer.paste(gold.resize(circle.size), (cx-radius, cy-radius), circle)
    draw = ImageDraw.Draw(layer)
    draw.ellipse((cx-radius, cy-radius, cx+radius-1, cy+radius-1), outline="#ffe9ac", width=7)
    draw.text((cx, cy-8), "开", font=ImageFont.truetype(font, 218), anchor="mm",
              fill="#632718", stroke_width=5)
    image.alpha_composite(layer.resize((image.width, image.height - top), Image.Resampling.LANCZOS),
                          dest=(0, top))


def preview(source, target, name, greeting, font, avatar=None, force=False, seal=None):
    check_output(target, force, source, avatar)
    if Path(target).suffix.lower() != ".png":
        raise ValueError("Preview output must end in .png")
    selected_font = font_path(font)
    if not selected_font:
        raise ValueError("No Chinese font found. Supply --font /path/to/chinese-font.ttf")
    image = load_cover(source).convert("RGBA")
    w, h = image.size
    draw_header(image, name, greeting, avatar, selected_font, seal)
    draw_pocket(image, selected_font)
    info = PngInfo()
    info.add_text(PREVIEW_TAG, "1")
    buf = BytesIO()
    image.convert("RGB").save(buf, format="PNG", pnginfo=info, optimize=True)
    write_output(target, buf.getvalue(), force)
    print(f"Preview saved {target} ({w}x{h}); illustrative, not an official WeChat preview")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    exp = sub.add_parser("export", help="Crop and export a compliant-size JPEG")
    prev = sub.add_parser("preview", help="Overlay an illustrative red packet interface")
    for command in (exp, prev):
        command.add_argument("input")
        command.add_argument("output")
        command.add_argument("--force", action="store_true", help="Replace an existing output file")
    portrait = prev.add_mutually_exclusive_group()
    portrait.add_argument("--avatar", help="Local avatar image for the preview only")
    portrait.add_argument("--seal", help="One character for a red and gold seal avatar")
    prev.add_argument("--name", default="微信用户")
    prev.add_argument("--greeting", default="恭喜发财，大吉大利")
    prev.add_argument("--font")
    args = parser.parse_args()
    try:
        if args.command == "export":
            export(args.input, args.output, args.force)
        else:
            preview(args.input, args.output, args.name, args.greeting, args.font,
                    avatar=args.avatar, force=args.force, seal=args.seal)
    except (ValueError, OSError, Image.DecompressionBombError) as exc:
        parser.exit(1, f"Error: {exc}\n")


if __name__ == "__main__":
    main()
