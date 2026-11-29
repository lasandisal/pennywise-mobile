/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useState } from 'react'

import { ApiError, api } from '../api/client'
import type {
  CreateInvestmentInput,
  Investment,
  UpdateInvestmentInput,
} from '../types'

/**
 * Owns the vault holdings plus every write against them.
 *
 * A write always re-reads from the server, so Today's Page and The Vault cannot drift.
 */
export function useVault() {
  const [holdings, setHoldings] = useState<Investment[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const envelope = await api.listInvestments()
      setHoldings(envelope.items)
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : 'Could not open the vault.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const runWrite = useCallback(
    async (work: () => Promise<unknown>) => {
      setSaving(true)
      setError(null)

      try {
        await work()
        await load()
        return true
      } catch (caught) {
        setError(
          caught instanceof ApiError ? caught.message : 'The holding did not save.',
        )
        return false
      } finally {
        setSaving(false)
      }
    },
    [load],
  )

  const create = useCallback(
    (input: CreateInvestmentInput) => runWrite(() => api.createInvestment(input)),
    [runWrite],
  )

  const update = useCallback(
    (id: string, input: UpdateInvestmentInput) =>
      runWrite(() => api.updateInvestment(id, input)),
    [runWrite],
  )

  const remove = useCallback(
    (id: string) => runWrite(() => api.deleteInvestment(id)),
    [runWrite],
  )

  const withdraw = useCallback(
    (
      id: string,
      input: {
        amountMinor: number
        category: string
        description?: string
        date: string
      },
    ) => runWrite(() => api.withdrawInvestment(id, input)),
    [runWrite],
  )

  const clearError = useCallback(() => setError(null), [])

  return {
    holdings,
    loading,
    saving,
    error,
    clearError,
    refresh: load,
    create,
    update,
    remove,
    withdraw,
  }
}
