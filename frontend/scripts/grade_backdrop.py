"""Crop + red/blue gel grade for the FightHub arena backdrop (see CREDITS.md).

Usage: python3 scripts/grade_backdrop.py <source 2600px jpg> src/assets/backdrop
Source: https://images.unsplash.com/photo-1509563268479-0f004cf3f58b?w=2600&q=85&fm=jpg
Needs Pillow and NumPy.
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

src, out_dir = sys.argv[1], sys.argv[2]
base = Image.open(src).convert('RGB')
W, H = base.size  # 2600 x 1733
base = base.crop((0, 200, W, H))  # drop the jumbotron (real fight + sponsor)


def grade(img):
    a = np.asarray(img).astype(np.float32) / 255.0
    h, w, _ = a.shape
    a = a ** 0.86  # lift deep shadows so colored light reaches the crowd
    xs = np.linspace(0, 1, w)[None, :, None]
    ys = np.linspace(0, 1, h)[:, None, None]
    red = np.array([1.0, 0.13, 0.10])[None, None, :]
    blue = np.array([0.16, 0.40, 1.0])[None, None, :]
    lift = 0.55 + 0.45 * (1 - ys)  # stage lights come from the rig above
    red_mask = np.clip(1 - xs / 0.62, 0, 1) ** 1.5 * lift
    blue_mask = np.clip((xs - 0.38) / 0.62, 0, 1) ** 1.5 * lift
    gel = red * red_mask * 0.44 + blue * blue_mask * 0.46
    a = 1 - (1 - a) * (1 - gel)  # screen
    lum = (0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2])[..., None]
    a = np.clip(lum + (a - lum) * 1.18, 0, 1)  # +18 % saturation
    out = Image.fromarray((a * 255).astype(np.uint8))
    return out.filter(ImageFilter.GaussianBlur(0.7))


w, h = base.size
desk = grade(base.resize((2048, round(2048 * h / w)), Image.LANCZOS))
desk.save(f'{out_dir}/arena-desktop.webp', 'WEBP', quality=74, method=6)
cw, cx = 760, 1300  # portrait crop centred on the ring
mob = grade(base.crop((cx - cw // 2, 0, cx + cw // 2, h)))
mob.save(f'{out_dir}/arena-mobile.webp', 'WEBP', quality=76, method=6)
print(desk.size, mob.size)
