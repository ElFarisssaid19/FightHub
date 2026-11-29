import { House } from 'lucide-react'
import { Reveal } from '../components/motion/Reveal'
import { Button } from '../components/ui/Button'
import { GlassPanel } from '../components/ui/GlassPanel'
import { Stamp } from '../components/ui/Stamp'

/** French 404, used inside both layouts. */
export function NotFoundPage({ home = '/' }) {
  return (
    <GlassPanel
      as="section"
      aria-labelledby="introuvable"
      className="mx-auto flex w-full max-w-2xl flex-col items-start gap-6 p-6 sm:p-10"
    >
      <Reveal className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className="font-fight text-[6rem] leading-none text-chalk sm:text-[8rem]"
        >
          404
        </span>
        <Stamp tone="warning" size="lg">
          Forfait
        </Stamp>
      </Reveal>
      <Reveal className="flex flex-col gap-2">
        <h1 id="introuvable" className="text-2xl text-chalk sm:text-3xl">
          Page introuvable
        </h1>
        <p className="text-chalk-muted">
          Cette page n’existe pas ou a été déplacée. Vérifiez l’adresse, ou
          repartez de l’accueil.
        </p>
      </Reveal>
      <Reveal>
        <Button to={home} icon={House}>
          Retour à l’accueil
        </Button>
      </Reveal>
    </GlassPanel>
  )
}
