"""Generate the unified platform icons (dark navy, dimensional, Persian-party).

Outputs:
  icons/{icon-192,icon-512,icon-maskable-512,apple-touch-icon}.png
  mafia/icons/*, spyfall/icons/*

Run: python tools/gen-platform-icons.py
"""
import math
import os
from PIL import Image, ImageDraw, ImageFilter

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIZE = 1024
NAVY = (7, 11, 20, 255)
CYAN = (84, 214, 232)
AMBER = (243, 180, 85)
GREEN = (72, 217, 154)
RED = (240, 106, 91)
PURPLE = (155, 135, 245)


def rounded_mask(size, radius):
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, size - 1, size - 1], radius=radius, fill=255
    )
    return mask


def glow_canvas():
    """Navy rounded square with two soft accent glows."""
    canvas = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    grad = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    px = grad.load()
    for y in range(SIZE):
        for x in range(SIZE):
            dx, dy = (x - 760) / 620, (y - 140) / 620
            a = max(0.0, 1.0 - math.sqrt(dx * dx + dy * dy))
            dx2, dy2 = (x - 200) / 720, (y - 900) / 720
            b = max(0.0, 1.0 - math.sqrt(dx2 * dx2 + dy2 * dy2))
            r = int(CYAN[0] * a * 0.30 + PURPLE[0] * b * 0.22)
            g = int(CYAN[1] * a * 0.30 + PURPLE[1] * b * 0.22)
            bl = int(CYAN[2] * a * 0.30 + PURPLE[2] * b * 0.22)
            px[x, y] = (r, g, bl, int(255 * min(0.35, a * 0.32 + b * 0.25)))
    canvas.alpha_composite(grad)
    body = Image.new("RGBA", (SIZE, SIZE), NAVY)
    canvas.alpha_composite(body)
    return canvas


