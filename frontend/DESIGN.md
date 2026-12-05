# FightHub design system

## Direction: "Under the lights"

Fight night in a full arena. A red gel lights the red corner side, a blue gel the
other, and the rig glows overhead. FightHub floats over that scene as **real liquid
glass**: clear lenses whose edges bend the arena lights, that lean toward your
pointer, squash when you press them and melt into each other. Dense content sits on
a second, calmer material: clear-frosted slabs.

- **Two materials, nothing else.** `liquid` (refraction + elasticity) for floating
  controls only; `clear-frosted` for content. The arena photo is the only thing that
  is not glass.
- **Refraction and movement, not blur.** Liquid uses 3 px of blur. What makes it
  glass is the lens at the edges, the chromatic fringe, the bright rim, the specular
  hot spot that follows the pointer, and spring physics.
- **Color is information.** No lime, no green accent. Ring-light red tints the one
  primary action of a screen. Selection and focus are bright white glass. Red and blue
  belong to the ring corners, gold to winners.
- **Fight-poster type, used sparingly.** Geist carries the interface; Big Shoulders
  Display appears only for fighter names, "VS", big numbers and stamps.
- **No text on the bare photo.** The arena lights make it unreadable (2:1 measured):
  every word sits on one of the two materials.

### Plan (before build)

| Role              | Token         | Value                          |
| ----------------- | ------------- | ------------------------------ |
| Base under photo  | `night`       | `#040409`                      |
| Text              | `chalk`       | `#F6F6F4`                      |
| Primary action    | `signal`      | `#D61429` (as tinted glass)    |
| Selection / focus | white glass   | `glass-drop`, white focus ring |
| Red corner        | `corner-red`  | `#FF4D3D`                      |
| Blue corner       | `corner-blue` | `#3D8BFF`                      |
| Winner            | `gold`        | `#F5C542`                      |

- **Type:** Geist Variable for UI and body (400 / 500 / 600, 700 for the wordmark).
  Big Shoulders Display Variable (800, uppercase) for fight identity. Tabular figures
  for every number.
- **Layout:** left-aligned. No sidebar: floating liquid glass over scrolling content
  (iOS 26). The landing opens on the bout itself, a big liquid lens.

```
App, desktop (lg+)                              App, phone (360 px)
 (logo)  ( ● Tableau de bord  Salles  … )  (🔍 🔔 ◐)   (logo)                 (◐)
         ↓ scrolled: the three drops melt into one    ┌ title plate ────────┐
┌ title plate ──────────────┐   [＋ Nouveau tournoi]   ┌ figures strip ──────┐
┌ figures strip (4, hairlines) ─────────────────────┐ ┌ chart ──────────────┐
┌ registrations (white) ──────────┐┌ wins by corner ┐  …
┌ upcoming bouts ─────────────────┐┌ disciplines ───┐ ( ● Accueil Salles … ) (＋)
                                   └ titles (gold) ─┘   tab bar            FAB

Landing, desktop
 (logo)            ( Jour de combat )            ( Se connecter )
                ┌──────────── liquid BoutCard lens ─────────────┐
                │ Combat 21  Finale  Cadets · M · -60 kg        │
                │ YASSINE AMRANI        VS        KARIM BENALI  │
┌ text plate ───┼─┐ coin rouge                       coin bleu  │
│ h1            └─┼──────────────────────────────────────────────┘
│ one paragraph   │  [J’ai un code d’invitation] (Se connecter)
└─────────────────┘
bento of real components · fight-day sequence · call to action · footer
```

**Review against generic defaults and against Tomobilti.** A dark UI with one bright
accent is the commonest generated look, and the exact signature of Tomobilti (near
black, lime accent, floating pill nav with a lime sliding pill, big 20/28 px rounded
cards, glows). Changes after review:

