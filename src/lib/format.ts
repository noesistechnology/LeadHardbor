// Native Intl instead of a date/number library.

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const integer = new Intl.NumberFormat('en-US')

const longDateOpts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }
const shortDateOpts: Intl.DateTimeFormatOptions = {
  month: 'numeric',
  day: 'numeric',
  year: '2-digit',
}
const dayMonthOpts: Intl.DateTimeFormatOptions = { month: '2-digit', day: '2-digit' }

const longDate = new Intl.DateTimeFormat('en-US', longDateOpts)
const shortDate = new Intl.DateTimeFormat('en-US', shortDateOpts)
const dayMonth = new Intl.DateTimeFormat('en-US', dayMonthOpts)

/*
 * The API sends calendar dates as UTC midnight ("2026-09-01T00:00:00Z"). Rendering
 * those in the browser's zone shows the *previous* day anywhere west of UTC — a
 * payout dated Sep 1 appeared as Aug 31 in the US. So a value that is exactly UTC
 * midnight is treated as a calendar date and formatted in UTC; anything with a real
 * time-of-day stays local, where the local rendering is the correct one.
 */
const longDateUtc = new Intl.DateTimeFormat('en-US', { ...longDateOpts, timeZone: 'UTC' })
const shortDateUtc = new Intl.DateTimeFormat('en-US', { ...shortDateOpts, timeZone: 'UTC' })
const dayMonthUtc = new Intl.DateTimeFormat('en-US', { ...dayMonthOpts, timeZone: 'UTC' })

function isCalendarDate(date: Date): boolean {
  return (
    date.getUTCHours() === 0 &&
    date.getUTCMinutes() === 0 &&
    date.getUTCSeconds() === 0 &&
    date.getUTCMilliseconds() === 0
  )
}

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
  if (!date) return '—'
  return (isCalendarDate(date) ? longDateUtc : longDate).format(date)
}

export function formatShortDate(value: string | Date | null | undefined): string {
  const date = toDate(value)
  if (!date) return '—'
  return (isCalendarDate(date) ? shortDateUtc : shortDate).format(date)
}

export function formatDayMonth(value: string | Date | null | undefined): string {
  const date = toDate(value)
  if (!date) return ''
  return (isCalendarDate(date) ? dayMonthUtc : dayMonth).format(date)
}

export function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/**
 * Trailing window of exactly `days` calendar days ending today, used by every
 * statistics screen: dateRange(90) covers today plus the 89 days before it.
 * (Subtracting the full `days` here used to make "Last 90 Days" span 91 rows.)
 */
export function dateRange(days: number): { from: Date; to: Date } {
  const to = new Date()
  to.setHours(23, 59, 59, 999)
  const from = new Date(to)
  from.setDate(from.getDate() - Math.max(0, days - 1))
  from.setHours(0, 0, 0, 0)
  return { from, to }
}
