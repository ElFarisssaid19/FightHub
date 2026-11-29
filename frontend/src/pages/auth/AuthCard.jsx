import { CircleAlert } from 'lucide-react'
import { Link } from 'react-router'
import { Reveal } from '../../components/motion/Reveal'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { cn } from '../../lib/cn'

/**
 * Frame of the sign-in, sign-up and password screens: one clear-frosted slab
 * (text never sits on the bare photo), title, short description, the form,
 * and an optional footer link.
 *
 * @param {{ title: string, description?: React.ReactNode, eyebrow?: React.ReactNode, footer?: { text: string, link: string, to: string }, children: React.ReactNode }} props
 */
export function AuthCard({ title, description, eyebrow, footer, children }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col">
      <GlassPanel
        as="section"
        aria-labelledby="auth-title"
        className="flex flex-col gap-6 p-6 sm:p-8"
      >
        <Reveal className="flex flex-col gap-2">
          {eyebrow}
          <h1 id="auth-title" className="text-2xl text-chalk">
            {title}
          </h1>
          {description && (
            <p className="text-sm text-chalk-muted">{description}</p>
          )}
        </Reveal>
        <Reveal>{children}</Reveal>
        {footer && (
          <Reveal
            as="p"
            className="border-t border-hairline pt-5 text-center text-sm text-chalk-muted"
          >
            {footer.text} <TextLink to={footer.to}>{footer.link}</TextLink>
          </Reveal>
        )}
      </GlassPanel>
    </div>
  )
}

/** Underlined text link in chalk (on frost). */
export function TextLink({ to, className, children }) {
  return (
    <Link
      to={to}
      className={cn(
        'rounded-xs font-medium text-chalk underline decoration-hairline-strong underline-offset-4 hover:decoration-chalk',
        className,
      )}
    >
      {children}
    </Link>
  )
}

/** Error of the whole form (not tied to a field), announced at once. */
export function FormAlert({ children }) {
  if (!children) return null

  return (
    <p
      role="alert"
      className="glass-inset flex items-start gap-2.5 p-3.5 text-sm text-chalk"
    >
      <CircleAlert
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-danger"
      />
      <span>{children}</span>
    </p>
  )
}
