// `useCurrency` is exported alongside its Provider on purpose: the hook and the context
// it reads belong together, and keeping them in one file is the established convention.
/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import {
  BASE_CURRENCY,
  CURRENCIES,
  FALLBACK_RATES,
  convertMinor,
  formatMinorAs,
  formatMoney,
  toCurrencyCode,
  type CurrencyCode,
} from '../utils/money'

const STORAGE_KEY = 'pennywise.currency'

interface CurrencyContextValue {
  /** Every figure on screen is shown in this currency. */
  display: CurrencyCode
  setDisplay: (code: CurrencyCode) => void
  /** The currency stored figures are written in; conversion starts here. */
  base: CurrencyCode
  rates: Record<CurrencyCode, number>
  options: typeof CURRENCIES
  /** Stored minor units → integer minor units in the display currency. */
  convert: (minor: number, from?: string) => number
  /** Stored minor units → "$1,234.50". */
  money: (minor: number, from?: string) => string
  /**
   * Minor units that are ALREADY in the display currency → display string.
   * Totals built from converted entries must use this, not `money`.
   */
  format: (minor: number) => string
  /** A major-unit number (from an input field) → display string. */
  formatValue: (major: number) => string
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null)

function readStoredCurrency(): CurrencyCode {
  const stored = localStorage.getItem(STORAGE_KEY)

  return stored && stored in CURRENCIES ? (stored as CurrencyCode) : BASE_CURRENCY
}

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [display, setDisplayState] = useState<CurrencyCode>(readStoredCurrency)

  const setDisplay = useCallback((code: CurrencyCode) => {
    localStorage.setItem(STORAGE_KEY, code)
    setDisplayState(code)
  }, [])

  const value = useMemo<CurrencyContextValue>(() => {
    // Everything stored is normalised to the base currency first, then shown in
    // `display`. Rounding happens once, on the way back to integer minor units.
    const toBase = (minor: number, from?: string) =>
      toCurrencyCode(from) === BASE_CURRENCY
        ? minor
        : convertMinor(minor, toCurrencyCode(from), BASE_CURRENCY, FALLBACK_RATES)

    const convert = (minor: number, from?: string) =>
      convertMinor(toBase(minor, from), BASE_CURRENCY, display, FALLBACK_RATES)

    return {
      display,
      setDisplay,
      base: BASE_CURRENCY,
      rates: FALLBACK_RATES,
      options: CURRENCIES,
      convert,
      money: (minor, from) => formatMoney(toBase(minor, from), display, FALLBACK_RATES),
      format: (minor) => formatMinorAs(minor, display),
      formatValue: (major: number) =>
        `${CURRENCIES[display].symbol}${major.toFixed(2)}`,
    }
  }, [display, setDisplay])

  return (
    <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>
  )
}

export function useCurrency(): CurrencyContextValue {
  const context = useContext(CurrencyContext)

  if (!context) {
    throw new Error('useCurrency must be used inside a CurrencyProvider.')
  }

  return context
}