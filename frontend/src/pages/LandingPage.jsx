import { Copy, FileDown, KeyRound, LogIn } from 'lucide-react'
import { BoutCard } from '../components/domain/BoutCard'
import { CategoryChip } from '../components/domain/CategoryChip'
import { FighterCard } from '../components/domain/FighterCard'
import { MiniBracket } from '../components/domain/MiniBracket'
import { Reveal } from '../components/motion/Reveal'
import { Button } from '../components/ui/Button'
import { GlassPanel } from '../components/ui/GlassPanel'
import { useToast } from '../components/ui/useToast'
import { DEMO_BRACKET, DEMO_FIGHTERS } from '../features/demo/fixtures'

const STEPS = [
  {
    title: 'Inscriptions',
    text: 'Les coachs inscrivent leurs combattants au tournoi depuis l’espace de leur club.',
  },
  {
    title: 'Pesée',
    text: 'Le poids officiel de chaque combattant est saisi le matin du tournoi.',
  },
  {
    title: 'Tirage au sort',
    text: 'Les tableaux se forment par sexe, catégorie d’âge et catégorie de poids.',
  },
  {
    title: 'Combats',
    text: 'Coin rouge, coin bleu : chaque combat est suivi jusqu’à la décision.',
  },
  {
    title: 'Résultats',
    text: 'Vainqueurs, méthodes et palmarès, exportés en PDF pour l’affichage.',
  },
]

