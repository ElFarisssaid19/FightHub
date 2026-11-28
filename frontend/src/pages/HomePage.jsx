import { StatusBadge } from '../components/StatusBadge'
import { useHealth } from '../features/health/useHealth'

const timeFormatter = new Intl.DateTimeFormat('fr-MA', {
  dateStyle: 'long',
  timeStyle: 'medium',
  timeZone: 'Africa/Casablanca',
})

function StatusRow({ label, variant, text }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <dt className="font-medium">{label}</dt>
      <dd>
        <StatusBadge variant={variant}>{text}</StatusBadge>
      </dd>
    </div>
  )
}

export function HomePage() {
  const { data, isPending, isError, refetch, isFetching } = useHealth()

  let api = { variant: 'pending', text: 'Vérification…' }
  let database = { variant: 'pending', text: 'Vérification…' }

  if (isError) {
    api = { variant: 'error', text: 'Injoignable' }
    database = { variant: 'error', text: 'Inconnue' }
  } else if (!isPending) {
    api = { variant: 'ok', text: 'Opérationnelle' }
    database =
      data.database === 'ok'
        ? { variant: 'ok', text: 'Connectée' }
        : { variant: 'error', text: 'Indisponible' }
  }

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-3xl font-bold tracking-tight">
          Bienvenue sur FightHub
        </h1>
        <p className="mt-2 max-w-2xl text-zinc-600">
          Gestion des tournois de sports de combat pour les clubs marocains :
          combattants, catégories, pesée, tirage au sort et tableaux à
          élimination directe.
        </p>
      </section>

      <section
        aria-labelledby="status-title"
        className="max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center justify-between">
          <h2 id="status-title" className="text-lg font-semibold">
            État du système
          </h2>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="rounded-md px-3 py-1.5 text-sm font-medium text-zinc-700 ring-1 ring-zinc-300 hover:bg-zinc-50 disabled:opacity-50"
          >
            Actualiser
          </button>
        </div>

        <dl className="mt-4 divide-y divide-zinc-100">
          <StatusRow label="API" {...api} />
          <StatusRow label="Base de données" {...database} />
        </dl>

        {data?.time && (
          <p className="mt-4 text-sm text-zinc-500">
            Dernière vérification : {timeFormatter.format(new Date(data.time))}
          </p>
        )}
        {isError && (
          <p role="alert" className="mt-4 text-sm text-red-700">
            Impossible de joindre l’API. Vérifiez que le serveur Laravel tourne
            sur le port 8010.
          </p>
        )}
      </section>
    </div>
  )
}
