import { useMotionValue } from 'motion/react'
import { Bell, LogIn, Plus, Search } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { Logo } from '../../components/brand/Logo'
import { CategoryChip } from '../../components/domain/CategoryChip'
import { GlassBar } from '../../components/layout/GlassBar'
import { LiquidGlass } from '../../components/liquid/LiquidGlass'
import { Reveal } from '../../components/motion/Reveal'
import { Button } from '../../components/ui/Button'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { SegmentedControl } from '../../components/ui/SegmentedControl'
import { Switch } from '../../components/ui/Switch'

/** A frosted caption plate under a demo (text never sits on the bare photo). */
function Caption({ title, children }) {
  return (
    <GlassPanel animated={false} className="flex flex-col gap-1 px-4 py-3">
      <h3 className="text-sm font-medium text-chalk">{title}</h3>
      <p className="text-xs text-chalk-muted">{children}</p>
    </GlassPanel>
  )
}

/** The same content on both materials. */
function SampleContent({ material }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-chalk">Combat 12</span>
        <CategoryChip ageGroup="Cadets" sex="male" limit={60} />
      </div>
      <p className="font-fight text-3xl text-chalk">Amrani VS Benali</p>
      <p
        className={
          material === 'liquid'
            ? 'text-sm text-chalk'
            : 'text-sm text-chalk-muted'
        }
      >
        {material === 'liquid'
          ? 'Liquide : la lumière de l’arène se plie sur les bords, le centre reste net.'
          : 'Dépoli clair : plus opaque, pour les tableaux, formulaires et textes longs.'}
      </p>
    </div>
  )
}

const STEP = 24

