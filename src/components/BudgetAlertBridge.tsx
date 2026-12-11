/**
 * BudgetAlertBridge — a headless watcher mounted at the root of the app.
 *
 * It reads the current calendar month's cached transactions and asks the alert
 * helper whether any envelope has just crossed 80% or 100%. Because the query uses
 * the same key as Today, it shares the persisted cache and works offline.
 */

import { useEffect, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'

import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useCurrency } from '../context/CurrencyContext'
import { useBudgets } from '../hooks/useBudgets'
import { evaluateBudgetAlerts } from '../utils/budgetAlerts'
import { monthBounds, toIsoDayEnd, toIsoDayStart } from '../utils/formatDate'

export function BudgetAlertBridge() {
  const { user } = useAuth()
  const { convert, format } = useCurrency()
  const { envelopes } = useBudgets()

  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  const bounds = useMemo(() => monthBounds(year, month), [year, month])

  const { data } = useQuery({
    queryKey: ['transactions', 'month', year, month],
    queryFn: () =>
      api.transactions({
        from: toIsoDayStart(bounds.from),
        to: toIsoDayEnd(bounds.to),
        limit: 100,
      }),
    enabled: Boolean(user) && envelopes.length > 0,
  })

  useEffect(() => {
    if (!user || envelopes.length === 0 || !data) return

    void evaluateBudgetAlerts({
      userId: user.id,
      year,
      month,
      entries: data.items,
      envelopes,
      convert,
      format,
    }).catch((error: unknown) =>
      console.error('Could not evaluate the budget envelopes.', error),
    )
  }, [user, envelopes, data, convert, format, year, month])

  return null
}