| Tomobilti signature                         | FightHub now                                                                        |
| ------------------------------------------- | ----------------------------------------------------------------------------------- |
| Lime accent `#CDE86B` for action/selection  | No green at all. Red-tinted glass for the primary action, white glass for selection |
| Flat near-black surfaces, colored glows     | A colored arena photo seen through refracting glass; no glows, no blobs             |
| One centered pill navbar, lime sliding pill | Separate liquid drops (logo, nav, actions) that morph into one; white glass drop    |
| Admin sidebar                               | No sidebar anywhere: top capsule (desktop), tab bar + FAB (phones)                  |
| Big rounded cards 20 / 28 px, raised        | Crisp 16 px slabs, recessed 10 px insets, capsules and one 36 px lens               |
| Plus Jakarta Sans                           | Geist + Big Shoulders Display                                                       |
| Lowercase wordmark, lime dot                | The original FightHub "F" mark, bold "FightHub" wordmark                            |

Other changes after review: the first hero idea (centered headline, two buttons, a
floating card) became the bout lens with the text plate tucked under its edge, so the
lens visibly bends the plate's rim. Key figures are one strip divided by hairlines,
not four identical cards. Two swaying color beams over the photo were cut: the photo
already carries the gels, one light sweep is enough. Numbered markers are used once,
for the fight-day timeline (a real sequence). No uppercase eyebrows, no arrows
appended to buttons.

---

## 1. Materials

| Material        | Utility        | Use                                                                                                           | Recipe                                                                                    |
| --------------- | -------------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| liquid          | `glass-liquid` | Floating controls only: nav capsule, tab bar, buttons, SegmentedControl, switches, chips, FAB, hero bout card | tint `rgb(8 8 15 / .40)`, blur 3 px, saturate 180 %, brightness 1.04, **lens** (Chromium) |
| liquid, primary | `glass-signal` | Added to `glass-liquid` for the one main action                                                               | dark `.24` + ring-light red `rgb(214 20 41 / .62)`                                        |
| clear-frosted   | `glass-frost`  | Dense content: slabs, tables, forms, long text, lists, dialogs, toasts, menus                                 | tint `rgb(8 9 15 / .56)`, blur 20 px, saturate 150 %, no lens                             |
| inset           | `glass-inset`  | Card nested in a slab                                                                                         | recessed dark well `rgb(4 4 9 / .28)`, no blur                                            |
| chip            | `glass-chip`   | Small control surface inside a slab (badges, chips, segmented track)                                          | white 5 %, no blur                                                                        |
| drop            | `glass-drop`   | The selection: nav, tab bar, tabs, SegmentedControl, switch knob                                              | white 90 % glass, inner shade, `ink` text                                                 |

Both liquid and frosted share `glass-rim`: a bright 1 px rim lit from `--glass-angle`
(`::before`) and a specular hot spot that slides along the rim toward the pointer
(`::after`, `--glass-x/y`, `--glass-near`).

**Keep few liquid surfaces on screen.** Each lens is one SVG filter pass, and every
`backdrop-filter` re-renders when the backdrop moves. A screen typically shows the
bar (three drops), one or two refracting buttons and, on the landing, the hero lens.

### Liquid glass implementation (and why it is custom)

Evaluated on 2026-11-28:

- **liquid-glass-react 1.1.1** (last published June 2025). It does real displacement,
  but it positions itself with `top/left: 50%` and `translate(-50%, -50%)` (made for
  centered demos), re-renders the whole tree with `setState` on every mouse move,
  forces its own font, white text, 24 px gap and padding, depends on Tailwind classes
  it does not ship, puts `onClick` on a `div` (not keyboard operable), stretches fixed
  bitmap maps to any aspect ratio (the bezel width changes with the shape), ignores
  reduced motion and reduced transparency, and adds 34.5 KB gzipped. Rejected.
