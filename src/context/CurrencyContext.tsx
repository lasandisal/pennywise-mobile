/**
 * Currency context — controls how amounts are displayed across the app.
 *
 * The user's preferred display currency is persisted so it survives app restarts.
 * All stored amounts are normalised to the base currency (USD) first, then converted
 * to the display currency — rounding happens once, on the way back to minor units.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import { SecureStore } from '../utils/secureStore'
import {
  BASE_CURRENCY,
  CURRENCIES,
  FALLBACK_RATES,
  convertMinor,
  formatMinorAs,
  toCurrencyCode,
  type CurrencyCode,
} from '../utils/money'

interface CurrencyContextValue {
  /** Every figure on screen is shown in this currency. */
  display: CurrencyCode
  setDisplay: (code: CurrencyCode) => Promise<void>
  /** The currency stored figures are written in; conversion starts here. */
  base: CurrencyCode
  rates: Record<CurrencyCode, number>
  options: typeof CURRENCIES
  /** Stored minor units → integer minor units in the display currency. */
  convert: (minor: number, from?: string) => number
  /** Stored minor units → "$1,234.50". */
  money: (minor: number, from?: string) => string
  /** Minor units already in the display currency → display string. */
  format: (minor: number) => string
  /** A major-unit number (from an input field) → display string. */
  formatValue: (major: number) => string
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null)
const DISPLAY_CURRENCY_KEY = 'pennywise.displayCurrency'

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [display, setDisplayState] = useState<CurrencyCode>(BASE_CURRENCY)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function restoreDisplayCurrency() {
      try {
        const saved = await SecureStore.getItem(DISPLAY_CURRENCY_KEY)
        if (
          !cancelled &&
          saved &&
          Object.prototype.hasOwnProperty.call(CURRENCIES, saved.toUpperCase())
        ) {
          setDisplayState(toCurrencyCode(saved))
        }
      } catch (caught) {
        console.error('Could not load the saved display currency.', caught)
      } finally {
        if (!cancelled) setReady(true)
      }
    }

    void restoreDisplayCurrency()
    return () => {
      cancelled = true
    }
  }, [])

  const setDisplay = useCallback(async (code: CurrencyCode) => {
    await SecureStore.setItem(DISPLAY_CURRENCY_KEY, code)
    setDisplayState(code)
  }, [])

  const value = useMemo<CurrencyContextValue>(() => {
    const convert = (minor: number, from?: string) =>
      convertMinor(minor, toCurrencyCode(from), display, FALLBACK_RATES)

    return {
      display,
      setDisplay,
      base: BASE_CURRENCY,
      rates: FALLBACK_RATES,
      options: CURRENCIES,
      convert,
      money: (minor, from) => formatMinorAs(convert(minor, from), display),
      format: (minor) => formatMinorAs(minor, display),
      formatValue: (major: number) =>
        `${CURRENCIES[display].symbol}${major.toFixed(2)}`,
    }
  }, [display, setDisplay])

  return (
    <CurrencyContext.Provider value={value}>
      {ready ? children : null}
    </CurrencyContext.Provider>
  )
}

export function useCurrency(): CurrencyContextValue {
  const context = useContext(CurrencyContext)

  if (!context) {
    throw new Error('useCurrency must be used inside a CurrencyProvider.')
  }

  return context
}
