"""Simulate FightHub glass materials (see DESIGN.md, "Contrast") over the real backdrop and measure WCAG contrast.

Pipeline per viewport: object-cover crop -> overlay (flat + top/bottom scrims + vignette)
-> light sweep at its brightest -> per material: CSS blur (gaussian sigma = px),
CSS saturate() matrix, tint layers (source-over) -> luminance.
Reported value = contrast of the text color against the 99th percentile brightest
pixel of the material over the region where that material can appear.
"""
import json
import sys
import numpy as np
from PIL import Image, ImageFilter

# Values mirror src/index.css (materials) and Backdrop.jsx (overlay). Update both
# together, then run: python3 scripts/glass_contrast.py (needs Pillow and NumPy).
DEFAULT_CONFIG = {
 "overlay": {
  "color": [
   0.016,
   0.016,
   0.035
  ],
  "flat": 0.12,
  "top": 0.28,
  "top_len": 0.16,
  "bottom": 0.22,
  "bottom_len": 0.16,
  "vig": 0.32,
  "vig_start": 0.5,
  "sweep": 0.06,
  "beams": 0
 },
 "texts": {
  "chalk": [
   246,
   246,
   244
  ],
  "muted": [
   192,
   194,
   201
  ],
  "red": [
   255,
   168,
   158
  ],
  "blue": [
   168,
   202,
   255
  ],
  "gold": [
   245,
   197,
   66
  ],
  "ink": [
   10,
   11,
   16
  ],
  "soft": [
   220,
   221,
   226
  ],
  "success": [
   140,
   234,
   228
  ],
  "warning": [
   255,
   185,
   121
  ],
  "danger": [
   255,
   166,
   194
  ],
  "info": [
   180,
   190,
   255
  ]
 },
 "materials": {
  "liquid": {
   "blur": 3,
   "saturate": 1.8,
   "tints": [
    [
     [
      0.03,
      0.03,
      0.06
     ],
     0.4
    ],
    [
     [
      1,
      1,
      1
     ],
     0.04
    ]
   ],
   "regions": [
    "nav",
    "tabbar",
    "topbar",
    "full"
   ],
   "texts": [
    "chalk",
    "soft"
   ]
  },
  "liquid-red": {
   "blur": 3,
   "saturate": 1.8,
   "tints": [
    [
     [
      0.03,
      0.03,
      0.06
     ],
     0.24
    ],
    [
     [
      0.84,
      0.08,
      0.16
     ],
     0.62
    ]
   ],
   "regions": [
    "full"
   ],
   "texts": [
    "chalk"
   ]
  },
  "frost": {
   "blur": 20,
   "saturate": 1.5,
   "tints": [
    [
     [
      0.03,
      0.035,
      0.06
     ],
     0.56
    ],
    [
     [
      1,
      1,
      1
     ],
     0.05
    ]
   ],
   "regions": [
    "full"
   ],
   "texts": [
    "chalk",
    "soft",
    "muted",
    "red",
    "blue",
    "gold",
    "success",
    "warning",
    "danger",
    "info"
   ]
  },
  "chip-in-frost": {
   "blur": 20,
   "saturate": 1.5,
   "tints": [
    [
     [
      0.03,
      0.035,
      0.06
     ],
     0.56
    ],
    [
     [
      1,
      1,
      1
     ],
     0.05
    ],
    [
     [
      1,
      1,
      1
     ],
     0.05
    ]
   ],
   "regions": [
    "full"
   ],
   "texts": [
    "chalk",
    "soft",
    "muted"
   ]
  },
  "inset-in-frost": {
   "blur": 20,
   "saturate": 1.5,
   "tints": [
    [
     [
      0.03,
      0.035,
      0.06
     ],
     0.56
    ],
    [
     [
      1,
      1,
      1
     ],
     0.05
    ],
    [
     [
      0.016,
      0.016,
      0.035
     ],
     0.28
    ]
   ],
   "regions": [
    "full"
   ],
   "texts": [
    "chalk",
    "muted",
    "red",
    "blue",
    "gold"
   ]
  },
  "field-in-frost": {
   "blur": 20,
   "saturate": 1.5,
   "tints": [
    [
     [
      0.03,
      0.035,
      0.06
     ],
     0.56
    ],
    [
     [
      1,
      1,
      1
     ],
     0.05
    ],
    [
     [
      0.016,
      0.016,
      0.035
     ],
     0.35
    ]
   ],
   "regions": [
    "full"
   ],
   "texts": [
    "chalk",
    "muted"
   ]
  },
  "menu": {
   "blur": 20,
   "saturate": 1.5,
   "tints": [
    [
     [
      0.047,
      0.05,
      0.075
     ],
     0.84
    ],
    [
     [
      1,
      1,
      1
     ],
     0.05
    ]
   ],
   "regions": [
    "full"
   ],
   "texts": [
    "chalk",
    "muted",
    "danger"
   ]
  },
  "drop": {
   "blur": 3,
   "saturate": 1.8,
   "tints": [
    [
     [
      0.03,
      0.03,
      0.06
     ],
     0.4
    ],
    [
     [
      1,
      1,
      1
     ],
     0.9
    ]
   ],
   "regions": [
    "full"
   ],
   "texts": [
    "ink"
   ]
  }
 },
 "viewports": [
  {
   "name": "desktop 1440x900",
   "size": [
    1440,
    900
   ],
   "src": "arena-desktop.webp",
   "regions": {
    "nav": [
     12,
     68,
     170,
     1270
    ],
    "full": [
     0,
     900,
     0,
     1440
    ]
   }
  },
  {
   "name": "mobile 390x844",
   "size": [
    390,
    844
   ],
   "src": "arena-mobile.webp",
   "regions": {
    "topbar": [
     8,
     60,
     0,
     390
    ],
    "tabbar": [
     760,
     828,
     12,
     378
    ],
    "full": [
     0,
     844,
     0,
     390
    ]
   }
  }
 ]
}

