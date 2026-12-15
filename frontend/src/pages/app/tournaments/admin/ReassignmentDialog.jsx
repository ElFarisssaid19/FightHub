import { ArrowRight } from 'lucide-react'
import { Button } from '../../../../components/ui/Button'
import { Modal } from '../../../../components/ui/Modal'
import { reassignmentSummary } from '../tournamentUtils'

/**
 * The re-assignment report (contract 5.5) after a category change or a new
 * start date: counts, then who moved from where to where.
 *
 * @param {{ report: object | null, onClose: () => void }} props
 */
export function ReassignmentDialog({ report, onClose }) {
  return (
    <Modal
      open={Boolean(report)}
      onClose={onClose}
      title="Réaffectation des inscriptions"
      description={report ? reassignmentSummary(report) : undefined}
      size="lg"
      footer={<Button onClick={onClose}>J’ai compris</Button>}
    >
      {report && (
        <div className="flex flex-col gap-4">
          <dl className="glass-inset grid grid-cols-2 sm:grid-cols-4">
            {[
              ['Vérifiées', report.checked],
              ['Changées', report.moved],
              ['Sans catégorie désormais', report.unassigned],
              ['Total sans catégorie', report.without_category],
            ].map(([label, value], index) => (
              <div
                key={label}
                className={
                  index < 3
                    ? 'flex flex-col gap-1 border-hairline p-3 sm:border-r'
                    : 'flex flex-col gap-1 p-3'
                }
              >
                <dt className="text-xs text-chalk-muted">{label}</dt>
                <dd className="font-fight text-3xl text-chalk tabular-nums">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          {report.changes.length > 0 && (
            <ul aria-label="Changements" className="flex flex-col gap-2">
              {report.changes.map((change) => (
                <li
                  key={change.registration_id}
                  className="glass-inset flex flex-col gap-1.5 px-4 py-3"
                >
                  <p className="text-sm font-medium text-chalk">
                    {change.fighter.full_name}{' '}
                    <span className="font-normal text-chalk-muted">
                      ({change.club.name})
                    </span>
                  </p>
                  <p className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-chalk-muted">
                      {change.from?.name ?? 'Sans catégorie'}
                    </span>
                    <ArrowRight
                      aria-label="vers"
                      className="size-4 text-chalk-muted"
                    />
                    <span
                      className={
                        change.to
                          ? 'text-chalk'
                          : 'font-medium text-warning-text'
                      }
                    >
                      {change.to?.name ?? 'Sans catégorie'}
                    </span>
                  </p>
                </li>
              ))}
            </ul>
          )}
          {report.without_category > 0 && (
            <p className="text-sm text-chalk-muted">
              Les inscriptions sans catégorie restent inscrites : ajoutez une
              catégorie qui leur correspond ou corrigez leur poids déclaré.
            </p>
          )}
        </div>
      )}
    </Modal>
  )
}
