"""Traces the portrait crop (face + phone) into one-colour vector paths: build/src/portrait-trace.svg.

Run whenever build/src/portrait-face.png changes:
    python -m pip install --user vtracer==1.0.0 pillow
    python build/portrait.py
Then `npm run posters` turns the trace into assets/01b-portrait.svg and docs/img/portrait.svg.
"""
import argparse
import pathlib
import re

import vtracer
from PIL import Image, ImageFilter, ImageOps

HERE = pathlib.Path(__file__).resolve().parent
SRC = HERE / "src" / "portrait-face.png"

ap = argparse.ArgumentParser()
ap.add_argument("--scale", type=int, default=2, help="trace at Nx for smoother curves")
ap.add_argument("--threshold", type=int, default=96, help="0-255 on the cyan (blue) channel; higher = less cyan")
ap.add_argument("--speckle", type=int, default=4, help="drop islands smaller than this many traced pixels")
ap.add_argument("--blur", type=float, default=0.4)
ap.add_argument("--median", type=int, default=0, help="median filter size, 0 = off")
ap.add_argument("--precision", type=int, default=0, help="decimal places in path data")
ap.add_argument("--out", default=str(HERE / "src" / "portrait-trace.svg"))
ARGS = ap.parse_args()


def prepare(path: pathlib.Path) -> Image.Image:
    im = Image.open(path).convert("RGB")
    # The artwork is cyan on black, so the blue channel carries the whole picture.
    tone = im.split()[2]
    tone = tone.resize((tone.width * ARGS.scale, tone.height * ARGS.scale), Image.LANCZOS)
    if ARGS.median:
        tone = tone.filter(ImageFilter.MedianFilter(ARGS.median))
    if ARGS.blur:
        tone = tone.filter(ImageFilter.GaussianBlur(ARGS.blur))
    # vtracer's binary mode traces dark pixels, so cyan areas become black here.
    mask = tone.point(lambda v: 0 if v >= ARGS.threshold else 255, mode="L")
    return ImageOps.expand(mask, border=2, fill=255).convert("RGBA")


def main() -> None:
    img = prepare(SRC)
    cfg = vtracer.Config(
        clustering="binary",
        filter_speckle=ARGS.speckle,
        mode="spline",
        corner_threshold=60,
        length_threshold=4.0,
        splice_threshold=45,
        path_precision=ARGS.precision,
    )
    svg = cfg.convert_pixels(img.tobytes(), img.width, img.height)
    # Keep geometry only; colour comes from posters.mjs and the site CSS.
    paths = [f'<path d="{d}"/>' for d in re.findall(r'<path[^>]*\sd="([^"]+)"', svg)]
    out = pathlib.Path(ARGS.out)
    out.write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {img.width} {img.height}">\n' + "\n".join(paths) + "\n</svg>\n",
        encoding="utf-8",
    )
    print(f"{out.name}: {len(paths)} paths, {out.stat().st_size // 1024} KB, {img.width}x{img.height}")


if __name__ == "__main__":
    main()
