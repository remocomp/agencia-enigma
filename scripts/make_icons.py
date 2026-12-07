"""Draws the app icon: Lupa the owl's eyes behind a magnifying glass, on the agency's ink blue."""
from pathlib import Path
from PIL import Image, ImageDraw

out = Path(__file__).resolve().parent.parent / "app" / "icons"
out.mkdir(parents=True, exist_ok=True)
for size in (192, 512):
    S = 4
    W = size * S
    s = W / 512
    im = Image.new("RGB", (W, W), "#1F2340")
    d = ImageDraw.Draw(im)
    d.ellipse([86 * s, 120 * s, 426 * s, 470 * s], fill="#C97B3F")
    d.polygon([(110 * s, 170 * s), (256 * s, 110 * s), (402 * s, 170 * s), (256 * s, 190 * s)], fill="#7A5236")
    for cx in (190, 322):
        d.ellipse([(cx - 58) * s, 220 * s, (cx + 58) * s, 336 * s], fill="#FFF8EC")
        d.ellipse([(cx - 22) * s, 258 * s, (cx + 22) * s, 302 * s], fill="#1F2340")
    d.ellipse([254 * s, 204 * s, 390 * s, 352 * s], outline="#F2B33D", width=int(16 * s))
    d.line([(372 * s, 336 * s), (430 * s, 400 * s)], fill="#6B4423", width=int(26 * s))
    d.polygon([(236 * s, 330 * s), (276 * s, 330 * s), (256 * s, 368 * s)], fill="#F2B33D")
    im.resize((size, size), Image.LANCZOS).save(out / f"icon-{size}.png")
print("icons written")
