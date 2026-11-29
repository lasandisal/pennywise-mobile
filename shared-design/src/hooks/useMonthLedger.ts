// This effect is exactly the case the rule describes as legitimate: the API is an
// external system, and the month cursor is the subscription key. Fetching on cursor
// change is what keeps the page in step with the database.
/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { ApiError, api, fetchMonthEntries } from '../api/client'
import type {
  CreateTransactionInput,
  Transaction,
  UpdateTransactionInput,
} from '../types'
import { monthBounds, toIsoDayEnd, toIsoDayStart } from '../utils/formatDate'
import { summarise } from '../utils/stats'

export interface MonthCursor {
  year: number
  /** 1-12, the way a human counts months. */
  month: number
}

function currentMonth(): MonthCursor {
  const now = new Date()

  return { year: now.getFullYear(), month: now.getMonth() + 1 }
}

function shiftMonth({ year, month }: MonthCursor, by: number): MonthCursor {
  const date = new Date(year, month - 1 + by, 1)

  return { year: date.getFullYear(), month: date.getMonth() + 1 }
}

/**
 * Owns the month's entries plus every write against them.
 *
 * A write always refreshes from the server rather than patching local state, so the
 * dashboard, the ledger and the charts can never drift out of step with the database.
 */
export function useMonthLedger() {
  const [cursor, setCursor] = useState<MonthCursor>(currentMonth)
  const [entries, setEntries] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Guards against a slow request for an old month overwriting a newer one.
  const requestId = useRef(0)

  const load = useCallback(async (target: MonthCursor) => {
    const id = ++requestId.current

    setLoading(true)
    setError(null)

    const { from, to } = monthBounds(target.year, target.month)

    try {
      const rows = await fetchMonthEntries({
        from: toIsoDayStart(from),
        to: toIsoDayEnd(to),
      })

      if (id === requestId.current) {
        setEntries(rows)
      }
    } catch (caught) {
      if (id === requestId.current) {
        setError(
          caught instanceof ApiError ? caught.message : 'Could not load this month.',
        )
      }
    } finally {
      if (id === requestId.current) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    void load(cursor)
  }, [cursor, load])

  const refresh = useCallback(() => load(cursor), [cursor, load])

  const goToPreviousMonth = useCallback(
    () => setCursor((c) => shiftMonth(c, -1)),
    [],
  )

  const goToNextMonth = useCallback(
    () => setCursor((c) => shiftMonth(c, 1)),
    [],
  )

  const goToCurrentMonth = useCallback(() => setCursor(currentMonth()), [])

  const goToMonth = useCallback((year: number, month: number) => {
    if (Number.isInteger(year) && Number.isInteger(month) && month >= 1 && month <= 12) {
      setCursor({ year, month })
    }
  }, [])

  /** Writes share one path: do the request, then re-read the month from the server. */
  const runWrite = useCallback(
    async (work: () => Promise<unknown>) => {
      setSaving(true)
      setError(null)

      try {
        await work()
        await load(cursor)
        return true
      } catch (caught) {
        setError(
          caught instanceof ApiError ? caught.message : 'The entry did not save.',
        )
        return false
      } finally {
        setSaving(false)
      }
    },
    [cursor, load],
  )

  const create = useCallback(
    (input: CreateTransactionInput) => runWrite(() => api.createTransaction(input)),
    [runWrite],
  )

  const update = useCallback(
    (id: string, input: UpdateTransactionInput) =>
      runWrite(() => api.updateTransaction(id, input)),
    [runWrite],
  )

  const remove = useCallback(
    (id: string) => runWrite(() => api.deleteTransaction(id)),
    [runWrite],
  )

  const search = useCallback(
    async (
      query: string,
      page: number,
      limit: number,
      filters: { type?: 'income' | 'expense'; category?: string } = {},
    ) =>
      api.listTransactions({ q: query, page, limit, ...filters }),
    [],
  )

  const summary = useMemo(() => summarise(entries), [entries])

  return {
    cursor,
    entries,
    summary,
    loading,
    saving,
    error,
    clearError: () => setError(null),
    goToPreviousMonth,
    goToNextMonth,
    goToCurrentMonth,
    goToMonth,
    refresh,
    create,
    update,
    remove,
    search,
  }
}