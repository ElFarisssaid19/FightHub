const LOCALE = 'fr-MA'

const numberFormatters = new Map()

/**
 * Format a number the French way (narrow no-break space for thousands,
 * comma for decimals).
 *
 * @param {number} value
 * @param {number} [decimals]
 */
export function formatNumber(value, decimals = 0) {
  if (!numberFormatters.has(decimals)) {
    numberFormatters.set(
      decimals,
      new Intl.NumberFormat(LOCALE, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }),
    )
  }

  return numberFormatters.get(decimals).format(value)
}

/** "59,4 kg" */
export function formatWeight(kg, decimals = 1) {
  return `${formatNumber(kg, decimals)} kg`
}

/** Fight record "12-3-1" (victoires-défaites-nuls). */
export function formatRecord({ wins = 0, losses = 0, draws = 0 } = {}) {
  return `${wins}-${losses}-${draws}`
}

/** Initials from a full name: "Yassine El Amrani" gives "YE". */
export function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

const dateFormatter = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'long',
  timeZone: 'Africa/Casablanca',
})

/** "14 décembre" */
export function formatDayMonth(isoDate) {
  return dateFormatter.format(new Date(isoDate))
}

const fullDateFormatter = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Africa/Casablanca',
})

/** "14 déc. 2026" */
export function formatDate(isoDate) {
  return fullDateFormatter.format(new Date(isoDate))
}

/** Local calendar date as YYYY-MM-DD, `days` from today. */
export function isoDateFromToday(days = 0) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/** First name of a full name ("Hamza Ouali" gives "Hamza"). */
export function firstName(name = '') {
  return name.trim().split(/\s+/)[0] ?? ''
}