- **Custom (kept).** Closer to Apple's Liquid Glass and cheaper:
  - `src/lib/liquid/lens.js` computes the displacement map **for the exact size and
    radius of each element**: a rounded rectangle with a convex squircle bezel, the
    refraction of each ray through the bezel by Snell's law (n = 1.5), encoded as the
    unit vector toward the inside of the shape. Centre neutral (perfectly clear),
    edges bend and magnify. Maps are PNG data URLs, cached by shape (identical buttons
    share one), at most 420 px on the long side.
  - `src/hooks/useLiquidSurface.js` builds one SVG `<filter>` per surface (portal into
    a hidden `<svg>`): `feImage` (the map) then three `feDisplacementMap` passes for
    red, green and blue at 100 / 95 / 90 % depth (**chromatic aberration** at the
    edges only), recombined. CSS uses it as `backdrop-filter: url(#lens) blur(3px)
saturate(180%)`. A ResizeObserver rebuilds the map when the size really changes.
  - The same hook drives the **motion**: stretch and lean toward a nearby pointer,
    squash on press with a jelly rebound, and the specular light, all with Motion
    springs and CSS variables (no React re-render). One shared pointer listener for
    every surface, throttled to one frame, reads all rects before writing anything.
  - `src/lib/liquid/support.js` adds `.fh-liquid` on `<html>` in Chromium only (SVG
    filters in `backdrop-filter` are Chromium only; Safari parses them and then drops
    the whole filter).

### Fallbacks

- **No SVG backdrop filters** (Firefox, Safari): `glass-liquid` uses the clear-frosted
  recipe (tint .56, blur 20 px). Same layout, same contrast, same rim and motion.
- **`prefers-reduced-transparency: reduce`:** no lens, no blur, nearly opaque
  surfaces (`solid-1/2/3`, red `#9C1022` for the primary), no specular.
- **`prefers-reduced-motion: reduce`:** no stretch, squash, lean or moving light; the
  drop and the switch knob jump; no morph (Motion `reducedMotion="user"`); entrances
  become short fades; the light sweep stops.
- **No `backdrop-filter` at all:** near-opaque dark surfaces.

**Backdrop roots.** An element with `backdrop-filter` (or opacity < 1, a filter, a
mask) is a backdrop root: glass inside it no longer sees the photo. Hence:
liquid nested in a slab drops its backdrop pass (`:root:root .glass-frost
.glass-liquid`), buttons only get `refract` when they float over the photo, the
glass of the bars is a **sibling** behind their content (so menus opened from the bar
keep their blur), and nothing animates `opacity` or `filter` on an ancestor of glass.

### Backdrop

`Backdrop.jsx`, fixed behind each layout:

1. The photo: a boxing arena at night (Unsplash, see `CREDITS.md`). The jumbotron is
   cropped out; a red gel (left) and a blue gel (right) are added; colors are kept
   and boosted (+18 % saturation). `arena-desktop.webp` 2048 × 1208 (102 KB),
   `arena-mobile.webp` 760 × 1533 portrait crop centred on the ring (69 KB).
2. One slow light sweep: a soft white band (6 %, `mix-blend-mode: screen`) crossing
   the arena in 26 s, back and forth, CSS transform only, stopped with reduced
   motion. It keeps the refraction visibly moving.
3. A light overlay (the values used in the contrast check): 12 % flat, scrims under
   the floating bars (28 % top, 22 % bottom, over 16 % of the height), vignette 32 %.
4. A 5 % grain layer against banding.

## 2. Tokens

All tokens are in `@theme` (`src/index.css`). Tailwind's palette, type scale and radii
are reset: only FightHub names exist.

### Colors

