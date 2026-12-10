"""Generate the PWA icon set from the headless-Chrome masters in tools/.

Run:  python tools/make_icons.py
Requires Pillow.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
TOOLS = ROOT / "tools"

SETS = {
    "icons": "hub",
    "mafia/icons": "mafia",
    "spyfall/icons": "spyfall",
}

for folder, key in SETS.items():
    out = ROOT / folder
    out.mkdir(parents=True, exist_ok=True)
    master = Image.open(TOOLS / f"{key}-master.png").convert("RGB")
    maskable = Image.open(TOOLS / f"{key}-maskable.png").convert("RGB")
    for size, name in ((512, "icon-512.png"), (192, "icon-192.png"), (180, "apple-touch-icon.png")):
        master.resize((size, size), Image.LANCZOS).save(out / name, optimize=True)
    maskable.resize((512, 512), Image.LANCZOS).save(out / "icon-maskable-512.png", optimize=True)
    print(f"{folder}: 512, 192, 180, maskable-512")
