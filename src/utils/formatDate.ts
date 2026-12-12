/** Ledger figures are shown the way a paper ledger shows them. */

const LONG_DATE = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

const SHORT_DATE = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

const MONTH_TITLE = new Intl.DateTimeFormat('en-GB', {
  month: 'long',
  year: 'numeric',
})

export function formatDate(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value)

  return Number.isNaN(date.getTime()) ? '—' : LONG_DATE.format(date)
}

export function formatShortDate(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value)

  return Number.isNaN(date.getTime()) ? '—' : SHORT_DATE.format(date)
}

export function formatDateTime(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return `${LONG_DATE.format(date)} · ${date.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })}`
}

export function formatShortDateTime(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return `${SHORT_DATE.format(date)} · ${date.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })}`
}

/** The API wants an ISO datetime WITH an offset, so send full-day bounds. */
export function toIsoDayStart(date: Date): string {
  const start = new Date(date)
  start.setHours(0, 0, 0, 0)
  return start.toISOString()
}

export function toIsoDayEnd(date: Date): string {
  const end = new Date(date)
  end.setHours(23, 59, 59, 999)
  return end.toISOString()
}

/**
 * "October 2026" for the month headers.
 *
 * `month` is 1-based (1 = January), matching the cursor in useMonthLedger — but the
 * Date constructor is 0-based, hence the -1.
 */
export function formatMonthTitle(year: number, month: number): string {
  return MONTH_TITLE.format(new Date(year, month - 1, 1))
}

/**
 * The first and last instant of a 1-based month, in local time.
 *
 * Day 0 of the NEXT 0-indexed month is the last day of this one: for October that is
 * new Date(2026, 10, 0) === 31 October.
 */
export function monthBounds(year: number, month: number): { from: Date; to: Date } {
  return {
    from: new Date(year, month - 1, 1),
    to: new Date(year, month, 0),
  }
}

/** The `<input type="date">` value for a given day, in local time (not UTC). */
export function toDateInputValue(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

/** The `<input type="time">` value for a given instant, in local time. */
export function toTimeInputValue(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')

  return `${hours}:${minutes}`
}