| Token                          | Value                       | Use                                                     |
| ------------------------------ | --------------------------- | ------------------------------------------------------- |
| `night`                        | `#040409`                   | Base under the photo                                    |
| `ink`                          | `#0A0B10`                   | Text on the white drop, gold and danger fills           |
| `chalk`                        | `#F6F6F4`                   | Primary text, on every material                         |
| `chalk-soft`                   | `#DCDDE2`                   | Inactive labels on the fixed bars and on chips          |
| `chalk-muted`                  | `#C0C2C9`                   | Secondary text, clear-frosted and insets only           |
| `chalk-faint`                  | white 42 %                  | Decoration and disabled only, **never information**     |
| `hairline` / `hairline-strong` | white 10 % / 20 %           | Dividers, borders                                       |
| `scrim`                        | `rgb(4 4 9 / .55)`          | Behind dialogs                                          |
| `signal` / `signal-strong`     | `#D61429` / `#EF2A40`       | Ring-light red: primary action glass, the logo square   |
| `corner-red` / `-text`         | `#FF4D3D` / `#FFA89E`       | Red corner: bars, dots / text on frost                  |
| `corner-blue` / `-text`        | `#3D8BFF` / `#A8CAFF`       | Blue corner: bars, dots / text on frost                 |
| `gold`                         | `#F5C542`                   | Winners only                                            |
| `success` / `-text`            | `#3DD9D0` / `#8CEAE4`       | Status only (cyan, never an accent)                     |
| `warning` / `-text`            | `#FF9F45` / `#FFB979`       | Status only (orange, distinct from gold)                |
| `danger` / `-text`             | `#FF5D8F` / `#FFA6C2`       | Status only (rose, distinct from the red corner)        |
| `info` / `-text`               | `#8F9BFF` / `#B4BEFF`       | Status only (periwinkle, distinct from the blue corner) |
| `series-1/2/3`                 | white, `#A3A7B3`, `#6B7080` | Chart series, in this order                             |

Rules: a solid color is for **non-text** marks. Text uses the `-text` tint, and only
on clear-frosted or insets. On liquid, text is `chalk` only (`chalk-soft` on the fixed
bars). Badges keep chalk text and carry the tone with a dot.

### Contrast (WCAG AA on the real materials over the real photo)

Method (`scripts/glass_contrast.py`, re-run after every change): the actual
WebP is cropped like `object-cover` to 1440 × 900 and 390 × 844, the overlay and the
light sweep at its brightest are applied, then each material (CSS blur as a gaussian,
the CSS `saturate()` matrix, tint layers). The ratio is measured against the **99th
percentile brightest pixel** of the material over the whole viewport (content
scrolls, so any surface can sit anywhere), and over the bar regions for the fixed
bars. The lens only moves pixels around and is not counted.

| Text on…                     | `chalk` | `chalk-soft`    | `chalk-muted`       | corner-red / blue text | `gold` | status texts (min) |
| ---------------------------- | ------- | --------------- | ------------------- | ---------------------- | ------ | ------------------ |
| liquid, anywhere             | 5.07    | 4.04 (not used) | not allowed         | not allowed            | n/a    | n/a                |
| liquid, top bar              | 10.48   | 8.36            | not allowed         | not allowed            | n/a    | n/a                |
| liquid, tab bar              | 6.87    | 5.48            | not allowed         | not allowed            | n/a    | n/a                |
| red primary (`glass-signal`) | 5.09    | n/a             | n/a                 | n/a                    | n/a    | n/a                |
| clear-frosted                | 8.82    | 7.04            | 5.37                | 5.16 / 5.71            | 5.89   | 5.22 (danger)      |
| chip in a slab               | 7.62    | 6.08            | 4.64 (not used)     | n/a                    | n/a    | n/a                |
| inset in a slab              | 11.66   | n/a             | 7.09                | 6.82 / 7.54            | 7.78   | n/a                |
| field (inset well)           | 12.45   | n/a             | 7.57 (placeholders) | n/a                    | n/a    | n/a                |
| menu / popover               | 13.27   | n/a             | 8.07                | n/a                    | n/a    | 7.86 (danger)      |
| white drop (`ink` text)      | 17.14   |                 |                     |                        |        |                    |

Worst value per cell (desktop and phone). Every adjustment made to reach AA:

1. Overlay lightened from 60 % flat to 12 % flat + bar scrims + 32 % vignette (the
   colors now reach the glass), validated by the table above.
2. Liquid tint raised from 26 % to 36 %, then 40 % (white text was 3.8, then 4.4 on
   phones with the light at its peak).
3. Clear-frosted tint set to 56 % (muted text 4.8 at 50 %).
4. `corner-red-text` `#FF9488` → `#FFA89E`, `corner-blue-text` `#94BEFF` → `#A8CAFF`
   (4.0 and 4.5 on frost).
5. `danger-text` `#FF93B3` → `#FFA6C2` (4.3 on frost).
6. Chips 7 % → 5 % white, and their inactive labels use `chalk-soft` (muted text was
   3.4 on a 7 % chip).
