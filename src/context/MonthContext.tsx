/**
 * Month context — shares the active month cursor across Today, Ledger, and Charts.
 *
 * Flipping the month on any tab updates the whole pocket ledger, mirroring the
 * web app's MonthStepper + useMonthLedger flow.
 */

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export interface MonthCursor {
  year: number
  /** 1-12, human-indexed month. */
  month: number
}

function getCurrentMonthCursor(): MonthCursor {
  const now = new Date()
  return { year: now.getFullYear(), month: now.getMonth() + 1 }
}

function shiftMonth({ year, month }: MonthCursor, by: number): MonthCursor {
  const date = new Date(year, month - 1 + by, 1)
  return { year: date.getFullYear(), month: date.getMonth() + 1 }
}

interface MonthContextValue {
  cursor: MonthCursor
  isCurrentMonth: boolean
  goToPreviousMonth: () => void
  goToNextMonth: () => void
  goToCurrentMonth: () => void
  setMonthYear: (year: number, month: number) => void
}

const MonthContext = createContext<MonthContextValue | null>(null)

export function MonthProvider({ children }: { children: ReactNode }) {
  const [cursor, setCursor] = useState<MonthCursor>(getCurrentMonthCursor)

  const goToPreviousMonth = useCallback(
    () => setCursor((current) => shiftMonth(current, -1)),
    [],
  )

  const goToNextMonth = useCallback(
    () => setCursor((current) => shiftMonth(current, 1)),
    [],
  )

  const goToCurrentMonth = useCallback(
    () => setCursor(getCurrentMonthCursor()),
    [],
  )

  const setMonthYear = useCallback((year: number, month: number) => {
    if (Number.isInteger(year) && Number.isInteger(month) && month >= 1 && month <= 12) {
      setCursor({ year, month })
    }
  }, [])

  const value = useMemo<MonthContextValue>(() => {
    const today = getCurrentMonthCursor()
    return {
      cursor,
      isCurrentMonth: cursor.year === today.year && cursor.month === today.month,
      goToPreviousMonth,
      goToNextMonth,
      goToCurrentMonth,
      setMonthYear,
    }
  }, [cursor, goToPreviousMonth, goToNextMonth, goToCurrentMonth, setMonthYear])

  return <MonthContext.Provider value={value}>{children}</MonthContext.Provider>
}

export function useMonth(): MonthContextValue {
  const context = useContext(MonthContext)
  if (!context) {
    throw new Error('useMonth must be used inside a MonthProvider.')
  }
  return context
}
