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

/** Weight with only the decimals it has: "62 kg", "62,5 kg", "62,75 kg". */
export function formatPreciseWeight(kg) {
  const hundredths = Math.round(kg * 100)
  let decimals = 2
  if (hundredths % 100 === 0) decimals = 0
  else if (hundredths % 10 === 0) decimals = 1
  return formatWeight(kg, decimals)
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

/**
 * Age in full years today (or on `on`) for a YYYY-MM-DD birth date, or null
 * for an incomplete or invalid date.
 */
export function ageFromBirthDate(birthDate, on = new Date()) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate ?? '')
  if (!match) return null
  const [year, month, day] = match.slice(1).map(Number)
  const date = new Date(year, month - 1, day)
  if (date.getMonth() !== month - 1 || date.getDate() !== day) return null

  let age = on.getFullYear() - year
  const beforeBirthday =
    on.getMonth() + 1 < month ||
    (on.getMonth() + 1 === month && on.getDate() < day)
  if (beforeBirthday) age -= 1
  return age
}

/** "20 ans", "1 an" */
export function formatAge(age) {
  return `${age} ${age > 1 ? 'ans' : 'an'}`
}

const dateTimeFormatter = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Africa/Casablanca',
})

/** "28 déc. 2026, 23:59" (Casablanca time). */
export function formatDateTime(iso) {
  return dateTimeFormatter.format(new Date(iso))
}

const dayFormatter = new Intl.DateTimeFormat(LOCALE, {
  day: '2-digit',
  timeZone: 'Africa/Casablanca',
})
const monthFormatter = new Intl.DateTimeFormat(LOCALE, {
  month: 'short',
  timeZone: 'Africa/Casablanca',
})

/** Day and short month of a YYYY-MM-DD date: { day: "02", month: "janv." }. */
export function dateParts(isoDate) {
  const date = new Date(`${isoDate}T12:00:00Z`)
  return { day: dayFormatter.format(date), month: monthFormatter.format(date) }
}

/** "2 – 3 janv. 2027", or one date when there is no end date. */
export function formatDateRange(startsOn, endsOn) {
  if (!endsOn || endsOn === startsOn) return formatDate(`${startsOn}T12:00:00Z`)
  return `${formatDate(`${startsOn}T12:00:00Z`)} au ${formatDate(`${endsOn}T12:00:00Z`)}`
}

/**
 * Time left until `iso`, short French: "3 j 4 h", "5 h 12 min", "8 min",
 * or null once it has passed.
 */
export function formatCountdown(iso, now = Date.now()) {
  const ms = new Date(iso).getTime() - now
  if (ms <= 0) return null
  const minutes = Math.floor(ms / 60_000)
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  if (days > 0) return `${days} j ${hours} h`
  if (hours > 0) return `${hours} h ${minutes % 60} min`
  return `${Math.max(minutes, 1)} min`
}

/** "62,5" for a form field (comma decimals, no useless zeros). */
export function weightToInput(kg) {
  if (kg === null || kg === undefined || kg === '') return ''
  return String(Number(kg)).replace('.', ',')
}

/** "1 combattant", "3 combattants". */
export function plural(count, singular, pluralForm = `${singular}s`) {
  return `${formatNumber(count)} ${count > 1 ? pluralForm : singular}`
}
