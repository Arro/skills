# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow>=11"]
# ///
"""Where in an image each color sits, to name what a seed is in the picture.

    uv run image-where.py <image> <hex> [<hex> ...] [--sheet out.png]

One line per hex: the share of the image within a small color distance of
it, the middle of those pixels, and the cells of an 8 by 8 grid that hold
the most of them, as x and y percent ranges from the top left with each
cell's share of the color.

--sheet writes a contact sheet, one panel per hex: the pixels near that
hex in full color, the rest of the picture faded to pale gray. Look at it
to name what the color is in the picture.
"""

import math
import sys

from PIL import Image, ImageDraw, ImageFont, ImageOps

PANEL = 400  # longest side of the picture as measured and as drawn, in pixels
NEAR = 0.05  # OKLab distance that counts as the same color
GRID = 8
CELLS = 3
SHEET_COLUMNS = 3
LABEL = 28


def linear(channel: float) -> float:
    return channel / 12.92 if channel <= 0.04045 else ((channel + 0.055) / 1.055) ** 2.4


def oklab(rgb: tuple[int, int, int]) -> tuple[float, float, float]:
    r, g, b = (linear(channel / 255) for channel in rgb)
    l = math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
    m = math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
    s = math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
    return (
        0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
        1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
        0.0259040371 * l + 0.7827717662 * m - 0.808675778 * s,
    )


def rgb_of(value: str) -> tuple[int, int, int]:
    digits = value.lstrip("#")
    if len(digits) != 6:
        sys.exit(f"Not a hex color: {value}")
    try:
        return int(digits[0:2], 16), int(digits[2:4], 16), int(digits[4:6], 16)
    except ValueError:
        sys.exit(f"Not a hex color: {value}")


def span(index: int) -> str:
    return f"{round(index * 100 / GRID)} to {round((index + 1) * 100 / GRID)}%"


def main() -> None:
    args = sys.argv[1:]
    sheet_path = None
    if "--sheet" in args:
        at = args.index("--sheet")
        if at + 1 >= len(args):
            sys.exit(__doc__)
        sheet_path = args[at + 1]
        del args[at : at + 2]
    if len(args) < 2:
        sys.exit(__doc__)

    seeds = [rgb_of(value) for value in args[1:]]
    image = Image.open(args[0]).convert("RGB")
    image.thumbnail((PANEL, PANEL))
    width, height = image.size
    data = image.tobytes()
    pixels = [(data[at], data[at + 1], data[at + 2]) for at in range(0, len(data), 3)]
    lab_of: dict[tuple[int, int, int], tuple[float, float, float]] = {}
    labs = []
    for pixel in pixels:
        if pixel not in lab_of:
            lab_of[pixel] = oklab(pixel)
        labs.append(lab_of[pixel])

    faded = Image.blend(ImageOps.grayscale(image).convert("RGB"), Image.new("RGB", image.size, "white"), 0.75)
    panels = []
    for rgb in seeds:
        name = "#%02X%02X%02X" % rgb
        seed = oklab(rgb)
        near = [math.dist(lab, seed) <= NEAR for lab in labs]
        count = sum(near)
        share = count / len(pixels)
        if count == 0:
            print(f"{name}  not in the image")
        else:
            cells: dict[tuple[int, int], int] = {}
            sum_x = sum_y = 0
            for index, hit in enumerate(near):
                if hit:
                    x, y = index % width, index // width
                    sum_x += x
                    sum_y += y
                    cell = (x * GRID // width, y * GRID // height)
                    cells[cell] = cells.get(cell, 0) + 1
            most = sorted(cells.items(), key=lambda item: -item[1])[:CELLS]
            where = ", ".join(f"x {span(cx)} y {span(cy)} ({hits / count:.0%})" for (cx, cy), hits in most)
            print(
                f"{name}  {share:5.1%} of the image, centered x {sum_x / count / width:.0%} y {sum_y / count / height:.0%}; "
                f"most in {where}"
            )
        if sheet_path:
            mask = Image.frombytes("L", image.size, bytes(255 if hit else 0 for hit in near))
            panel = Image.new("RGB", (width, height + LABEL), "white")
            panel.paste(Image.composite(image, faded, mask), (0, LABEL))
            draw = ImageDraw.Draw(panel)
            draw.rectangle((4, 4, LABEL - 4, LABEL - 4), fill=rgb, outline="black")
            draw.text((LABEL + 4, 5), f"{name}  {share:.1%}", fill="black", font=ImageFont.load_default(size=16))
            panels.append(panel)

    if sheet_path:
        columns = min(SHEET_COLUMNS, len(panels))
        rows = math.ceil(len(panels) / columns)
        gap = 8
        sheet = Image.new("RGB", (columns * (width + gap) + gap, rows * (height + LABEL + gap) + gap), "white")
        for index, panel in enumerate(panels):
            sheet.paste(panel, (gap + (index % columns) * (width + gap), gap + (index // columns) * (height + LABEL + gap)))
        sheet.save(sheet_path)
        print(f"Sheet: {sheet_path}", file=sys.stderr)


main()
