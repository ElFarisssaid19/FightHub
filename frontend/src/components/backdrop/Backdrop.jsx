import arenaDesktop from '../../assets/backdrop/arena-desktop.webp'
import arenaMobile from '../../assets/backdrop/arena-mobile.webp'

/*
 * Anti-banding grain: one fixed noise layer for the whole page (instead of one
 * per glass surface), so blurred gradients do not show steps.
 */
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.6 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")"

/**
 * The scene behind every page: a boxing arena at night, red light on the red
 * corner side, blue on the other (the colors are kept: the glass needs them to
 * bend). A light overlay, and one slow light sweep that keeps the refraction
 * moving. The sweep is CSS only (transform) and stops with reduced motion.
 * Fixed behind the app.
 *
 * Overlay values are the ones validated for contrast (DESIGN.md, "Contrast").
 */
export function Backdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-night"
    >
      <picture>
        <source media="(min-width: 48rem)" srcSet={arenaDesktop} />
        <img
          src={arenaMobile}
          alt=""
          decoding="async"
          fetchPriority="high"
          className="size-full object-cover"
        />
      </picture>

      {/* The slow sweep: a soft white band crossing the arena. */}
      <div className="absolute -inset-y-1/4 left-1/2 -ml-[35vw] w-[70vw] light-sweep bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.06)_50%,transparent)] mix-blend-screen" />

      {/* Overlay: flat 12 %, scrims under the floating bars, light vignette. */}
      <div className="absolute inset-0 bg-night/12" />
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(4_4_9/0.28),transparent_16%,transparent_84%,rgb(4_4_9/0.22))]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_farthest-corner_at_center,transparent_50%,rgb(4_4_9/0.32))]" />

      <div
        className="absolute inset-0 opacity-[0.05] mix-blend-overlay"
        style={{ backgroundImage: GRAIN }}
      />
    </div>
  )
}
