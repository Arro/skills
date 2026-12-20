# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow>=11"]
# ///
"""The colors an image is made of, as exact hex values to pick seeds from.

    uv run image-palette.py <image> [color count, default 32]
    uv run image-palette.py <image> --deeper <hex> ...

Two lists. First the palette, one line per color, most of the image first:
hex, share of the image, OKLCH lightness, chroma and hue. Then the accents:
the image cut into 256 colors whatever the count, grouped by hue band, each
band with its share and its most chromatic colors, and last the neutrals.
The palette ranks by share, so where one hue fills the picture its small
yellow or green shows only in the accents.

With --deeper, one list per hex in place of those two: the image's colors of
that hex's hue that sit a little deeper than it, nearest in lightness first.
They are what to offer beside a seed whose fill is faint on a light page.

Shrinking and quantizing averages neighboring pixels, so a small vivid
accent can come out duller than it looks; its line is still the nearest
real color to start from.
"""

import math
import re
import sys

from PIL import Image

ACCENT_COLORS = 256
ACCENT_CHROMA = 0.04
ACCENTS_PER_BAND = 5
NEUTRALS_PER_END = 3

# A deeper color keeps the hue within this many degrees, loses no more chroma
# than this, and sits this many points of lightness below, least to most.
DEEPER_HUE = 15
DEEPER_CHROMA = 0.025
DEEPER_LIGHTNESS = (2, 12)

# Hue bands in OKLCH degrees; pink wraps past 360.
BANDS = [
    ("red", 10, 40),
    ("orange", 40, 70),
    ("yellow", 70, 110),
    ("green", 110, 170),
    ("teal", 170, 220),
    ("blue", 220, 270),
    ("violet", 270, 320),
    ("pink", 320, 370),
]

# hex, share of the image (0 to 1), lightness (0 to 100), chroma, hue (degrees)
Color = tuple[str, float, float, float, float]


def linear(channel: float) -> float:
    return channel / 12.92 if channel <= 0.04045 else ((channel + 0.055) / 1.055) ** 2.4


def oklch(red: int, green: int, blue: int) -> tuple[float, float, float]:
    r, g, b = (linear(channel / 255) for channel in (red, green, blue))
    l = math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
    m = math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
    s = math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
    lightness = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
    a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
    b_axis = 0.0259040371 * l + 0.7827717662 * m - 0.808675778 * s
    hue = (math.degrees(math.atan2(b_axis, a)) + 360) % 360
    return lightness * 100, math.hypot(a, b_axis), hue


def palette(image: Image.Image, color_count: int) -> list[Color]:
    quantized = image.quantize(colors=color_count, method=Image.Quantize.MEDIANCUT)
    swatches = quantized.getpalette()
    pixel_count = quantized.width * quantized.height
    colors = []
    for count, index in sorted(quantized.getcolors(color_count), reverse=True):
        red, green, blue = swatches[index * 3 : index * 3 + 3]
        colors.append((f"#{red:02X}{green:02X}{blue:02X}", count / pixel_count, *oklch(red, green, blue)))
    return colors


def line(color: Color) -> str:
    name, share, lightness, chroma, hue = color
    return f"{name}  {share:6.1%}  L {lightness:5.1f}%  C {chroma:.3f}  h {hue:5.1f}"


def deeper(fine: list[Color], seed: str) -> None:
    red, green, blue = (int(seed[i : i + 2], 16) for i in (0, 2, 4))
    lightness, chroma, hue = oklch(red, green, blue)
    least, most = DEEPER_LIGHTNESS
    found = [
        c
        for c in fine
        if min(abs(c[4] - hue), 360 - abs(c[4] - hue)) <= DEEPER_HUE
        and c[3] >= chroma - DEEPER_CHROMA
        and lightness - most <= c[2] <= lightness - least
    ]
    print(
        f"Deeper than #{seed.upper()} (L {lightness:.1f}%, C {chroma:.3f}, h {hue:.1f}), "
        f"hue within {DEEPER_HUE} degrees, from {ACCENT_COLORS} colors, nearest in lightness first:"
    )
    for color in sorted(found, key=lambda c: -c[2]):
        print(f"  {line(color)}")
    if not found:
        print("  none in the image")


def main() -> None:
    args = sys.argv[1:]
    seeds: list[str] = []
    if "--deeper" in args:
        at = args.index("--deeper")
        seeds = [seed.removeprefix("#") for seed in args[at + 1 :]]
        args = args[:at]
        if not seeds or not all(re.fullmatch(r"[0-9A-Fa-f]{6}", seed) for seed in seeds):
            sys.exit(__doc__)
    if len(args) not in (1, 2):
        sys.exit(__doc__)
    color_count = int(args[1]) if len(args) == 2 else 32
    image = Image.open(args[0]).convert("RGB")
    image.thumbnail((512, 512))

    if seeds:
        fine = palette(image, ACCENT_COLORS)
        for seed in seeds:
            deeper(fine, seed)
        return

    for color in palette(image, color_count):
        print(line(color))

    fine = palette(image, ACCENT_COLORS)
    print(f"\nAccents by hue, from {ACCENT_COLORS} colors (chroma {ACCENT_CHROMA} and up), most chromatic first:")
    for name, low, high in BANDS:
        band = [c for c in fine if c[3] >= ACCENT_CHROMA and (low <= c[4] < high or low <= c[4] + 360 < high)]
        label = f"{name} (h {low} to {high % 360})"
        if not band:
            print(f"{label}: none in the image")
            continue
        print(f"{label}: {sum(c[1] for c in band):.1%} of the image")
        for color in sorted(band, key=lambda c: -c[3])[:ACCENTS_PER_BAND]:
            print(f"  {line(color)}")

    neutrals = sorted((c for c in fine if c[3] < ACCENT_CHROMA), key=lambda c: c[2])
    print(f"neutrals (chroma under {ACCENT_CHROMA}): {sum(c[1] for c in neutrals):.1%} of the image, darkest then lightest")
    for color in neutrals[:NEUTRALS_PER_END] + neutrals[NEUTRALS_PER_END:][-NEUTRALS_PER_END:]:
        print(f"  {line(color)}")


main()
