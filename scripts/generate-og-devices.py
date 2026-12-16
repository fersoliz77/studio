"""Build the Open Graph device montage from the portfolio's own screenshots.

Requires Pillow and NumPy. The generated PNG is committed; these dependencies
are not needed to build or deploy the Next.js site.
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "og" / "devices.png"
WIDTH, HEIGHT = 740, 480


def polygon_image(source: Image.Image, corners: list[tuple[int, int]]) -> Image.Image:
    """Project the source rectangle onto four destination points (TL, TR, BR, BL)."""
    w, h = source.size
    destination = np.array(corners, dtype=float)
    original = np.array([(0, 0), (w, 0), (w, h), (0, h)], dtype=float)
    rows, values = [], []
    for (x, y), (u, v) in zip(destination, original):
        rows.append([x, y, 1, 0, 0, 0, -u * x, -u * y])
        values.append(u)
        rows.append([0, 0, 0, x, y, 1, -v * x, -v * y])
        values.append(v)
    a, b, c, d, e, f, g, h = np.linalg.solve(rows, values)
    projected = source.transform(
        (WIDTH, HEIGHT),
        Image.Transform.PERSPECTIVE,
        (a, b, c, d, e, f, g, h),
        Image.Resampling.BICUBIC,
    ).convert("RGBA")
    mask = Image.new("L", (WIDTH, HEIGHT))
    ImageDraw.Draw(mask).polygon(corners, fill=255)
    projected.putalpha(mask)
    return projected


def main() -> None:
    canvas = Image.new("RGBA", (WIDTH, HEIGHT))
    glow = Image.new("RGBA", (WIDTH, HEIGHT))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((95, 70, 720, 425), fill=(0, 211, 255, 70))
    canvas.alpha_composite(glow.filter(ImageFilter.GaussianBlur(55)))

    shadow = Image.new("RGBA", (WIDTH, HEIGHT))
    sd = ImageDraw.Draw(shadow)
    sd.ellipse((73, 372, 702, 434), fill=(0, 0, 0, 170))
    canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(24)))

    draw = ImageDraw.Draw(canvas)
    # Screen housing and cyan edge. The perspective is the visual anchor.
    draw.polygon([(192, 43), (645, 7), (660, 316), (145, 351)], fill="#06101c")
    draw.line([(192, 43), (645, 7), (660, 316), (145, 351), (192, 43)], fill="#648eaa", width=2, joint="curve")
    draw.polygon([(201, 55), (635, 20), (648, 303), (161, 336)], fill="#071623")

    dashboard = Image.open(ROOT / "public" / "og" / "dashboard-dark.png").convert("RGB")
    canvas.alpha_composite(polygon_image(dashboard, [(207, 61), (630, 28), (641, 295), (169, 327)]))
    draw = ImageDraw.Draw(canvas)
    draw.line([(210, 65), (630, 32)], fill=(149, 242, 255, 65), width=2)

    # The keyboard deck gives the screen a physical laptop silhouette.
    draw.polygon([(146, 351), (662, 316), (705, 373), (81, 410)], fill="#102a3a")
    deck_mask = Image.new("L", (WIDTH, HEIGHT))
    ImageDraw.Draw(deck_mask).polygon([(158, 355), (650, 322), (686, 365), (102, 393)], fill=255)
    metal = Image.new("RGBA", (WIDTH, HEIGHT))
    md = ImageDraw.Draw(metal)
    for y in range(316, 411):
        t = (y - 316) / 95
        md.line((55, y, 714, y), fill=(int(17 + 35 * t), int(46 + 48 * t), int(63 + 56 * t), 255))
    canvas.paste(metal, (0, 0), deck_mask)
    draw = ImageDraw.Draw(canvas)
    draw.line([(145, 352), (661, 318)], fill="#4b8caa", width=3)
    draw.line([(81, 409), (705, 373)], fill="#86a9b7", width=2)
    draw.polygon([(81, 410), (705, 373), (693, 382), (91, 419)], fill="#34576c")
    # Key rows recede towards the hinge.
    for row in range(2):
        left_top = (173 - row * 19, 361 + row * 11)
        right_top = (632 + row * 9, 331 + row * 11)
        for key in range(15):
            t = key / 15
            x = left_top[0] + (right_top[0] - left_top[0]) * t
            y = left_top[1] + (right_top[1] - left_top[1]) * t
            draw.line((x, y, x + 18, y - 1), fill=(8, 29, 43, 240), width=4)
            draw.line((x, y - 2, x + 18, y - 3), fill=(100, 161, 184, 160), width=1)
    draw.polygon([(337, 385), (465, 379), (476, 395), (324, 403)], outline="#718f9d", width=1)
    draw.line([(91, 414), (683, 378)], fill="#a4cedc", width=2)

    # The real app screen is placed inside an independent glossy phone body.
    phone = Image.new("RGBA", (202, 368))
    pd = ImageDraw.Draw(phone)
    pd.rounded_rectangle((2, 2, 199, 365), radius=29, fill="#020812", outline="#82daf0", width=3)
    pd.rounded_rectangle((9, 9, 192, 358), radius=23, fill="#081522")
    app = Image.open(ROOT / "public" / "og" / "fly-app.png").convert("RGBA")
    app = app.resize((174, 342), Image.Resampling.LANCZOS)
    mask = Image.new("L", app.size)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, 173, 341), radius=19, fill=255)
    phone.paste(app, (14, 13), mask)
    pd = ImageDraw.Draw(phone)
    pd.rounded_rectangle((76, 14, 126, 20), radius=4, fill="#031019")
    pd.line((9, 24, 9, 329), fill=(141, 223, 247, 150), width=2)
    phone = phone.rotate(-5, Image.Resampling.BICUBIC, expand=True)
    phone_shadow = Image.new("RGBA", phone.size)
    ImageDraw.Draw(phone_shadow).rounded_rectangle((6, 6, phone.width - 6, phone.height - 6), radius=30, fill=(0, 0, 0, 150))
    canvas.alpha_composite(phone_shadow.filter(ImageFilter.GaussianBlur(16)), (516, 34))
    canvas.alpha_composite(phone, (516, 26))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(OUT, optimize=True)
    print(OUT)


if __name__ == "__main__":
    main()
