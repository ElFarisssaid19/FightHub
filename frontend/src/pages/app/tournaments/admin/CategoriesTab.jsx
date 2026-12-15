import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Layers,
  Lock,
  Pencil,
  Plus,
  Trash2,
  TriangleAlert,
  WandSparkles,
} from 'lucide-react'
import { useState } from 'react'
import { Badge } from '../../../../components/ui/Badge'
import { Button } from '../../../../components/ui/Button'
import { ConfirmDialog } from '../../../../components/ui/ConfirmDialog'
import { EmptyState } from '../../../../components/ui/EmptyState'
import { useToast } from '../../../../components/ui/useToast'
import {
  useCategoryPresets,
  useDeleteCategory,
  useReorderCategories,
} from '../../../../features/tournaments/useTournaments'
import { cn } from '../../../../lib/cn'
import { formatNumber, plural } from '../../../../lib/format'
import {
  groupCategories,
  reassignmentSummary,
  useErrorToast,
} from '../tournamentUtils'
import { CategoryFormModal } from './CategoryFormModal'
import { GenerateCategoriesModal } from './GenerateCategoriesModal'
import { ReassignmentDialog } from './ReassignmentDialog'

/** "0 combattant" and "1 seul" warn: no opponent to draw. */
function FewFighters({ active }) {
  if (active > 1) return null
  return (
    <Badge tone="warning" size="sm">
      {active === 0 ? 'Aucun combattant' : '1 seul combattant'}
    </Badge>
  )
}

function CategoryRow({
  category,
  manage,
  reorder,
  onEdit,
  onDelete,
  onMove,
  first,
  last,
}) {
  const counts = category.counts
  const detail = [
    counts.weighed_in > 0 && `${counts.weighed_in} pesés`,
    counts.withdrawn > 0 && `${counts.withdrawn} forfaits`,
    counts.disqualified > 0 && `${counts.disqualified} disqualifiés`,
  ].filter(Boolean)

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
      <span className="w-24 shrink-0 font-fight text-2xl text-chalk tabular-nums">
        {category.weight_label}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm text-chalk">{category.name}</span>
        <span className="text-xs text-chalk-muted">{category.label}</span>
      </span>
      <span className="flex items-center gap-2 text-sm">
        <span className="text-chalk tabular-nums">
          {plural(counts.active, 'inscrit')}
        </span>
        {detail.length > 0 && (
          <span className="text-xs text-chalk-muted">
            ({detail.join(', ')})
          </span>
        )}
        <FewFighters active={counts.active} />
      </span>
      {reorder ? (
        <span className="flex gap-1">
          <Button
            variant="ghost"
            size="sm"
            icon={ArrowUp}
            iconOnly
            label={`Monter ${category.name}`}
            disabled={first}
            onClick={() => onMove(-1)}
          />
          <Button
            variant="ghost"
            size="sm"
            icon={ArrowDown}
            iconOnly
            label={`Descendre ${category.name}`}
            disabled={last}
            onClick={() => onMove(1)}
          />
        </span>
      ) : (
        manage && (
          <span className="flex gap-1">
            <Button
              variant="ghost"
              size="sm"
              icon={Pencil}
              iconOnly
              label={`Modifier ${category.name}`}
              onClick={onEdit}
            />
            <Button
              variant="ghost"
              size="sm"
              icon={Trash2}
              iconOnly
              label={`Supprimer ${category.name}`}
              onClick={onDelete}
            />
          </span>
        )
      )}
    </li>
  )
}

