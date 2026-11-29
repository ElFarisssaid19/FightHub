---
name: fighthub-ui
description: FightHub frontend design system ("Under the lights": real liquid glass with refraction over a fight-night arena, plus clear-frosted slabs). Use for any UI work in frontend/ (a new page, screen, component, chart, layout or visual change) in any phase after 1B, so it is built with the existing materials, tokens, components, charts and motion module instead of new ad hoc styles.
---

# FightHub UI

FightHub floats over a boxing arena at night (red light on the red corner side, blue
on the other) as two materials: **liquid** glass (refraction at the edges, stretch,
squash, morphing) for floating controls, and **clear-frosted** slabs for content.
No lime, no green accent. Ring-light red tints the primary action, white glass marks
selection and focus, red and blue are for ring corners, gold for winners. The system
is built: reuse it.

## Before writing any UI

1. **Read `frontend/DESIGN.md` first**, completely: direction, materials and their
   implementation, fallbacks, tokens, contrast table and rules, motion, components,
   layouts, accessibility, performance, do / don't.
2. For a **new screen**, also load the `frontend-design` skill and use it to refine
   the layout within this direction, not to replace it.
3. Browse `src/pages/DesignPage.jsx` and `src/pages/design/MaterialsSection.jsx`
   (`/design` in development): every component and material in every state.

## Build every screen with

- **Materials:** `GlassPanel` (clear-frosted slab; `level={2}` recessed inset,
  `level={3}` chip) for content; `LiquidGlass` or `Button` (primary = red liquid,
  secondary = clear liquid) for floating controls. Utilities: `glass-frost`,
  `glass-liquid`, `glass-signal`, `glass-inset`, `glass-chip`, `glass-drop`. No other
  blur or translucent background.
- **Page skeleton:** `PageHeader` (frosted title plate) with `primaryAction`, which is
  also the floating action button on phones. Then slabs with `<Reveal>` children.
  `AnimatedOutlet` already wraps every route in a `<Stage>`.
- **Selection:** the glass drop (`useGlassDrop` + `<GlassDrop>`, items marked with
  `data-drop-key`), as in `AppNav`, `AppTabBar`, `Tabs`, `SegmentedControl`.
- **Tokens only** (`src/index.css` `@theme`): `chalk`, `chalk-soft`, `chalk-muted`,
  `signal`, `corner-red(-text)`, `corner-blue(-text)`, `gold`,
  `success|warning|danger|info(-text)`, `series-1..3`, radii `slab`/`lens`/`field`/`sm`,
  `font-fight`. Tailwind's palette is removed on purpose: never add hex colors.
- **Components** from `src/components/ui`: Button, FormField + Input/Textarea/Select,
  Checkbox, Switch, SegmentedControl, Tabs, Badge/StatusBadge, Stamp, Avatar, Table,
  Pagination, Modal, ConfirmDialog, DropdownMenu, Popover, useToast, EmptyState,
  Spinner, Skeleton, PageHeader, StatCard, CountUp.
- **Charts** from `src/components/charts`: white strokes, greys for other series;
  `color` red/blue/gold only when it means a corner or a winner. Every chart needs a
  `title` and a text `summary`.
- **Domain** from `src/components/domain`: BoutCard (`hero` = the liquid lens),
  FighterCard, CornerTag, CategoryChip, MiniBracket.
- **Labels and tones** from `src/lib/domain.js`, **formatting** from
  `src/lib/format.js`, **navigation** from `src/lib/navigation.js` (`label` + `short`).
- **Motion** only from `src/lib/motion.js` (`useMotionPreset()`, `spring`, `liquid`,
  `drop`, `chart`). Use `m.*` from `motion/react-m`, never `motion.*` (strict
  `LazyMotion`).

## Page recipe

```jsx
export function TournamentsPage() {
  return (
    <>
      <PageHeader
        title="Tournois"
        description="…"
        primaryAction={{ label: 'Nouveau tournoi', icon: Plus, to: '/app/tournois/nouveau' }}
      />
      <GlassPanel className="p-5 sm:p-6">
        <Reveal>
          <Table caption="Tournois" columns={columns} rows={rows} empty={<EmptyState … />} />
        </Reveal>
      </GlassPanel>
    </>
  )
}
```

## Rules to respect (full list in DESIGN.md)

- **No text on the bare photo** (2:1 under the arena lights): every word sits on a
  material. On liquid: `chalk` only (`chalk-soft` on the fixed bars). `chalk-muted`
  and colored `-text` tones on clear-frosted and insets only. Never colored text on
  chips, never white text on corner colors.
- Liquid only for floating controls, and few on screen. `refract` only for controls
  that float directly over the photo; liquid inside a slab gets no refraction.
- Never animate `opacity` or `filter` on an ancestor of glass (backdrop root).
- Mobile first (360 px), WCAG AA, white focus ring, full keyboard support, reduced
  motion (no stretch, no morph, fades) and reduced transparency (near-opaque) respected.
- French UI text: short, concrete, with the sport's vocabulary. No emojis, no lime or
  green accent, no glows, no generic SaaS hero, no identical card rows, no fake
  statistics on public pages.
- If you change a material, the overlay or a text token, update
  `frontend/scripts/glass_contrast.py`, re-run it and update the contrast table.
- Before finishing: from the root, `npm run lint`, `npm run test`, `npm run build`;
  add Vitest + Testing Library tests for new components.
