import { stagger, useReducedMotion } from 'motion/react'

/*
 * The only place where FightHub motion is tuned. Components import durations,
 * easings, springs and variants from here and never hard-code their own timings.
 * Durations mirror the --duration-* CSS variables in src/index.css.
 */

/** Durations in seconds. */
export const duration = {
  instant: 0.12,
  fast: 0.18,
  base: 0.32,
  slow: 0.55,
  count: 1.1,
  draw: 1.2,
}

/** Cubic-bezier easings. */
export const ease = {
  glass: [0.22, 1, 0.36, 1],
  out: [0.16, 1, 0.3, 1],
  in: [0.4, 0, 1, 1],
  inOut: [0.65, 0, 0.35, 1],
}

/** Delay between siblings, in seconds. */
export const staggerStep = {
  panel: 0.07,
  content: 0.05,
  segment: 0.14,
}

export const spring = {
  press: { type: 'spring', stiffness: 520, damping: 32, mass: 0.6 },
  lift: { type: 'spring', stiffness: 320, damping: 26 },
  indicator: { type: 'spring', stiffness: 420, damping: 36 },
  /* Liquid: the surface leans toward the pointer, soft and slightly late. */
  stretch: { stiffness: 260, damping: 22, mass: 0.7 },
  /* Squash on press, then a jelly rebound on release (low damping). */
  squash: { stiffness: 700, damping: 14, mass: 0.5 },
  /* The glass drop: travels fast, overshoots a little, settles. */
  drop: { stiffness: 380, damping: 26, mass: 0.9 },
  /* Popovers, menus and dialogs growing out of their trigger. */
  morph: { type: 'spring', stiffness: 420, damping: 34, mass: 0.8 },
}

/*
 * Liquid surface tuning (src/hooks/useLiquidSurface.js).
 * - reach: how far from its edge (px) the pointer starts to pull a surface.
 * - stretch: how many px a surface grows toward the pointer at most.
 * - lean: how many px it travels toward the pointer at most.
 * - squash: press shape (wider, shorter), as scale factors.
 */
export const liquid = {
  reach: 90,
  stretch: 7,
  lean: 3,
  squash: { x: 1.045, y: 0.93 },
}

/*
 * Glass drop stretch while it travels: speed (px/s) at which it is the most
 * elongated, and how much it elongates / thins at that speed.
 */
export const drop = {
  speedForMax: 2600,
  elongate: 0.22,
  thin: 0.16,
}

/** Hover lift and press compression, used by interactive glass and buttons. */
export const interaction = {
  lift: { y: -3, transition: spring.lift },
  press: { scale: 0.96, transition: spring.press },
  pressCard: { scale: 0.99, transition: spring.press },
}

/*
 * Page load in two beats:
 * 1. `stage` staggers its panels; each `panel` materializes (fade, blur to sharp,
 *    slight scale).
 * 2. Once a panel is in (`when: 'beforeChildren'`), its `content` children come
 *    into focus with a short upward slide, staggered.
 *
 * Never put `stage` styles (opacity, filter) on an ancestor of a glass panel:
 * opacity < 1 or a filter on an ancestor turns off backdrop-filter below it.
 * That is why `stage` only orchestrates and animates no value of its own.
 */
const full = {
  stage: {
    hidden: {},
    visible: { transition: { delayChildren: stagger(staggerStep.panel) } },
    exit: {
      transition: { delayChildren: stagger(0.02, { from: 'last' }) },
    },
  },
  panel: {
    hidden: { opacity: 0, scale: 0.97, filter: 'blur(14px)' },
    visible: {
      opacity: 1,
      scale: 1,
      filter: 'blur(0px)',
      transitionEnd: { filter: 'none' },
      transition: {
        duration: duration.slow,
        ease: ease.glass,
        when: 'beforeChildren',
        delayChildren: stagger(staggerStep.content),
      },
    },
    exit: {
      opacity: 0,
      scale: 0.99,
      filter: 'blur(8px)',
      transition: { duration: duration.fast, ease: ease.in },
    },
  },
  content: {
    hidden: { opacity: 0, y: 10, filter: 'blur(6px)' },
    visible: {
      opacity: 1,
      y: 0,
      filter: 'blur(0px)',
      transitionEnd: { filter: 'none' },
      transition: { duration: duration.base, ease: ease.out },
    },
    exit: { opacity: 0, transition: { duration: duration.instant } },
  },
  overlay: {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: duration.base } },
    exit: { opacity: 0, transition: { duration: duration.fast } },
  },
  /*
   * Dialogs grow out of the element that opened them: Modal sets the
   * transform-origin on the trigger, then the panel springs from 40 % size.
   */
  dialog: {
    hidden: { opacity: 0, scale: 0.4, borderRadius: 28 },
    visible: {
      opacity: 1,
      scale: 1,
      borderRadius: 16,
      transition: {
        default: spring.morph,
        opacity: { duration: duration.fast, ease: ease.out },
      },
    },
    exit: {
      opacity: 0,
      scale: 0.5,
      transition: {
        default: { duration: duration.fast, ease: ease.in },
      },
    },
  },
  popover: {
    hidden: { opacity: 0, y: -6, scale: 0.98 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { duration: duration.fast, ease: ease.out },
    },
    exit: { opacity: 0, transition: { duration: duration.instant } },
  },
  toast: {
    hidden: { opacity: 0, y: 16, scale: 0.98, filter: 'blur(8px)' },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      filter: 'blur(0px)',
      transitionEnd: { filter: 'none' },
      transition: { duration: duration.base, ease: ease.glass },
    },
    exit: {
      opacity: 0,
      scale: 0.98,
      transition: { duration: duration.fast, ease: ease.in },
    },
  },
}

/* Reduced motion: no blur, no scale, no slide. Opacity only, short, no stagger. */
const fade = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: duration.fast } },
  exit: { opacity: 0, transition: { duration: duration.instant } },
}

const reduced = {
  stage: { hidden: {}, visible: {}, exit: {} },
  panel: {
    ...fade,
    visible: { ...fade.visible, transition: { duration: duration.fast } },
  },
  content: fade,
  overlay: fade,
  dialog: fade,
  popover: fade,
  toast: fade,
}

export const variants = { full, reduced }

/**
 * Variants and flags for the current motion preference.
 *
 * @returns {typeof full & { reduced: boolean }}
 */
export function useMotionPreset() {
  const prefersReduced = Boolean(useReducedMotion())

  return { ...(prefersReduced ? reduced : full), reduced: prefersReduced }
}

/** Route change: crossfade with blur (the page panels handle it via `stage`). */
export const pageTransition = {
  initial: 'hidden',
  animate: 'visible',
  exit: 'exit',
}

/** Chart drawing (line stroke, area sweep, donut segments). */
export const chart = {
  draw: { duration: duration.draw, ease: ease.inOut },
  sweep: { duration: duration.draw, ease: ease.glass, delay: 0.25 },
  segment: (index) => ({
    duration: duration.slow,
    ease: ease.out,
    delay: index * staggerStep.segment,
  }),
}

/**
 * Count-up for numbers. Runs on requestAnimationFrame (see useCountUp) instead
 * of Motion's animate(), which would pull the whole animation engine into the
 * main chunk. `easing` is a quartic ease-out, close to `ease.out`.
 */
export const countUp = {
  duration: duration.count,
  easing: (t) => 1 - (1 - t) ** 4,
}