/** Catégories: grouped by sex and age group, with their counts. */
export function CategoriesTab({ tournament }) {
  const { toast } = useToast()
  const notify = useErrorToast()
  const presets = useCategoryPresets()
  const remove = useDeleteCategory()
  const reorder = useReorderCategories()
  const [editing, setEditing] = useState(null) // null | 'new' | category
  const [deleting, setDeleting] = useState(null)
  const [generating, setGenerating] = useState(false)
  const [report, setReport] = useState(null)
  const [order, setOrder] = useState(null) // reorder mode: ids per group

  const manage = tournament.can.manage_categories
  const categories = tournament.categories
  const groups = groupCategories(categories, presets.data ?? [])
  const byId = new Map(categories.map((c) => [c.id, c]))
  const shown = order
    ? order.map(({ key, ids }) => ({
        ...groups.find((group) => group.key === key),
        items: ids.map((id) => byId.get(id)).filter(Boolean),
      }))
    : groups
  const few = categories.filter((c) => c.counts.active <= 1).length

  function showReassignment(result, title) {
    const changes = result.reassignment?.changes ?? []
    toast({
      title,
      description: reassignmentSummary(result.reassignment),
      tone: changes.some((c) => c.to === null) ? 'warning' : 'success',
    })
    if (changes.length > 0) setReport(result.reassignment)
  }

  async function confirmDelete() {
    try {
      await remove.mutateAsync({ tournamentId: tournament.id, id: deleting.id })
      toast({
        title: 'Catégorie supprimée',
        description: deleting.name,
        tone: 'success',
      })
    } catch (error) {
      notify(error, `Impossible de supprimer ${deleting.name}`)
    }
  }

  function startReorder() {
    setOrder(
      groups.map((group) => ({
        key: group.key,
        ids: group.items.map((c) => c.id),
      })),
    )
  }

  function moveItem(groupIndex, index, delta) {
    setOrder((current) =>
      current.map((group, g) => {
        if (g !== groupIndex) return group
        const ids = [...group.ids]
        ;[ids[index], ids[index + delta]] = [ids[index + delta], ids[index]]
        return { ...group, ids }
      }),
    )
  }

  function moveGroup(groupIndex, delta) {
    setOrder((current) => {
      const next = [...current]
      ;[next[groupIndex], next[groupIndex + delta]] = [
        next[groupIndex + delta],
        next[groupIndex],
      ]
      return next
    })
  }

  async function saveOrder() {
    try {
      await reorder.mutateAsync({
        tournamentId: tournament.id,
        ids: order.flatMap((group) => group.ids),
      })
      toast({ title: 'Ordre enregistré', tone: 'success' })
      setOrder(null)
    } catch (error) {
      notify(error, 'Ordre non enregistré')
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-chalk-muted">
          {plural(categories.length, 'catégorie')}
          {few > 0 && (
            <>
              {', dont '}
              <span className="text-warning-text">
                {formatNumber(few)} avec 0 ou 1 combattant
              </span>
            </>
          )}
          .
        </p>
        <div className="flex flex-wrap gap-2">
          {order ? (
            <>
              <Button variant="secondary" onClick={() => setOrder(null)}>
                Annuler
              </Button>
              <Button loading={reorder.isPending} onClick={saveOrder}>
                Enregistrer l’ordre
              </Button>
            </>
          ) : (
            <>
              {categories.length > 1 && (
                <Button
                  variant="ghost"
                  icon={ArrowUpDown}
                  onClick={startReorder}
                >
                  Réordonner
                </Button>
              )}
              {manage && (
                <>
                  <Button
                    variant="secondary"
                    icon={WandSparkles}
                    onClick={() => setGenerating(true)}
                  >
                    Générer depuis les modèles
                  </Button>
                  <Button icon={Plus} onClick={() => setEditing('new')}>
                    Ajouter une catégorie
                  </Button>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {!manage && (
        <p className="glass-inset flex items-start gap-2.5 px-4 py-3 text-sm text-chalk-muted">
          <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          La pesée a commencé : les catégories ne se créent, ne se modifient et
          ne se suppriment plus. L’ordre d’affichage reste modifiable.
        </p>
      )}

      {order && (
        <p className="text-sm text-chalk-muted" role="status">
          Déplacez les catégories dans leur groupe, ou les groupes entre eux,
          puis enregistrez. L’ordre sert à l’affichage, pas à l’attribution.
        </p>
      )}

      {categories.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="Aucune catégorie"
          description="Générez les catégories d’âge et de poids depuis un modèle, ou ajoutez-les une à une. Il en faut au moins une pour ouvrir les inscriptions."
          action={
            manage && (
              <Button icon={WandSparkles} onClick={() => setGenerating(true)}>
                Générer depuis les modèles
              </Button>
            )
          }
        />
      ) : (
        <div className="flex flex-col gap-4">
          {shown.map((group, groupIndex) => {
            const active = group.items.reduce(
              (sum, c) => sum + c.counts.active,
              0,
            )
            return (
              <section
                key={group.key}
                aria-labelledby={`groupe-${group.key}`}
                className="glass-inset overflow-hidden"
              >
                <header className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-4 py-3">
                  <h3
                    id={`groupe-${group.key}`}
                    className="flex flex-wrap items-baseline gap-x-2 text-base font-medium text-chalk"
                  >
                    {group.title}
                    <span className="text-sm font-normal text-chalk-muted">
                      {group.ages}
                    </span>
                  </h3>
                  <span className="flex items-center gap-3">
                    <span className="text-sm text-chalk-muted tabular-nums">
                      {plural(group.items.length, 'catégorie')},{' '}
                      {plural(active, 'inscrit')}
                    </span>
                    {order && (
                      <span className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={ArrowUp}
                          iconOnly
                          label={`Monter le groupe ${group.title}`}
                          disabled={groupIndex === 0}
                          onClick={() => moveGroup(groupIndex, -1)}
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={ArrowDown}
                          iconOnly
                          label={`Descendre le groupe ${group.title}`}
                          disabled={groupIndex === shown.length - 1}
                          onClick={() => moveGroup(groupIndex, 1)}
                        />
                      </span>
                    )}
                  </span>
                </header>
                <ul className={cn('divide-y divide-hairline')}>
                  {group.items.map((category, index) => (
                    <CategoryRow
                      key={category.id}
                      category={category}
                      manage={manage}
                      reorder={Boolean(order)}
                      first={index === 0}
                      last={index === group.items.length - 1}
                      onMove={(delta) => moveItem(groupIndex, index, delta)}
                      onEdit={() => setEditing(category)}
                      onDelete={() => setDeleting(category)}
                    />
                  ))}
                </ul>
              </section>
            )
          })}
        </div>
      )}

      {tournament.counts.registrations.without_category > 0 && (
        <p className="flex items-start gap-2 text-sm text-warning-text">
          <TriangleAlert
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0"
          />
          {plural(
            tournament.counts.registrations.without_category,
            'inscription',
          )}{' '}
          active
          {tournament.counts.registrations.without_category > 1 ? 's' : ''} sans
          catégorie : ajoutez une catégorie qui leur correspond ou corrigez leur
          poids déclaré.
        </p>
      )}

      <CategoryFormModal
        open={editing !== null}
        onClose={() => setEditing(null)}
        tournament={tournament}
        category={editing === 'new' ? null : editing}
        onSaved={(result) => {
          setEditing(null)
          showReassignment(
            result,
            editing === 'new' ? 'Catégorie ajoutée' : 'Catégorie enregistrée',
          )
        }}
      />
      <GenerateCategoriesModal
        open={generating}
        onClose={() => setGenerating(false)}
        tournament={tournament}
        presets={presets.data}
        onShowReport={setReport}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title={deleting ? `Supprimer ${deleting.name} ?` : ''}
        description="Possible seulement si aucun combattant actif n’y est inscrit. Ses forfaits et disqualifiés restent, sans catégorie."
        confirmLabel="Supprimer"
      />
      <ReassignmentDialog report={report} onClose={() => setReport(null)} />
    </div>
  )
}
