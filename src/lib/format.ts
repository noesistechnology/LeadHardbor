// Native Intl instead of a date/number library.

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const integer = new Intl.NumberFormat('en-US')

const longDate = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

const shortDate = new Intl.DateTimeFormat('en-US', { month: 'numeric', day: 'numeric', year: '2-digit' })

const dayMonth = new Intl.DateTimeFormat('en-US', { month: '2-digit', day: '2-digit' })

export function money(value: number | null | undefined): string {
  return currency.format(value ?? 0)
}

export function number(value: number | null | undefined): string {
  return integer.format(value ?? 0)
}

export function percent(value: number | null | undefined): string {
  return `${(value ?? 0).toFixed(2)}%`
}

/** Returns an em dash for a missing or unparseable date rather than "Invalid Date". */
export function formatDate(value: string | Date | null | undefined): string {
  const date = toDate(value)
  return date ? longDate.format(date) : '—'
}

export function formatShortDate(value: string | Date | null | undefined): string {
  const date = toDate(value)
  return date ? shortDate.format(date) : '—'
}

export function formatDayMonth(value: string | Date | null | undefined): string {
  const date = toDate(value)
  return date ? dayMonth.format(date) : ''
}

export function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/** Start/end of a trailing window, used by every statistics screen. */
export function dateRange(days: number): { from: Date; to: Date } {
  const to = new Date()
  to.setHours(23, 59, 59, 999)
  const from = new Date(to)
  from.setDate(from.getDate() - days)
  from.setHours(0, 0, 0, 0)
  return { from, to }
}