7. Nested cards became recessed dark wells instead of 4.5 % white (muted text 3.9).
8. Fields are dark wells too (placeholders in `chalk-muted` at 7.6).
9. No text directly on the photo (2.0 measured): page titles moved into a frosted
   plate, landing headings into slabs, the auth footer into the slab.
10. Muted and corner-colored text are not used on liquid; the hero bout card uses
    chalk text and colored bars.

Focus ring: white 2 px, 3 px offset. White on the darkest backdrop areas exceeds 3:1.

### Type

- `font-sans`: **Geist Variable** (Fontsource, self-hosted, Latin and Latin Extended
  subsets for French accents). Weights 400 / 500 / 600 / 700.
- `font-display`: **Big Shoulders Display Variable**. `font-fight` = weight 800,
  uppercase, line-height 0.92. Fighter names, "VS", big numbers, stamps only.
- Scale (major third from 16 px): `text-xs` 13, `sm` 14, `base` 16, `lg` 20, `xl` 25,
  `2xl` 31, `3xl` 39, `4xl` 49, `5xl` 61, `6xl` 76.
- Numbers: `tabular-nums`; `src/lib/format.js` formats them French style.

### Shapes, shadows, blur, easing

- Radii: liquid controls `rounded-full` (capsules), the hero lens `lens` 36, slabs
  `slab` 16, insets `sm` 10, fields `field` 12, `xs` 6.
- Shadows: `shadow-float` (slabs), `shadow-control` (liquid controls), `shadow-drop`
  (the drop), `inset-shadow-rim`.
- Blur: `blur-liquid` 3 px, `blur-frost` 20 px.
- Durations as CSS variables `--duration-instant/fast/base/slow` (120 / 180 / 320 /
  550 ms), mirrored in `src/lib/motion.js`.

## 3. Motion

One module, `src/lib/motion.js`, holds durations, easings, springs, the liquid tuning
(`liquid`: reach 90 px, stretch 7 px, lean 3 px, squash 1.045 × 0.93) and the drop
stretch (`drop`). Motion runs under strict `LazyMotion` with `m.*` components; the
features (`domMax`: layout, drag) load in their own chunk.

- **Liquid surfaces** stretch and lean toward a pointer within 90 px of their edge and
  squash on press (pointer, Enter, Space) with a low-damping rebound
  (`useLiquidSurface`).
- **The glass drop** (`useGlassDrop`, `<GlassDrop>`) slides to the active item with a
  spring, elongates along its path and thins in proportion to its speed, then settles.
  Used by the nav capsule, the tab bar, Tabs, SegmentedControl; the Switch knob uses
  the same physics.
- **Morphing.** The bar's drops (`GlassBar`) merge into one capsule once the page
  scrolls (shared `layoutId`: the middle drop grows over its neighbours). Menus and
  popovers grow out of their trigger the same way (an invisible layer on the trigger
  shares its `layoutId` with the panel); they close with a short shrink. Dialogs grow
  out of the element that opened them (transform origin on the trigger, spring from
  40 %).
- **Page load in two beats.** `<Stage>` staggers its panels (fade, blur to sharp,
  slight scale), then their `<Reveal>` children come into focus.
- **Charts draw themselves**, numbers count up when they scroll into view.
- **Reduced motion:** see Fallbacks. Count-ups and charts show their final state.

## 4. Components

UI in `src/components/ui`, liquid primitives in `src/components/liquid`, charts in
`src/components/charts`, domain components in `src/components/domain`. Every one
appears on `/design`.

