/**
 * Local budget envelopes, shared through TanStack Query so the Today page, the
 * envelope drawer, and the alert watcher all read the same saved list.
 *
 * The list itself lives in AsyncStorage; the query is a cache in front of it.
 */

import { useCallback } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'

import { useAuth } from '@/context/AuthContext'
import {
  getBudgetEnvelopes,
  setBudgetEnvelopes,
  type BudgetEnvelope,
} from '@/utils/budgets'

export function useBudgets() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const userId = user?.id

  const query = useQuery({
    queryKey: ['budgets', userId],
    queryFn: () => (userId ? getBudgetEnvelopes(userId) : Promise.resolve([])),
    enabled: Boolean(userId),
    staleTime: Infinity,
  })

  const saveEnvelopes = useCallback(
    async (envelopes: BudgetEnvelope[]) => {
      if (!userId) return

      await setBudgetEnvelopes(userId, envelopes)
      queryClient.setQueryData(['budgets', userId], envelopes)
    },
    [queryClient, userId],
  )

  return {
    envelopes: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error,
    saveEnvelopes,
  }
}
