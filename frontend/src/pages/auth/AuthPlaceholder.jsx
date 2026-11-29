import { Info } from 'lucide-react'
import { Link } from 'react-router'
import { Reveal } from '../../components/motion/Reveal'
import { GlassPanel } from '../../components/ui/GlassPanel'

/**
 * Shared frame of the login and register placeholders (forms are wired in
 * Phase 2). Fields are shown disabled to preview the final screen.
 */
export function AuthPlaceholder({ title, description, children, footer }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col">
      <GlassPanel
        as="section"
        aria-labelledby="auth-title"
        className="flex flex-col gap-6 p-6 sm:p-8"
      >
        <Reveal className="flex flex-col gap-2">
          <h1 id="auth-title" className="text-2xl text-chalk">
            {title}
          </h1>
          <p className="text-sm text-chalk-muted">{description}</p>
        </Reveal>
        <Reveal className="glass-inset flex items-start gap-3 p-4 text-sm text-chalk-muted">
          <Info
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-info"
          />
          <p>Cet écran devient actif à la phase 2 (authentification).</p>
        </Reveal>
        <Reveal>{children}</Reveal>
        {footer && (
          <Reveal
            as="p"
            className="border-t border-hairline pt-5 text-center text-sm text-chalk-muted"
          >
            {footer.text}{' '}
            <Link
              to={footer.to}
              className="font-medium text-chalk underline decoration-hairline-strong underline-offset-4 hover:decoration-chalk"
            >
              {footer.link}
            </Link>
          </Reveal>
        )}
      </GlassPanel>
    </div>
  )
}
