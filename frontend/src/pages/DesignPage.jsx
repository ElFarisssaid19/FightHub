import {
  Download,
  Inbox,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { AreaChart } from '../components/charts/AreaChart'
import { Donut } from '../components/charts/Donut'
import { LineChart } from '../components/charts/LineChart'
import { RadialProgress } from '../components/charts/RadialProgress'
import { Sparkline } from '../components/charts/Sparkline'
import { BoutCard } from '../components/domain/BoutCard'
import { CategoryChip } from '../components/domain/CategoryChip'
import { CornerTag } from '../components/domain/CornerTag'
import { FighterCard } from '../components/domain/FighterCard'
import { MiniBracket } from '../components/domain/MiniBracket'
import { Logo, LogoMark } from '../components/brand/Logo'
import { AppNav } from '../components/layout/AppNav'
import { LiquidGlass } from '../components/liquid/LiquidGlass'
import { Reveal } from '../components/motion/Reveal'
import { Stage } from '../components/motion/Stage'
import { Avatar } from '../components/ui/Avatar'
import { Badge, StatusBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Checkbox } from '../components/ui/Checkbox'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { DropdownMenu } from '../components/ui/DropdownMenu'
import { EmptyState } from '../components/ui/EmptyState'
import { FormField } from '../components/ui/FormField'
import { GlassPanel } from '../components/ui/GlassPanel'
import { Input } from '../components/ui/Input'
import { Modal } from '../components/ui/Modal'
import { PageHeader } from '../components/ui/PageHeader'
import { Pagination } from '../components/ui/Pagination'
import { SegmentedControl } from '../components/ui/SegmentedControl'
import { Select } from '../components/ui/Select'
import { Skeleton, SkeletonText } from '../components/ui/Skeleton'
import { Spinner } from '../components/ui/Spinner'
import { Stamp } from '../components/ui/Stamp'
import { StatCard } from '../components/ui/StatCard'
import { Switch } from '../components/ui/Switch'
import { Table } from '../components/ui/Table'
import { Tabs } from '../components/ui/Tabs'
import { Textarea } from '../components/ui/Textarea'
import { useToast } from '../components/ui/useToast'
import { MaterialsSection } from './design/MaterialsSection'
import {
  DEMO_BOUTS,
  DEMO_BRACKET,
  DEMO_CORNER_WINS,
  DEMO_DISCIPLINES,
  DEMO_FIGHTERS,
  DEMO_REGISTRATIONS,
  DEMO_STATS,
} from '../features/demo/fixtures'
import { INVITE_CODE_STATUS } from '../lib/domain'
import {
  BOUT_METHOD,
  BOUT_STATUS,
  FIGHTER_LEVEL,
  REGISTRATION_STATUS,
  TOURNAMENT_STATUS,
} from '../lib/domain'
import { formatWeight } from '../lib/format'

const COLORS = [
  ['chalk', '#F6F6F4', 'Texte principal, sur toutes les matières'],
  [
    'chalk-soft',
    '#DCDDE2',
    'Libellés inactifs des barres liquides et des puces',
  ],
  ['chalk-muted', '#C0C2C9', 'Texte secondaire, dépoli clair uniquement'],
  ['chalk-faint', 'blanc 42 %', 'Décor et désactivé uniquement'],
  [
    'signal',
    '#D61429',
    'Rouge projecteur : verre teinté de l’action principale',
  ],
  ['corner-red', '#FF4D3D', 'Coin rouge (repères, barres)'],
  ['corner-red-text', '#FFA89E', 'Texte coin rouge (dépoli clair)'],
  ['corner-blue', '#3D8BFF', 'Coin bleu (repères, barres)'],
  ['corner-blue-text', '#A8CAFF', 'Texte coin bleu (dépoli clair)'],
  ['gold', '#F5C542', 'Vainqueurs uniquement'],
  ['success', '#3DD9D0', 'Succès (texte : success-text #8CEAE4)'],
  ['warning', '#FF9F45', 'Avertissement (texte : warning-text #FFB979)'],
  ['danger', '#FF5D8F', 'Danger (texte : danger-text #FFA6C2)'],
  ['info', '#8F9BFF', 'Information (texte : info-text #B4BEFF)'],
  ['series-2', '#A3A7B3', 'Série 2 des graphiques (série 1 : blanc)'],
  ['series-3', '#6B7080', 'Série 3 des graphiques'],
]

const SWATCH = {
  chalk: 'bg-chalk',
  'chalk-soft': 'bg-chalk-soft',
  'chalk-muted': 'bg-chalk-muted',
  'chalk-faint': 'bg-chalk-faint',
  signal: 'bg-signal',
  'corner-red': 'bg-corner-red',
  'corner-red-text': 'bg-corner-red-text',
  'corner-blue': 'bg-corner-blue',
  'corner-blue-text': 'bg-corner-blue-text',
  gold: 'bg-gold',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
  'series-2': 'bg-series-2',
  'series-3': 'bg-series-3',
}

const TYPE_SCALE = [
  ['text-6xl', '76 px'],
  ['text-5xl', '61 px'],
  ['text-4xl', '49 px'],
  ['text-3xl', '39 px'],
  ['text-2xl', '31 px'],
  ['text-xl', '25 px'],
  ['text-lg', '20 px'],
  ['text-base', '16 px'],
  ['text-sm', '14 px'],
  ['text-xs', '13 px'],
]

const TABLE_ROWS = DEMO_FIGHTERS.map((f) => ({ ...f }))

function Section({ id, title, description, children }) {
  return (
    <GlassPanel
      as="section"
      aria-labelledby={id}
      className="flex flex-col gap-6 p-5 sm:p-8"
    >
      <Reveal className="flex flex-col gap-1.5">
        <h2 id={id} className="text-xl text-chalk">
          {title}
        </h2>
        {description && (
          <p className="max-w-2xl text-sm text-chalk-muted">{description}</p>
        )}
      </Reveal>
      {children}
    </GlassPanel>
  )
}

function Demo({ label, children, className }) {
  return (
    <Reveal className="flex flex-col gap-3">
      <h3 className="text-xs font-medium text-chalk-muted">{label}</h3>
      <div className={className ?? 'flex flex-wrap items-center gap-3'}>
        {children}
      </div>
    </Reveal>
  )
}

/**
 * Development styleguide: the materials, every token, component and state of
 * Phase 1B. Liquid demos (MaterialsSection, the hero BoutCard) sit directly
 * over the photo; everything else is in frosted sections.
 */
export function DesignPage() {
  const { toast } = useToast()
  const [replay, setReplay] = useState(0)
  const [period, setPeriod] = useState('month')
  const [switchOn, setSwitchOn] = useState(true)
  const [page, setPage] = useState(3)
  const [modalOpen, setModalOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  return (
    <Stage key={replay} className="flex flex-col gap-6">
      <PageHeader
        title="Styleguide"
        description="Matières, tokens, composants, graphiques et composants métier de FightHub. Visible en développement uniquement."
        actions={
          <Button
            variant="secondary"
            icon={RotateCcw}
            refract
            onClick={() => setReplay((n) => n + 1)}
          >
            Rejouer les animations
          </Button>
        }
      />

      <Section
        id="sg-marque"
        title="Marque"
        description="Le symbole « F » de la première version de FightHub (phase 0), restauré tel quel ; seul le rouge suit la palette (signal)."
      >
        <Demo label="Logo, symbole et favicon">
          <Logo />
          <Logo compact />
          <LogoMark className="size-12" />
          <img src="/favicon.svg" alt="Favicon FightHub" className="size-8" />
        </Demo>
      </Section>

      <MaterialsSection />

      <Section
        id="sg-roles"
        title="Navigation par rôle"
        description="Aperçu des deux navigations. Dans l’application, le rôle vient du compte connecté (super admin ou coach), jamais d’un sélecteur."
      >
        <Demo label="Super administrateur">
          <LiquidGlass
            refract={false}
            className="max-w-full overflow-x-auto p-1.5"
          >
            <AppNav role="super_admin" />
          </LiquidGlass>
        </Demo>
        <Demo label="Coach">
          <LiquidGlass
            refract={false}
            className="max-w-full overflow-x-auto p-1.5"
          >
            <AppNav role="coach" />
          </LiquidGlass>
        </Demo>
        <Demo label="Statuts des codes d’invitation (tampons)">
          {Object.entries(INVITE_CODE_STATUS).map(
            ([status, { label, tone }]) => (
              <Stamp key={status} tone={tone} size="sm">
                {label}
              </Stamp>
            ),
          )}
        </Demo>
      </Section>

      <Section
        id="sg-couleurs"
        title="Couleurs"
        description="Pas de vert ni de citron. Le rouge projecteur teinte l’action principale ; la sélection et le focus sont en verre blanc ; rouge et bleu restent aux coins, l’or aux vainqueurs."
      >
        <Reveal
          as="ul"
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          {COLORS.map(([name, value, usage]) => (
            <li key={name} className="glass-inset flex items-center gap-3 p-3">
              <span
                aria-hidden="true"
                className={`size-10 shrink-0 rounded-sm border border-hairline ${SWATCH[name]}`}
              />
              <span className="flex min-w-0 flex-col">
                <span className="text-sm font-medium text-chalk">
                  {name} <span className="text-chalk-muted">· {value}</span>
                </span>
                <span className="text-xs text-chalk-muted">{usage}</span>
              </span>
            </li>
          ))}
        </Reveal>
      </Section>

      <Section
        id="sg-surfaces"
        title="Surfaces imbriquées"
        description="Dans un panneau dépoli, rien ne floute plus : cartes en creux (glass-inset), puces (glass-chip), menus plus opaques."
      >
        <Reveal className="glass-inset flex flex-col gap-4 p-5">
          <p className="text-sm text-chalk">glass-inset : carte en creux</p>
          <div className="flex flex-wrap gap-3">
            <span className="glass-chip inline-flex h-9 items-center px-4 text-sm text-chalk">
              glass-chip : puce
            </span>
            <span className="glass-chip inline-flex h-9 items-center glass-hover px-4 text-sm text-chalk-soft">
              glass-chip + glass-hover
            </span>
          </div>
        </Reveal>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <GlassPanel level={2} interactive className="p-5">
            <p className="text-sm text-chalk">Carte interactive</p>
            <p className="mt-1 text-xs text-chalk-muted">
              Survol : soulèvement (souris, mouvement autorisé).
            </p>
          </GlassPanel>
          <div className="surface-menu p-5">
            <p className="text-sm text-chalk">surface-menu</p>
            <p className="mt-1 text-xs text-chalk-muted">
              Infobulles ouvertes dans un panneau (pas de flou imbriqué).
            </p>
          </div>
        </div>
      </Section>

      <Section
        id="sg-typo"
        title="Typographie"
        description="Geist pour l’interface. Big Shoulders Display pour l’identité combat : noms, VS, grands chiffres, tampons."
      >
        <Reveal as="ul" className="flex flex-col gap-3">
          {TYPE_SCALE.map(([cls, px]) => (
            <li
              key={cls}
              className="flex items-baseline gap-4 border-b border-hairline pb-3 last:border-0"
            >
              <span className="w-24 shrink-0 text-xs text-chalk-muted tabular-nums">
                {cls} · {px}
              </span>
              <span className={`${cls} truncate text-chalk`}>
                Pesée officielle
              </span>
            </li>
          ))}
        </Reveal>
        <Demo label="Identité combat (font-fight)">
          <span className="font-fight text-5xl text-chalk">Benali</span>
          <span className="font-fight text-5xl text-chalk-muted">VS</span>
          <span className="font-fight text-5xl text-chalk tabular-nums">
            14-3-0
          </span>
        </Demo>
        <Demo label="Chiffres tabulaires">
          <span className="text-chalk tabular-nums">
            {formatWeight(59.4)}, {formatWeight(61.8)}, {formatWeight(111.1)}
          </span>
        </Demo>
      </Section>

      <Section
        id="sg-boutons"
        title="Boutons"
        description="Principal : verre liquide teinté rouge projecteur. Secondaire : verre liquide clair. Dans un panneau, pas de lentille (refract seulement au-dessus de la photo)."
      >
        <Demo label="Variantes">
          <Button>Valider la pesée</Button>
          <Button variant="secondary">Modifier</Button>
          <Button variant="ghost">Annuler</Button>
          <Button variant="danger">Déclarer forfait</Button>
        </Demo>
        <Demo label="Tailles">
          <Button size="sm">Petit</Button>
          <Button size="md">Moyen</Button>
          <Button size="lg">Grand</Button>
        </Demo>
        <Demo label="Icônes, chargement, désactivé, lien">
          <Button icon={Plus}>Ajouter un combattant</Button>
          <Button variant="secondary" iconRight={Download}>
            Exporter
          </Button>
          <Button variant="secondary" icon={Pencil} iconOnly label="Modifier" />
          <Button loading>Tirage en cours</Button>
          <Button disabled>Désactivé</Button>
          <Button to="/" variant="ghost">
            Lien vers l’accueil
          </Button>
        </Demo>
      </Section>

      <Section id="sg-formulaires" title="Formulaires">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Reveal className="flex flex-col gap-5">
            <FormField
              label="Nom du combattant"
              required
              hint="Tel qu’il apparaît sur la licence."
            >
              <Input placeholder="Yassine Amrani" />
            </FormField>
            <FormField
              label="Poids officiel (kg)"
              error="Le poids doit être compris entre 20 et 150 kg."
            >
              <Input type="number" defaultValue="12" />
            </FormField>
            <FormField label="Recherche">
              <Input icon={Search} type="search" placeholder="Rechercher" />
            </FormField>
            <FormField label="Champ désactivé">
              <Input disabled defaultValue="Atlas Fight Club" />
            </FormField>
          </Reveal>
          <Reveal className="flex flex-col gap-5">
            <FormField label="Niveau">
              <Select
                placeholder="Choisir un niveau"
                defaultValue=""
                options={Object.entries(FIGHTER_LEVEL).map(
                  ([value, label]) => ({ value, label }),
                )}
              />
            </FormField>
            <FormField label="Remarques" hint="Visible par l’organisateur.">
              <Textarea placeholder="Allergies, blessures récentes…" />
            </FormField>
            <Checkbox
              label="Certificat médical fourni"
              description="Obligatoire avant la pesée."
              defaultChecked
            />
            <Checkbox label="Autorisation parentale (mineurs)" />
            <Switch
              checked={switchOn}
              onChange={setSwitchOn}
              label="Inscriptions ouvertes"
              description="Les coachs peuvent inscrire leurs combattants."
            />
            <SegmentedControl
              label="Période"
              value={period}
              onChange={setPeriod}
              options={[
                { value: 'week', label: 'Semaine' },
                { value: 'month', label: 'Mois' },
                { value: 'season', label: 'Saison' },
              ]}
            />
          </Reveal>
        </div>
      </Section>

      <Section
        id="sg-statuts"
        title="Badges et tampons"
        description="Le texte des badges reste blanc : la couleur est portée par la pastille."
      >
        <Demo label="Tournoi">
          {Object.keys(TOURNAMENT_STATUS).map((status) => (
            <StatusBadge key={status} type="tournament" status={status} />
          ))}
        </Demo>
        <Demo label="Inscription">
          {Object.keys(REGISTRATION_STATUS).map((status) => (
            <StatusBadge key={status} type="registration" status={status} />
          ))}
        </Demo>
        <Demo label="Combat">
          {Object.keys(BOUT_STATUS).map((status) => (
            <StatusBadge key={status} type="bout" status={status} />
          ))}
          <Badge tone="gold">Champion</Badge>
        </Demo>
        <Demo label="Tampons (méthodes et états)">
          {Object.entries(BOUT_METHOD).map(([key, method]) => (
            <Stamp key={key} tone={key === 'ko' ? 'gold' : 'neutral'}>
              {method.label}
            </Stamp>
          ))}
          <Stamp tone="bright">Finale</Stamp>
          <Stamp tone="info">Exempt</Stamp>
          <Stamp tone="warning">Hors poids</Stamp>
          <Stamp tone="danger">Disqualifié</Stamp>
          <Stamp tone="success" straight>
            Pesé
          </Stamp>
        </Demo>
      </Section>

      <Section id="sg-avatars" title="Avatars">
        <Demo label="Initiales, tailles et anneaux de coin">
          <Avatar name="Yassine Amrani" size="sm" />
          <Avatar name="Karim Benali" size="md" />
          <Avatar name="Salma Idrissi" size="lg" ring="red" />
          <Avatar name="Mehdi Alaoui" size="xl" ring="blue" />
          <Avatar name="Hamza Ouazzani" size="lg" ring="gold" />
          <Avatar name="Photo cassée" src="/introuvable.webp" size="lg" />
        </Demo>
      </Section>

      <Section
        id="sg-donnees"
        title="Tableau et pagination"
        description="Tableau dès md, cartes empilées en dessous."
      >
        <Reveal>
          <Table
            caption="Combattants du club"
            rows={TABLE_ROWS}
            columns={[
              { key: 'name', header: 'Combattant', primary: true },
              { key: 'club', header: 'Club' },
              {
                key: 'age',
                header: 'Âge',
                numeric: true,
                cell: (r) => `${r.age} ans`,
              },
              {
                key: 'weight',
                header: 'Poids',
                numeric: true,
                cell: (r) => formatWeight(r.weight),
              },
              {
                key: 'level',
                header: 'Niveau',
                cell: (r) => FIGHTER_LEVEL[r.level],
              },
              {
                key: 'record',
                header: 'Palmarès',
                numeric: true,
                cell: (r) =>
                  `${r.record.wins}-${r.record.losses}-${r.record.draws}`,
              },
            ]}
          />
        </Reveal>
        <Reveal>
          <Pagination page={page} pageCount={9} onPageChange={setPage} />
        </Reveal>
      </Section>

      <Section
        id="sg-interactions"
        title="Onglets, menu, fenêtres et notifications"
      >
        <Reveal>
          <Tabs
            label="Fiche du tournoi"
            tabs={[
              {
                id: 'categories',
                label: 'Catégories',
                content: (
                  <p className="text-sm text-chalk-muted">
                    36 catégories ouvertes.
                  </p>
                ),
              },
              {
                id: 'inscrits',
                label: 'Inscrits',
                content: (
                  <p className="text-sm text-chalk-muted">
                    214 combattants inscrits.
                  </p>
                ),
              },
              {
                id: 'tableaux',
                label: 'Tableaux',
                content: (
                  <p className="text-sm text-chalk-muted">
                    Le tirage au sort n’a pas encore eu lieu.
                  </p>
                ),
              },
            ]}
          />
        </Reveal>
        <Demo label="Menu déroulant, fenêtre, confirmation">
          <DropdownMenu
            label="Actions du combattant"
            align="start"
            items={[
              {
                label: 'Modifier la fiche',
                icon: Pencil,
                onSelect: () => toast({ title: 'Modifier la fiche' }),
              },
              {
                label: 'Voir le palmarès',
                icon: Trophy,
                onSelect: () => toast({ title: 'Voir le palmarès' }),
              },
              {
                label: 'Supprimer',
                icon: Trash2,
                tone: 'danger',
                separator: true,
                onSelect: () => setConfirmOpen(true),
              },
            ]}
            trigger={(props) => (
              <Button variant="secondary" icon={MoreHorizontal} {...props}>
                Actions
              </Button>
            )}
          />
          <Button variant="secondary" onClick={() => setModalOpen(true)}>
            Ouvrir une fenêtre
          </Button>
          <Button variant="danger" onClick={() => setConfirmOpen(true)}>
            Supprimer un combattant
          </Button>
        </Demo>
        <Demo label="Notifications">
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              toast({
                title: 'Pesée enregistrée',
                description: 'Yassine Amrani : 59,4 kg.',
                tone: 'success',
              })
            }
          >
            Succès
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              toast({
                title: 'Hors poids',
                description: 'Karim Benali dépasse la limite de 0,8 kg.',
                tone: 'warning',
              })
            }
          >
            Avertissement
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              toast({
                title: 'Échec de l’enregistrement',
                description: 'Vérifiez votre connexion puis réessayez.',
                tone: 'danger',
              })
            }
          >
            Erreur
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => toast({ title: 'Tirage au sort prévu à 9 h' })}
          >
            Information
          </Button>
        </Demo>
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title="Saisir la pesée"
          description="Poids officiel relevé sur la balance du tournoi."
          footer={
            <>
              <Button variant="secondary" onClick={() => setModalOpen(false)}>
                Annuler
              </Button>
              <Button
                onClick={() => {
                  setModalOpen(false)
                  toast({ title: 'Pesée enregistrée', tone: 'success' })
                }}
              >
                Enregistrer la pesée
              </Button>
            </>
          }
        >
          <FormField label="Poids (kg)" required>
            <Input type="number" step="0.1" placeholder="59,4" />
          </FormField>
        </Modal>
        <ConfirmDialog
          open={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          onConfirm={() =>
            new Promise((resolve) => setTimeout(resolve, 800)).then(() =>
              toast({ title: 'Combattant supprimé', tone: 'success' }),
            )
          }
          title="Supprimer Yassine Amrani ?"
          description="Sa fiche et ses inscriptions seront supprimées. Cette action est définitive."
          confirmLabel="Supprimer"
        />
      </Section>

      <Section id="sg-etats" title="États vides et chargement">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Reveal className="glass-inset">
            <EmptyState
              icon={Inbox}
              title="Aucun combattant inscrit"
              description="Inscrivez vos combattants avant la clôture du 10 décembre."
              action={<Button icon={Plus}>Inscrire un combattant</Button>}
            />
          </Reveal>
          <Reveal className="glass-inset flex flex-col gap-4 p-5">
            <Spinner label="Chargement des combattants" />
            <div className="flex items-center gap-3">
              <Skeleton className="size-12 rounded-full" />
              <SkeletonText lines={2} className="flex-1" />
            </div>
            <SkeletonText lines={3} />
          </Reveal>
        </div>
      </Section>

      <GlassPanel
        as="section"
        aria-label="Chiffres clés (exemple)"
        className="grid grid-cols-2 overflow-hidden xl:grid-cols-4"
      >
        {DEMO_STATS.map(({ id, ...stat }, index) => (
          <StatCard
            key={id}
            level={0}
            {...stat}
            icon={id === 'fighters' ? Users : undefined}
            className={
              index % 2 === 0
                ? 'border-r border-hairline'
                : index === 1
                  ? 'xl:border-r xl:border-hairline'
                  : undefined
            }
          />
        ))}
      </GlassPanel>

      <Section
        id="sg-graphiques"
        title="Graphiques"
        description="Traits blancs, gris pour les séries suivantes. Rouge et bleu seulement pour les coins, or seulement pour les vainqueurs. Titre visible, résumé lu par les lecteurs d’écran, infobulle au survol et aux flèches."
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Reveal className="glass-inset p-5">
            <AreaChart
              title="Inscriptions par semaine"
              seriesLabel="Inscriptions"
              labels={DEMO_REGISTRATIONS.labels}
              values={DEMO_REGISTRATIONS.values}
              summary="Les inscriptions passent de 8 à 47 par semaine en dix semaines."
            />
          </Reveal>
          <Reveal className="glass-inset p-5">
            <LineChart
              title="Pesés et inscrits, jour du tournoi"
              labels={['7 h', '8 h', '9 h', '10 h', '11 h', '12 h']}
              series={[
                {
                  id: 'inscrits',
                  label: 'Inscrits',
                  values: [214, 214, 214, 214, 214, 214],
                },
                {
                  id: 'peses',
                  label: 'Pesés',
                  values: [12, 58, 104, 151, 188, 205],
                },
              ]}
              summary="À midi, 205 des 214 inscrits sont pesés."
            />
          </Reveal>
          <Reveal className="glass-inset p-5">
            <LineChart
              title="Victoires par coin, par journée"
              labels={['J1', 'J2', 'J3', 'J4', 'J5', 'J6']}
              series={[
                {
                  id: 'rouge',
                  label: 'Coin rouge',
                  values: [6, 9, 8, 12, 10, 13],
                  color: 'var(--color-corner-red)',
                },
                {
                  id: 'bleu',
                  label: 'Coin bleu',
                  values: [5, 7, 10, 9, 11, 7],
                  color: 'var(--color-corner-blue)',
                },
              ]}
              summary="Le coin rouge gagne 58 combats en six journées, le coin bleu 49."
            />
          </Reveal>
          <Reveal className="glass-inset p-5">
            <Donut
              title="Victoires par coin"
              centerLabel="combats"
              segments={DEMO_CORNER_WINS}
              summary="107 combats : 58 victoires pour le coin rouge, 49 pour le coin bleu."
            />
          </Reveal>
          <Reveal className="glass-inset p-5">
            <Donut
              title="Combattants par discipline"
              centerLabel="combattants"
              segments={DEMO_DISCIPLINES}
              summary="118 en kickboxing, 61 en K-1, 35 en muay-thaï et MMA."
            />
          </Reveal>
          <Reveal className="glass-inset flex flex-col gap-6 p-5">
            <div className="flex flex-wrap items-end justify-around gap-6">
              <RadialProgress value={162} max={214} label="Pesés" size="lg" />
              <RadialProgress
                value={9}
                max={36}
                label="Titres attribués"
                tone="gold"
              />
              <RadialProgress
                value={3}
                max={10}
                label="Tapis prêts"
                size="sm"
                tone="chalk"
              />
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-chalk-muted">Sparkline</span>
              <Sparkline
                data={[3, 5, 4, 8, 7, 11, 10, 14]}
                label="Progression des inscriptions"
                className="max-w-40"
              />
              <Sparkline
                data={[9, 7, 8, 5, 6, 3]}
                tone="red"
                label="Victoires du coin rouge, en baisse"
                className="max-w-40"
              />
            </div>
          </Reveal>
        </div>
      </Section>

      <BoutCard
        hero
        number={21}
        round="Finale"
        red={{ name: 'Yassine Amrani', club: 'Atlas Fight Club', weight: 59.4 }}
        blue={{ name: 'Karim Benali', club: 'Casa Kick Team', weight: 59.8 }}
        category={<CategoryChip ageGroup="Cadets" sex="male" limit={60} />}
      />

      <Section id="sg-metier" title="Composants métier">
        <Demo label="Coins et catégories">
          <CornerTag corner="red" />
          <CornerTag corner="blue" />
          <CornerTag corner="red" compact />
          <CategoryChip ageGroup="Cadets" sex="male" limit={60} />
          <CategoryChip ageGroup="Juniors" sex="female" limit={52} />
          <CategoryChip ageGroup="Seniors" sex="male" limit={91} open />
        </Demo>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {DEMO_FIGHTERS.map((fighter) => (
            <FighterCard key={fighter.id} {...fighter} interactive />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {DEMO_BOUTS.map(({ id, category, ...bout }) => (
            <BoutCard
              key={id}
              {...bout}
              category={<CategoryChip {...category} />}
            />
          ))}
          <BoutCard
            number={15}
            round="Finale"
            red={{ name: 'Nadia Berrada', club: 'Rabat Warriors', weight: 55 }}
            blue={{ name: 'Imane Fassi', club: 'Casa Kick Team', weight: 54.6 }}
            status="completed"
            winner="red"
            method="decision"
          />
          <BoutCard
            number={9}
            round="Quart de finale"
            red={{ name: 'Anas Bennani', club: 'Club Nour Chichaoua' }}
            blue={{ name: 'Omar Tazi', club: 'Atlas Fight Club' }}
            status="completed"
            winner="blue"
            method="walkover"
          />
        </div>
        <Demo label="Mini tableau" className="max-w-md">
          <MiniBracket {...DEMO_BRACKET} className="w-full" />
        </Demo>
      </Section>
    </Stage>
  )
}
