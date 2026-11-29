import { cn } from '../../lib/cn'

/**
 * @typedef {object} Column
 * @property {string} key
 * @property {React.ReactNode} header
 * @property {(row: any) => React.ReactNode} [cell] defaults to row[key]
 * @property {'start' | 'end'} [align]
 * @property {boolean} [numeric] tabular figures, aligned to the end
 * @property {boolean} [primary] title of the stacked card on mobile
 * @property {boolean} [hideOnMobile]
 */

function renderCell(column, row) {
  return column.cell ? column.cell(row) : row[column.key]
}

/**
 * Responsive data table: a real <table> from `md` up, stacked glass cards
 * (description lists) below. Put it inside a GlassPanel.
 *
 * @param {{ columns: Column[], rows: any[], caption: string, captionHidden?: boolean, getRowKey?: (row: any) => string | number, empty?: React.ReactNode, className?: string }} props
 */
export function Table({
  columns,
  rows,
  caption,
  captionHidden = true,
  getRowKey = (row) => row.id,
  empty,
  className,
}) {
  if (rows.length === 0 && empty) return empty

  const primary = columns.find((column) => column.primary) ?? columns[0]
  const details = columns.filter(
    (column) => column !== primary && !column.hideOnMobile,
  )

  return (
    <div className={className}>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-sm">
          <caption
            className={cn(
              captionHidden
                ? 'sr-only'
                : 'pb-3 text-left text-sm text-chalk-muted',
            )}
          >
            {caption}
          </caption>
          <thead>
            <tr className="border-b border-hairline">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cn(
                    'px-4 py-3 text-xs font-medium text-chalk-muted first:pl-2 last:pr-2',
                    (column.numeric || column.align === 'end') && 'text-right',
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={getRowKey(row)}
                className="border-b border-hairline transition-colors duration-(--duration-fast) last:border-b-0 hover:bg-chalk/5"
              >
                {columns.map((column) => {
                  const Cell = column === primary ? 'th' : 'td'
                  return (
                    <Cell
                      key={column.key}
                      scope={column === primary ? 'row' : undefined}
                      className={cn(
                        'px-4 py-3.5 text-chalk first:pl-2 last:pr-2',
                        column === primary ? 'font-medium' : 'font-normal',
                        (column.numeric || column.align === 'end') &&
                          'text-right',
                        column.numeric && 'tabular-nums',
                      )}
                    >
                      {renderCell(column, row)}
                    </Cell>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul aria-label={caption} className="flex flex-col gap-3 md:hidden">
        {rows.map((row) => (
          <li key={getRowKey(row)} className="glass-inset p-4">
            <p className="font-medium text-chalk">{renderCell(primary, row)}</p>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              {details.map((column) => (
                <div key={column.key} className="flex min-w-0 flex-col gap-0.5">
                  <dt className="text-xs text-chalk-muted">{column.header}</dt>
                  <dd
                    className={cn(
                      'min-w-0 text-chalk',
                      column.numeric && 'tabular-nums',
                    )}
                  >
                    {renderCell(column, row)}
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </div>
  )
}
