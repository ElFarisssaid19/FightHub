# Credits

## Backdrop photo

- **Photo:** "Two boxers sparring in a ring at a crowded arena in Inglewood"
- **Author:** Joel Muniz (https://unsplash.com/@jmuniz)
- **Source:** https://unsplash.com/photos/boxers-sparring-in-inglewood-arena-lUK16p_JtCM
- **License:** Unsplash License (https://unsplash.com/license): free to use,
  attribution not required, modification allowed.
- **Files:** `src/assets/backdrop/arena-desktop.webp` (2048 × 1208, 102 KB) and
  `src/assets/backdrop/arena-mobile.webp` (760 × 1533 portrait crop centred on the
  ring, 69 KB). Self-hosted, no request to Unsplash at runtime.
- **Processing** (`scripts/grade_backdrop.py`, Pillow + NumPy): downloaded at 2600 px,
  the jumbotron at the top cropped out (it showed a real fight and a sponsor), deep
  shadows lifted (gamma 0.86), a red gel screened over the left side and a blue gel
  over the right side (stronger toward the lighting rig), saturation +18 %, gaussian
  blur 0.7 px, WebP quality 74 (desktop) and 76 (mobile). Not desaturated.
- Replaces the previous photo, "An Empty Boxing Ring" by Stanislav Kondratiev
  (Pexels), whose files were deleted.

## Logo

The FightHub mark (red rounded square, white "F" and dot) is the project's own,
restored from its first version (Phase 0).

## Fonts

Self-hosted through Fontsource, both under the SIL Open Font License 1.1:

- Geist (`@fontsource-variable/geist`), by Vercel
- Big Shoulders Display (`@fontsource-variable/big-shoulders-display`), by Patric King

## Icons

lucide-react (ISC License).
