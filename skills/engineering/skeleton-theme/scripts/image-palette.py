# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow>=11"]
# ///
"""The colours an image is made of, as exact hex values to pick seeds from.

    uv run image-palette.py <image> [colour count, default 32]

Prints one line per colour, most of the image first: hex, share of the
image, OKLCH lightness and chroma. Shrinking and quantizing averages
neighbouring pixels, so a small vivid accent can come out duller than it
looks; its line is still the nearest real colour to start from.
"""

import math
import sys

from PIL import Image


def linear(channel: float) -> float:
    return channel / 12.92 if channel <= 0.04045 else ((channel + 0.055) / 1.055) ** 2.4


def oklch_lightness_and_chroma(red: int, green: int, blue: int) -> tuple[float, float]:
    r, g, b = (linear(channel / 255) for channel in (red, green, blue))
    l = math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
    m = math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
    s = math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
    lightness = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
    a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
    b_axis = 0.0259040371 * l + 0.7827717662 * m - 0.808675778 * s
    return lightness * 100, math.hypot(a, b_axis)


def main() -> None:
    if len(sys.argv) not in (2, 3):
        sys.exit(__doc__)
    colour_count = int(sys.argv[2]) if len(sys.argv) == 3 else 32
    image = Image.open(sys.argv[1]).convert("RGB")
    image.thumbnail((512, 512))
    quantized = image.quantize(colors=colour_count, method=Image.Quantize.MEDIANCUT)
    palette = quantized.getpalette()
    pixel_count = quantized.width * quantized.height
    for count, index in sorted(quantized.getcolors(colour_count), reverse=True):
        red, green, blue = palette[index * 3 : index * 3 + 3]
        lightness, chroma = oklch_lightness_and_chroma(red, green, blue)
        print(
            f"#{red:02X}{green:02X}{blue:02X}  {count / pixel_count:6.1%}  "
            f"L {lightness:5.1f}%  C {chroma:.3f}"
        )


main()