def card_layer(size, fill, radius, edge=(255, 255, 255, 70)):
    card = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(card)
    pad = int(size * 0.10)
    d.rounded_rectangle(
        [pad, pad, size - pad, size - pad],
        radius=radius,
        fill=fill + (255,),
        outline=edge,
        width=max(2, size // 90),
    )
    # inner top highlight
    d.rounded_rectangle(
        [pad + size * 0.06, pad + size * 0.05, size - pad - size * 0.06, pad + size * 0.30],
        radius=radius // 2,
        fill=(255, 255, 255, 34),
    )
    return card


def place_rotated(canvas, card, angle, center, scale=1.0):
    size = int(card.width * scale)
    layer = card.resize((size, size), Image.LANCZOS).rotate(angle, resample=Image.BICUBIC, expand=True)
    x = int(center[0] - layer.width / 2)
    y = int(center[1] - layer.height / 2)
    # soft shadow
    shadow = Image.new("RGBA", layer.size, (0, 0, 0, 0))
    alpha = layer.split()[3]
    shadow.putalpha(alpha)
    shadow = shadow.filter(ImageFilter.GaussianBlur(18))
    canvas.alpha_composite(shadow, (x + 14, y + 22))
    canvas.alpha_composite(layer, (x, y))


def icon_root(size_out, content_scale=1.0):
    canvas = glow_canvas()
    card = card_layer(430, CYAN, 92)
    place_rotated(canvas, card, 12, (SIZE * 0.5, SIZE * 0.5), content_scale)
    card2 = card_layer(400, AMBER, 84)
    place_rotated(canvas, card2, -10, (SIZE * 0.60, SIZE * 0.44), content_scale)
    card3 = card_layer(340, GREEN, 72)
    place_rotated(canvas, card3, 6, (SIZE * 0.40, SIZE * 0.62), content_scale)
    # three tiny dots echo the platform logo
    d = ImageDraw.Draw(canvas)
    for i, color in enumerate([CYAN, AMBER, GREEN]):
        cx = SIZE * 0.5 + (i - 1) * SIZE * 0.11
        d.ellipse([cx - 12, SIZE * 0.80, cx + 12, SIZE * 0.80 + 24], fill=color + (220,))
    return canvas


def icon_mafia(size_out):
    canvas = glow_canvas()
    d = ImageDraw.Draw(canvas)
    cx, cy = SIZE * 0.5, SIZE * 0.55
    # fedora: brim, dome, band
    d.ellipse([cx - 350, cy + 90, cx + 350, cy + 260], fill=(243, 180, 85, 255), outline=(255, 255, 255, 90), width=10)
    d.chord([cx - 250, cy - 270, cx + 250, cy + 170], 180, 360, fill=(243, 180, 85, 255), outline=(255, 255, 255, 90), width=10)
    d.rounded_rectangle([cx - 258, cy - 30, cx + 258, cy + 96], radius=36, fill=(128, 84, 28, 255))
    d.ellipse([cx - 16, cy + 20, cx + 16, cy + 52], fill=(243, 180, 85, 255))
    return canvas


def icon_spy(size_out):
    canvas = glow_canvas()
    d = ImageDraw.Draw(canvas)
    cx, cy = SIZE * 0.46, SIZE * 0.44
    d.ellipse([cx - 240, cy - 240, cx + 240, cy + 240], outline=CYAN + (255,), width=34)
    d.ellipse([cx - 205, cy - 205, cx + 205, cy + 205], fill=(84, 214, 232, 26))
    # keyhole
    d.ellipse([cx - 66, cy - 96, cx + 66, cy + 36], fill=CYAN + (255,))
    d.polygon([(cx - 46, cy + 10), (cx + 46, cy + 10), (cx + 26, cy + 128), (cx - 26, cy + 128)], fill=CYAN + (255,))
    # magnifier handle
    d.line([(cx + 168, cy + 168), (cx + 330, cy + 330)], fill=CYAN + (255,), width=46)
    d.ellipse([cx + 300, cy + 300, cx + 372, cy + 372], fill=CYAN + (255,))
    return canvas


def save_set(canvas, folder, maskable=False):
    os.makedirs(folder, exist_ok=True)
    base = Image.new("RGBA", (SIZE, SIZE), NAVY)
    base.alpha_composite(canvas)
    if maskable:
        # safe zone: scale the artwork down inside the 80% circle
        inner = canvas.resize((int(SIZE * 0.72), int(SIZE * 0.72)), Image.LANCZOS)
        base = Image.new("RGBA", (SIZE, SIZE), NAVY)
        base.alpha_composite(inner, ((SIZE - inner.width) // 2, (SIZE - inner.height) // 2))
        # full-bleed background for maskable
        bg = Image.new("RGBA", (SIZE, SIZE), NAVY)
        base = Image.alpha_composite(bg, base)

    sizes = {"icon-512.png": 512, "icon-192.png": 192, "apple-touch-icon.png": 180}
    if maskable:
        out = base.resize((512, 512), Image.LANCZOS)
        out.save(os.path.join(folder, "icon-maskable-512.png"))
    for name, size in sizes.items():
        out = base.resize((size, size), Image.LANCZOS)
        out = out.convert("RGB") if name != "icon-maskable-512.png" else out
        out.save(os.path.join(folder, name))


def main():
    root = icon_root(SIZE)
    save_set(root, os.path.join(BASE, "icons"))
    save_set(icon_root(SIZE), os.path.join(BASE, "icons"), maskable=True)
    save_set(icon_mafia(SIZE), os.path.join(BASE, "mafia", "icons"))
    save_set(icon_mafia(SIZE), os.path.join(BASE, "mafia", "icons"), maskable=True)
    save_set(icon_spy(SIZE), os.path.join(BASE, "spyfall", "icons"))
    save_set(icon_spy(SIZE), os.path.join(BASE, "spyfall", "icons"), maskable=True)
    print("icons written")


if __name__ == "__main__":
    main()