ASSETS = sys.argv[1] if len(sys.argv) > 1 else 'src/assets/backdrop'
CFG = json.loads(sys.argv[2]) if len(sys.argv) > 2 else DEFAULT_CONFIG


def srgb_to_lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def lum(rgb):
    lin = srgb_to_lin(rgb)
    return 0.2126 * lin[..., 0] + 0.7152 * lin[..., 1] + 0.0722 * lin[..., 2]


def contrast(l1, l2):
    hi, lo = max(l1, l2), min(l1, l2)
    return (hi + 0.05) / (lo + 0.05)


def cover(img, vw, vh):
    s = max(vw / img.width, vh / img.height)
    r = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
    left = (r.width - vw) // 2
    top = (r.height - vh) // 2
    return r.crop((left, top, left + vw, top + vh))


def over(base, color, alpha):
    return base * (1 - alpha) + np.array(color) * alpha


def saturate(a, s):
    m = np.array([
        [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s],
        [0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s],
        [0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s],
    ])
    return np.clip(a @ m.T, 0, 1)


def backdrop(vw, vh, src):
    img = cover(Image.open(f'{ASSETS}/{src}').convert('RGB'), vw, vh)
    a = np.asarray(img).astype(np.float32) / 255
    o = CFG['overlay']
    a = over(a, o['color'], o['flat'])
    ys = np.linspace(0, 1, vh)[:, None, None]
    top = np.clip(1 - ys / o['top_len'], 0, 1) * o['top']
    bottom = np.clip((ys - (1 - o['bottom_len'])) / o['bottom_len'], 0, 1) * o['bottom']
    a = a * (1 - top) + np.array(o['color']) * top
    a = a * (1 - bottom) + np.array(o['color']) * bottom
    xs = np.linspace(-1, 1, vw)[None, :, None]
    yc = np.linspace(-1, 1, vh)[:, None, None]
    r = np.sqrt(xs ** 2 + yc ** 2) / np.sqrt(2)
    vig = np.clip((r - o['vig_start']) / (1 - o['vig_start']), 0, 1) * o['vig']
    a = a * (1 - vig) + np.array(o['color']) * vig
    # Light sweep at its peak: white screen band of the given strength everywhere (worst case).
    sw = o['sweep']
    a = 1 - (1 - a) * (1 - sw)
    # Stage beams at their peak over their whole half (worst case), screen blend.
    if o.get('beams'):
        half = vw // 2
        red = np.array([1.0, 45 / 255, 45 / 255]) * o['beams']
        blue = np.array([50 / 255, 120 / 255, 1.0]) * o['beams']
        a[:, :half] = 1 - (1 - a[:, :half]) * (1 - red)
        a[:, half:] = 1 - (1 - a[:, half:]) * (1 - blue)
    return a


def material(a, m):
    img = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    if m['blur'] > 0:
        img = img.filter(ImageFilter.GaussianBlur(m['blur']))
    b = np.asarray(img).astype(np.float32) / 255
    b = saturate(b, m['saturate'])
    if m.get('brightness'):
        b = np.clip(b * m['brightness'], 0, 1)
    for color, alpha in m['tints']:
        b = over(b, color, alpha)
    return b


def report(name, b, region, texts):
    y0, y1, x0, x1 = region
    L = lum(b[y0:y1, x0:x1])
    p99 = float(np.percentile(L, 99))
    p50 = float(np.percentile(L, 50))
    out = {t: round(contrast(lum(np.array(c)), p99), 2) for t, c in texts.items()}
    print(f'  {name:28s} p50L={p50:.3f} p99L={p99:.3f} ', out)


TEXT = {k: [x / 255 for x in v] for k, v in CFG['texts'].items()}
for vp in CFG['viewports']:
    vw, vh = vp['size']
    a = backdrop(vw, vh, vp['src'])
    print(vp['name'])
    for mname, m in CFG['materials'].items():
        b = material(a, m)
        for rname, region in vp['regions'].items():
            if rname in m['regions']:
                texts = {t: TEXT[t] for t in m['texts']}
                report(f'{mname} @ {rname}', b, region, texts)