export function LandingPage() {
  const { toast } = useToast()
  const salma = DEMO_FIGHTERS[2]

  return (
    <div className="flex flex-col gap-16 sm:gap-24">
      {/* Hero: the bout itself, as a big liquid lens over the arena lights. */}
      <section aria-labelledby="titre" className="flex flex-col gap-4 lg:gap-0">
        <BoutCard
          hero
          number={21}
          round="Finale"
          red={{
            name: 'Yassine Amrani',
            club: 'Atlas Fight Club, Marrakech',
            weight: 59.4,
          }}
          blue={{
            name: 'Karim Benali',
            club: 'Casa Kick Team, Casablanca',
            weight: 59.8,
          }}
          category={
            <>
              <CategoryChip ageGroup="Cadets" sex="male" limit={60} />
              <span className="text-xs text-chalk">Exemple de combat</span>
            </>
          }
          className="relative z-10 lg:ml-auto lg:w-[64%]"
        />

        <div className="flex flex-col gap-4 lg:-mt-16 lg:flex-row lg:items-end lg:gap-6">
          {/* The lens overlaps this plate's top right: it bends the rim. */}
          <GlassPanel className="flex flex-col gap-4 p-6 sm:p-8 lg:w-1/2 lg:pt-24">
            <Reveal
              as="h1"
              id="titre"
              className="text-3xl text-chalk sm:text-4xl"
            >
              Vos tournois de combat, de la pesée au podium.
            </Reveal>
            <Reveal as="p" className="text-base text-chalk-muted sm:text-lg">
              FightHub gère les fiches des combattants, la pesée, le tirage au
              sort et les tableaux à élimination directe pour les clubs
              marocains de kickboxing, boxe et MMA.
            </Reveal>
          </GlassPanel>
          <Reveal className="flex flex-wrap gap-2 lg:pb-2">
            <Button to="/register" size="lg" icon={KeyRound} refract>
              J’ai un code d’invitation
            </Button>
            <Button
              to="/login"
              size="lg"
              variant="secondary"
              icon={LogIn}
              refract
            >
              Se connecter
            </Button>
          </Reveal>
        </div>
      </section>

      {/* What it does: real components instead of illustrations. */}
      <section aria-labelledby="fonctions">
        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-6">
          <GlassPanel className="flex flex-col justify-end gap-3 p-5 sm:p-6 lg:col-span-6">
            <Reveal
              as="h2"
              id="fonctions"
              className="max-w-xl text-2xl text-chalk sm:text-3xl"
            >
              Ce que FightHub prend en charge
            </Reveal>
            <Reveal as="p" className="max-w-2xl text-chalk-muted">
              Du code d’invitation envoyé au club jusqu’au tableau imprimé le
              soir du tournoi.
            </Reveal>
          </GlassPanel>
          <GlassPanel className="flex flex-col gap-5 p-5 sm:p-6 lg:col-span-3 lg:row-span-2">
            <Reveal className="flex flex-col gap-2">
              <h3 className="text-xl text-chalk">Fiches combattants</h3>
              <p className="text-sm text-chalk-muted">
                Âge, poids, niveau et palmarès de chaque combattant, tenus à
                jour par son coach.
              </p>
            </Reveal>
            <FighterCard {...salma} className="mt-auto" />
          </GlassPanel>

          <GlassPanel className="flex flex-col gap-5 p-5 sm:p-6 lg:col-span-3">
            <Reveal className="flex flex-col gap-2">
              <h3 className="text-xl text-chalk">Codes d’invitation</h3>
              <p className="text-sm text-chalk-muted">
                L’organisateur envoie un code à chaque club. Le coach crée son
                compte avec ce code, sans validation manuelle.
              </p>
            </Reveal>
            <Reveal className="glass-inset flex items-center justify-between gap-3 p-3 pl-4">
              <span className="flex min-w-0 flex-col">
                <span className="text-xs text-chalk-muted">Code du club</span>
                <span className="truncate font-fight text-2xl tracking-[0.12em] text-chalk">
                  ATLAS-7K2Q
                </span>
              </span>
              <Button
                variant="secondary"
                size="sm"
                icon={Copy}
                onClick={() =>
                  toast({ title: 'Code copié (exemple)', tone: 'success' })
                }
              >
                Copier
              </Button>
            </Reveal>
          </GlassPanel>

          <GlassPanel className="flex flex-col gap-5 p-5 sm:p-6 lg:col-span-3">
            <Reveal className="flex flex-col gap-2">
              <h3 className="text-xl text-chalk">
                Catégories par âge et poids
              </h3>
              <p className="text-sm text-chalk-muted">
                Benjamins à seniors, masculin et féminin, une catégorie par
                limite de poids.
              </p>
            </Reveal>
            <Reveal className="flex flex-wrap gap-2">
              <CategoryChip ageGroup="Minimes" sex="female" limit={42} />
              <CategoryChip ageGroup="Cadets" sex="male" limit={60} />
              <CategoryChip ageGroup="Cadets" sex="female" limit={55} />
              <CategoryChip ageGroup="Juniors" sex="male" limit={71} />
              <CategoryChip ageGroup="Seniors" sex="male" limit={91} open />
            </Reveal>
          </GlassPanel>

          <GlassPanel className="flex flex-col gap-5 p-5 sm:p-6 lg:col-span-3">
            <Reveal className="flex flex-col gap-2">
              <h3 className="text-xl text-chalk">Tirage au sort et tableaux</h3>
              <p className="text-sm text-chalk-muted">
                Le tirage forme les tableaux à élimination directe et place les
                exempts.
              </p>
            </Reveal>
            <Reveal>
              <MiniBracket {...DEMO_BRACKET} />
            </Reveal>
          </GlassPanel>

          <GlassPanel className="flex flex-col gap-5 p-5 sm:p-6 lg:col-span-3">
            <Reveal className="flex flex-col gap-2">
              <h3 className="text-xl text-chalk">Résultats et PDF</h3>
              <p className="text-sm text-chalk-muted">
                Saisie du vainqueur et de la méthode (KO, décision, forfait),
                puis export des tableaux et du palmarès.
              </p>
            </Reveal>
            <BoutCard
              number={13}
              round="Demi-finale"
              red={{ name: 'Hamza Ouazzani', club: 'Souss Combat Agadir' }}
              blue={{ name: 'Mehdi Alaoui', club: 'Fès Fighting Academy' }}
              status="completed"
              winner="blue"
              method="ko"
            />
            <Reveal>
              <Button
                variant="secondary"
                icon={FileDown}
                onClick={() =>
                  toast({ title: 'L’export PDF arrive à la phase 6' })
                }
              >
                Exporter le tableau en PDF
              </Button>
            </Reveal>
          </GlassPanel>
        </div>
      </section>

      {/* Fight day: a real sequence, so numbered. */}
      <section
        id="jour-de-combat"
        aria-labelledby="jour"
        className="scroll-mt-28"
      >
        <GlassPanel className="flex flex-col gap-8 p-5 sm:p-8">
          <Reveal
            as="h2"
            id="jour"
            className="max-w-xl text-2xl text-chalk sm:text-3xl"
          >
            Le jour du combat
          </Reveal>
          <ol className="grid grid-cols-1 gap-0 lg:grid-cols-5 lg:gap-6">
            {STEPS.map((step, index) => (
              <Reveal
                as="li"
                key={step.title}
                className="relative flex gap-4 pb-7 last:pb-0 lg:flex-col lg:gap-3 lg:pb-0"
              >
                <span
                  aria-hidden="true"
                  className="absolute top-12 bottom-1 left-[1.15rem] w-px bg-hairline-strong lg:hidden"
                />
                <span className="relative inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-hairline-strong font-fight text-xl text-chalk">
                  {index + 1}
                </span>
                <span className="flex flex-col gap-1.5">
                  <span className="text-base font-semibold text-chalk">
                    {step.title}
                  </span>
                  <span className="text-sm text-chalk-muted">{step.text}</span>
                </span>
              </Reveal>
            ))}
          </ol>
        </GlassPanel>
      </section>

      {/* Call to action. */}
      <GlassPanel
        as="section"
        aria-labelledby="rejoindre"
        className="flex flex-col gap-6 p-6 sm:p-10 lg:flex-row lg:items-center lg:justify-between"
      >
        <Reveal className="flex max-w-xl flex-col gap-3">
          <h2 id="rejoindre" className="text-2xl text-chalk sm:text-3xl">
            Votre club a reçu un code d’invitation ?
          </h2>
          <p className="text-chalk-muted">
            Créez votre compte coach et préparez les fiches de vos combattants
            avant l’ouverture des inscriptions.
          </p>
        </Reveal>
        <Reveal className="flex flex-wrap gap-2">
          <Button to="/register" size="lg" icon={KeyRound}>
            Créer mon compte coach
          </Button>
          <Button to="/login" size="lg" variant="secondary">
            Se connecter
          </Button>
        </Reveal>
      </GlassPanel>
    </div>
  )
}
