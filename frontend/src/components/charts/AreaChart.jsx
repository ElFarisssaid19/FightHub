import { CartesianChart } from './CartesianChart'

/**
 * One series with a hatched néon area: the line draws itself, then the
 * hatching sweeps in diagonally.
 *
 * @param {{ labels: string[], values: number[], seriesLabel: string, title: string, summary: string, height?: number, formatValue?: (n: number) => string, actions?: React.ReactNode, titleHidden?: boolean, className?: string }} props
 */
export function AreaChart({ values, seriesLabel, ...props }) {
  return (
    <CartesianChart
      {...props}
      area
      series={[{ id: 'main', label: seriesLabel, values }]}
    />
  )
}
