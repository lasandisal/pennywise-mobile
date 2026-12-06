/**
 * Money is never stored or summed as a floating-point decimal.
 *
 * In JavaScript `0.1 + 0.2` is 0.30000000000000004, because decimals are held in binary
 * floating-point. So every amount crosses the wire and lives in state as an INTEGER number
 * of minor units (cents): $10.50 is 1050. Conversion happens only at the very edge.
 */

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'LKR' | 'INR' | 'AUD' | 'CAD' | 'SGD'

/** Every currency we offer has two decimal places, so minor units are always hundredths. */
export const MINOR_UNIT_SCALE = 100

export const CURRENCIES: Record<
  CurrencyCode,
  { label: string; symbol: string; name: string }
> = {
  USD: { label: 'USD', symbol: '$', name: 'US Dollar' },
  EUR: { label: 'EUR', symbol: '€', name: 'Euro' },
  GBP: { label: 'GBP', symbol: '£', name: 'Pound Sterling' },
  LKR: { label: 'LKR', symbol: 'Rs', name: 'Sri Lankan Rupee' },
  INR: { label: 'INR', symbol: '₹', name: 'Indian Rupee' },
  AUD: { label: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
  CAD: { label: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
  SGD: { label: 'SGD', symbol: 'S$', name: 'Singapore Dollar' },
}

/**
 * Units of USD per 1 unit of currency — a static, offline fallback table.
 *
 * TODO: replace with the backend's `GET /api/rates?base=USD` once the rates endpoint
 * lands (project documentation, "The X-factor feature"). Until then these are fixed
 * reference rates so the switcher works offline; they are marked approximate in the UI.
 */
export const FALLBACK_RATES: Record<CurrencyCode, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  LKR: 300.5,
  INR: 83.2,
  AUD: 1.52,
  CAD: 1.36,
  SGD: 1.34,
}

export const BASE_CURRENCY: CurrencyCode = 'USD'

/** "10.50" (typed by a human) → 1050 (exact integer we can sum forever). */
export function toMinor(major: number): number {
  return Math.round(major * MINOR_UNIT_SCALE)
}

/** 1050 → "10.50". The only place a minor unit becomes a decimal again. */
export function fromMinor(minor: number): number {
  return minor / MINOR_UNIT_SCALE
}

/**
 * Converts minor units between two currencies, rounding exactly once at the end.
 *
 * Intermediate maths stays in floats; the result is snapped back to an integer so the
 * displayed value is itself sum-safe.
 */
export function convertMinor(
  minor: number,
  from: CurrencyCode,
  to: CurrencyCode,
  rates: Record<CurrencyCode, number> = FALLBACK_RATES,
): number {
  if (from === to) {
    return minor
  }

  const major = fromMinor(minor)
  const inBase = major / rates[from]
  return Math.round(inBase * rates[to] * MINOR_UNIT_SCALE)
}

/**
 * Format minor units that are ALREADY expressed in `currency` — no conversion.
 *
 * Use this for totals that were built from converted entries; using `formatMoney` on
 * those would apply the rate a second time.
 */
export function formatMinorAs(minor: number, currency: CurrencyCode): string {
  const symbol = CURRENCIES[currency]?.symbol ?? ''

  return (
    symbol +
    fromMinor(minor).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  )
}

/** Full display string, e.g. `$1,234.50`. Converts from the base currency first. */
export function formatMoney(
  minor: number,
  currency: CurrencyCode = 'USD',
  rates: Record<CurrencyCode, number> = FALLBACK_RATES,
): string {
  return formatMinorAs(
    convertMinor(minor, BASE_CURRENCY, currency, rates),
    currency,
  )
}

/** True when `value` parses to a positive amount that survives the trip to minor units. */
export function isValidAmount(value: string): boolean {
  const parsed = Number(value)

  if (value.trim() === '' || !Number.isFinite(parsed) || parsed <= 0) {
    return false
  }

  const minor = toMinor(parsed)
  return Number.isSafeInteger(minor) && minor > 0
}

/**
 * Narrows an arbitrary string (such as a transaction's stored `currency`) to a code we
 * actually have a symbol and a rate for. Anything unknown falls back to the base
 * currency rather than rendering "undefined" on someone's ledger.
 */
export function toCurrencyCode(code: string | undefined | null): CurrencyCode {
  if (!code) return BASE_CURRENCY

  const upper = code.toUpperCase()

  return upper in CURRENCIES ? (upper as CurrencyCode) : BASE_CURRENCY
}