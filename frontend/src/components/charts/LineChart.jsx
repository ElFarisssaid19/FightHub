import { CartesianChart } from './CartesianChart'

/**
 * One to three lines over the same x labels. Lines draw themselves on view.
 * A legend appears from two series.
 *
 * @param {{ labels: string[], series: { id: string, label: string, values: number[] }[], title: string, summary: string, height?: number, formatValue?: (n: number) => string, actions?: React.ReactNode, titleHidden?: boolean, className?: string }} props
 */
export function LineChart(props) {
  return <CartesianChart {...props} />
}