| Component                                                                         | Notes                                                                                                                                           |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `LiquidGlass`                                                                     | The liquid material on any element: `as`, `tint` clear/signal, `shape` pill or radius, `bezel`, `depth`, `refract`, `elastic`, `pressable`      |
| `GlassDrop` + `useGlassDrop(activeKey)`                                           | Selection drop; mark items with `data-drop-key`                                                                                                 |
| `GlassPanel material level`                                                       | `material` frost (default) / liquid; `level` 1 slab, 2 inset, 3 chip, 0 none; `interactive`, `animated`                                         |
| `Button`                                                                          | `primary` red liquid, `secondary` clear liquid, `ghost`, `danger`; `refract` only over the photo; `to`, `href`, `iconOnly` + `label`, `loading` |
| `PageHeader`                                                                      | Frosted title plate; `primaryAction` = red liquid button (desktop) and the FAB on phones; `actions`, `meta`                                     |
| `FormField` + `Input`/`Textarea`/`Select`                                         | Dark inset wells; label, `hint`, `error`, `required`                                                                                            |
| `Checkbox`, `Switch`, `SegmentedControl`                                          | White checked state; glass-drop knob; radiogroup with arrow keys and the drop                                                                   |
| `Tabs`                                                                            | Capsule track with the drop, roving focus                                                                                                       |
| `DropdownMenu`, `Popover`                                                         | WAI-ARIA menu / non-modal dialog; both grow out of their trigger                                                                                |
| `Modal`, `ConfirmDialog`                                                          | Focus trap, Escape, overlay click, focus restore, page inert; grow out of the trigger                                                           |
| `ToastProvider` + `useToast()`                                                    | Frosted toasts, live region, pause on hover and focus                                                                                           |
| `Badge`, `StatusBadge`, `Stamp`, `Avatar`                                         | Tones `neutral bright success warning danger info gold`                                                                                         |
| `Table`, `Pagination`, `EmptyState`, `Spinner`, `Skeleton`, `StatCard`, `CountUp` | As before, restyled                                                                                                                             |

```jsx
<PageHeader
  title="Tournois"
  description="…"
  primaryAction={{ label: 'Nouveau tournoi', icon: Plus, to: '/app/tournois/nouveau' }}
/>
<GlassPanel className="p-5 sm:p-6">
  <Reveal>…</Reveal>
</GlassPanel>
<LiquidGlass as="button" pressable className="h-11 px-5">Capsule</LiquidGlass>
```

### Charts (`src/components/charts`, plain SVG + Motion)

`Sparkline`, `LineChart`, `AreaChart` (white hatching), `Donut`, `RadialProgress`.

- Strokes and fills are white, then greys (`series-1/2/3`). Red, blue and gold are
  **not** series colors: pass `color` on a series or segment only when it means
  something (wins of the red corner, of the blue corner; gold for titles and winners).
  `Sparkline tone`, `RadialProgress tone` follow the same rule.
- Each chart is a `<figure>` with a visible title and a required text `summary`;
  crosshair tooltip on hover and with the arrow keys.

### Domain (`src/components/domain`)

- `BoutCard`: red vs blue corner, container-query layout, winner in gold with a crown,
  method stamp, bye and pending states, sentence summary. **`hero`**: the big liquid
  lens of the landing (36 px radius, fight-poster names, chalk text only).
- `FighterCard`, `CornerTag`, `CategoryChip` ("Cadets · M · -60 kg", spoken version),
  `MiniBracket`.

## 5. Layouts and routes

- **No sidebar.** Content scrolls under floating liquid glass.
- `AppLayout`, lg and up: `GlassBar` with three drops (logo, `AppNav` with the glass
  drop, actions: search, notifications, account) that melt into one capsule when the
  page scrolls. Below lg: logo and account drops on top; `AppTabBar` at the bottom
  (short labels, glass drop) and the page's floating action button beside it.
- `PublicLayout`: `GlassBar` (logo, "Jour de combat" from 640 px, "Se connecter"),
  frosted footer with the health pill.
- Account menu (`UserMenu`, a `Popover`): the signed-in user's name, role label and
  club (inset), Profil, Se déconnecter.
- Navigation per role: `src/lib/navigation.js` (`label` for the capsule, `short` for
  the tab bar). The role comes from the signed-in user (`useCurrentUser()`,
  `src/features/auth`); `AppNav` / `AppTabBar` take it as a `role` prop, which is how
  `/design` previews both navigations (there is no role switch in the app).