/** A lens to drag (or move with the arrow keys) over a striped target. */
function RefractionLab() {
  const constraints = useRef(null)
  const x = useMotionValue(40)
  const y = useMotionValue(28)
  const hintId = useId()

  function onKeyDown(event) {
    const moves = {
      ArrowLeft: [-STEP, 0],
      ArrowRight: [STEP, 0],
      ArrowUp: [0, -STEP],
      ArrowDown: [0, STEP],
    }
    const move = moves[event.key]
    if (!move) return
    event.preventDefault()
    const box = constraints.current
    const maxX = box ? box.offsetWidth - 176 : 400
    const maxY = box ? box.offsetHeight - 112 : 120
    x.set(Math.min(Math.max(x.get() + move[0], 0), maxX))
    y.set(Math.min(Math.max(y.get() + move[1], 0), maxY))
  }

  return (
    <div
      ref={constraints}
      className="relative h-56 overflow-hidden rounded-slab border border-hairline"
    >
      {/* A sharp target: corner stripes and a name, so the bending shows. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[repeating-linear-gradient(90deg,var(--color-corner-red)_0_14px,var(--color-night)_14px_28px,var(--color-chalk)_28px_34px,var(--color-night)_34px_48px,var(--color-corner-blue)_48px_62px,var(--color-night)_62px_76px)] opacity-80"
      />
      <p
        aria-hidden="true"
        className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center font-fight text-6xl text-chalk"
      >
        Coin rouge
      </p>
      <LiquidGlass
        drag
        dragConstraints={constraints}
        dragMomentum={false}
        whileDrag={{ scaleX: 1.08, scaleY: 0.94 }}
        elastic={false}
        shape={56}
        bezel={26}
        depth={40}
        tabIndex={0}
        role="img"
        aria-label="Lentille de démonstration"
        aria-describedby={hintId}
        onKeyDown={onKeyDown}
        style={{ x, y }}
        className="absolute top-0 left-0 h-28 w-44 cursor-grab touch-none rounded-[56px] active:cursor-grabbing"
      />
      <p id={hintId} className="sr-only">
        Glissez la lentille ou déplacez-la avec les flèches du clavier.
      </p>
    </div>
  )
}

/**
 * /design: the two materials side by side, the refraction, the stretch, the
 * morphing drop, the bar merge and the fallbacks. Rendered over the photo
 * (outside any frosted slab), because liquid inside a slab cannot see it.
 */
export function MaterialsSection() {
  const [segment, setSegment] = useState('rouge')
  const [merged, setMerged] = useState(false)
  const [knob, setKnob] = useState(true)

  return (
    <section aria-labelledby="sg-matieres" className="flex flex-col gap-5">
      <GlassPanel className="flex flex-col gap-2 p-5 sm:p-8">
        <Reveal as="h2" id="sg-matieres" className="text-xl text-chalk">
          Matières : liquide et dépoli clair
        </Reveal>
        <Reveal as="p" className="max-w-2xl text-sm text-chalk-muted">
          Le liquide (réfraction, élasticité) est réservé aux contrôles
          flottants : navigation, barre d’onglets, boutons, contrôle segmenté,
          interrupteurs, puces, bouton d’action, carte de combat de l’accueil.
          Le dépoli clair porte le contenu dense. Démonstrations posées
          directement sur la photo : un liquide placé dans un panneau dépoli ne
          verrait plus l’arène.
        </Reveal>
      </GlassPanel>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Reveal className="flex flex-col gap-3">
          <GlassPanel
            material="liquid"
            shape={36}
            animated={false}
            className="rounded-lens p-6"
          >
            <SampleContent material="liquid" />
          </GlassPanel>
          <Caption title="glass-liquid">
            Teinte 40 %, flou 3 px, saturation 180 %, lentille SVG sur les bords
            (Chromium), aberration chromatique, reflet qui suit le pointeur.
            Texte blanc uniquement.
          </Caption>
        </Reveal>
        <Reveal className="flex flex-col gap-3">
          <GlassPanel animated={false} className="p-6">
            <SampleContent material="frost" />
          </GlassPanel>
          <Caption title="glass-frost">
            Teinte 56 %, flou 20 px, saturation 150 %, même liseré lumineux, pas
            de lentille. Tous les textes passent AA.
          </Caption>
        </Reveal>
      </div>

      <Reveal className="flex flex-col gap-3">
        <RefractionLab />
        <Caption title="Réfraction">
          Carte de déplacement calculée pour la taille exacte de l’élément
          (biseau en squircle, loi de Snell, n = 1,5) : les rayures se courbent
          sur le bord de la lentille, le centre reste net. Glissez-la, ou
          utilisez Tab puis les flèches.
        </Caption>
      </Reveal>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Reveal className="flex flex-col gap-3">
          <div className="flex min-h-36 flex-wrap items-center justify-center gap-3 p-4">
            <Button icon={Plus} refract>
              Nouveau tournoi
            </Button>
            <Button variant="secondary" icon={LogIn} refract>
              Se connecter
            </Button>
            <Button
              variant="secondary"
              icon={Search}
              iconOnly
              label="Rechercher"
              refract
            />
            <LiquidGlass
              pressable
              className="inline-flex h-11 items-center px-5 text-sm font-medium text-chalk"
            >
              Capsule
            </LiquidGlass>
          </div>
          <Caption title="Étirement et pression">
            Approchez le pointeur : la surface s’étire vers lui et le reflet
            glisse sur le liseré. Appuyez : elle s’écrase puis rebondit (souris,
            toucher, Entrée, Espace). Désactivé avec le mouvement réduit.
          </Caption>
        </Reveal>

        <Reveal className="flex flex-col gap-3">
          <div className="flex min-h-36 flex-col items-center justify-center gap-4 p-4">
            <GlassPanel animated={false} className="p-2">
              <SegmentedControl
                label="Coin affiché"
                value={segment}
                onChange={setSegment}
                options={[
                  { value: 'rouge', label: 'Coin rouge' },
                  { value: 'bleu', label: 'Coin bleu' },
                  { value: 'tous', label: 'Les deux' },
                  { value: 'vainqueurs', label: 'Vainqueurs' },
                ]}
              />
            </GlassPanel>
            <GlassPanel animated={false} className="px-4 py-3">
              <Switch
                checked={knob}
                onChange={setKnob}
                label="Pesée ouverte"
                description="Le bouton est une goutte de verre."
              />
            </GlassPanel>
          </div>
          <Caption title="Goutte de verre">
            L’indicateur actif glisse, s’allonge en se déplaçant (plus il va
            vite, plus il s’étire), puis se pose avec un ressort. Même goutte
            pour la navigation, la barre d’onglets, les onglets et les
            interrupteurs.
          </Caption>
        </Reveal>
      </div>

      <Reveal className="flex flex-col gap-3">
        <div className="flex min-h-28 flex-col items-center justify-center gap-4 p-4">
          <GlassBar
            merged={merged}
            groups={[
              <span key="logo" className="px-2.5">
                <Logo />
              </span>,
              <span key="links" className="flex items-center gap-1">
                <Button variant="ghost" size="sm">
                  Tournois
                </Button>
                <Button variant="ghost" size="sm">
                  Combattants
                </Button>
              </span>,
              <Button
                key="bell"
                variant="ghost"
                icon={Bell}
                iconOnly
                label="Notifications"
              />,
            ]}
          />
        </div>
        <GlassPanel
          animated={false}
          className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-medium text-chalk">
              Fusion des formes
            </h3>
            <p className="text-xs text-chalk-muted">
              Trois gouttes séparées en haut de page fusionnent en une capsule
              quand la page défile (barres de navigation). La goutte centrale
              absorbe ses voisines.
            </p>
          </div>
          <Switch checked={merged} onChange={setMerged} label="Fusionner" />
        </GlassPanel>
      </Reveal>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <Reveal className="flex flex-col gap-3">
          <div className="flex h-28 items-center justify-center">
            <LiquidGlass className="inline-flex h-12 items-center px-6 text-sm font-medium text-chalk">
              Liquide
            </LiquidGlass>
          </div>
          <Caption title="Chromium">
            Lentille, aberration chromatique, flou 3 px.
          </Caption>
        </Reveal>
        <Reveal className="flex flex-col gap-3">
          <div className="flex h-28 items-center justify-center">
            <LiquidGlass
              refract={false}
              style={{
                '--glass-base': 'var(--frost-tint)',
                backdropFilter: 'blur(20px) saturate(150%)',
              }}
              className="inline-flex h-12 items-center px-6 text-sm font-medium text-chalk"
            >
              Repli dépoli
            </LiquidGlass>
          </div>
          <Caption title="Firefox et Safari">
            Pas de filtre SVG en arrière-plan : le liquide devient dépoli clair
            (même mise en page, même contraste).
          </Caption>
        </Reveal>
        <Reveal className="flex flex-col gap-3">
          <div className="flex h-28 items-center justify-center">
            <span className="inline-flex h-12 items-center rounded-full border border-hairline-strong bg-solid-3 px-6 text-sm font-medium text-chalk">
              Presque opaque
            </span>
          </div>
          <Caption title="Transparence ou mouvement réduits">
            Transparence réduite : surfaces presque opaques, sans lentille.
            Mouvement réduit : ni étirement, ni fusion, des fondus simples.
          </Caption>
        </Reveal>
      </div>
    </section>
  )
}