- Routes: `/`, `/login`, `/register`, `/forgot-password`, `/reset-password` (guest only:
  `GuestOnly`), `/app` (signed in: `RequireAuth`) with `profil`, `fighters`,
  `fighters/nouveau`, `fighters/:id`, `fighters/:id/modifier` (both roles, scoped by the
  API), `tournois`; `salles`, `salles/:id`, `codes` for the super admin only and `ma-salle`
  for coaches only (`RequireRole`); `/design` (development only, absent from production
  builds), French 404 in both layouts. The whole `/app` area is one lazy chunk.
- Fighters list: filters live in the URL (same names as the API parameters, e.g.
  `/app/fighters?club_id=3&sex=female&view=tableau`), so dashboard figures and club pages
  link to a filtered list. The fighter profile is the one "poster" screen: big square
  photo, stacked name in the fight face, the record as big tabular numbers.
- Photo crop (`react-easy-crop`) sits inline in the form, not in a dialog: the cropper
  measures its container on mount and dialogs grow with a scale animation.

## 6. Responsive

- Mobile first from **360 px**, 16 px side gutters (`px-4`), 24 px from `sm`.
- Bars: phones get the top drops + bottom tab bar + FAB; the capsule nav from `lg`.
- `html` has `scroll-padding-top: 6rem` and `scroll-padding-bottom: 7rem` so focus
  never hides under a bar; pages pad for the bars (`pt-24`, `pb-32` on phones).
- `Table` stacks below `md`, `BoutCard` uses container queries, chart labels thin out.

## 7. Accessibility

- WCAG AA on the real materials (table above), white focus ring everywhere.
- Full keyboard support: skip link, roving focus (tabs, segmented controls, menus),
  focus traps (dialogs, popovers), Escape everywhere, keyboard chart inspection, the
  /design lens moves with the arrow keys. Press squash also answers Enter and Space.
- Decorative glass (drops, lens filters) is `aria-hidden`; icon-only buttons need a
  `label`; color always comes with text (badges, corner labels, stamps).
- `prefers-reduced-motion` and `prefers-reduced-transparency` respected (Fallbacks).
- All UI text in French, with typographic apostrophes.

## 8. Performance

- Few lenses: one SVG filter per liquid surface, maps cached by shape and capped at
  420 px; nested liquid drops its backdrop pass; buttons refract only over the photo.
- Pointer: one shared passive listener, one frame per update, reads before writes,
  springs and CSS variables (no React re-render).
- The light sweep is one transform animation on one layer.
- Bundle impact of this pass (gzip): main chunk +4.1 KB (88.3 → 92.4), `/app` chunk
  +1.3 KB (9.6 → 10.9), CSS +1.0 KB (10.2 → 11.1), Motion features unchanged
  (17.8). The photo grows (it now carries color and detail for the lens to bend):
  +74 KB on desktop (28 → 102 KB), +55 KB on phones (14 → 69 KB); each device loads
  one of them. liquid-glass-react alone would have added 34.5 KB.
- Fonts: self-hosted variable WOFF2, Latin subsets only are downloaded.

## 9. Do / don't

**Do**

- Use `LiquidGlass` / `glass-liquid` only for floating controls; `GlassPanel` (frost)
  for content.
- Put every word on a material; use `chalk` on liquid, `chalk-muted` on frost.
- Keep the red-tinted glass for the one primary action of a screen; white glass for
  selection; red and blue for corners; gold for winners.
- Give `refract` only to controls that float directly over the photo.
- Put timings and springs in `src/lib/motion.js`; give every chart a `summary` and
  every icon-only button a `label`.
- Write short, concrete French with the sport's vocabulary.

**Don't**

- No lime, no green accent, no neon, no glows or color blobs, no purple gradients.
- No text directly on the photo.
- No `backdrop-filter` outside the material utilities, no liquid inside a slab
  expecting refraction, no `opacity` or `filter` animation on an ancestor of glass.
- No colored text on liquid or on chips, no white text on corner colors.
- No uppercase eyebrows, no "→" appended to buttons, no emojis as icons, no fake
  logos, testimonials or statistics on public pages.
- No external URLs at runtime for fonts or images.
