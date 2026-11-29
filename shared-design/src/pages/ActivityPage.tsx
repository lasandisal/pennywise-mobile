import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { ActivityEvent } from '../types'
import { StickyNote } from '../components/ui'

const LABELS: Record<ActivityEvent['type'], string> = {
  income: 'Income recorded',
  expense: 'Expense recorded',
  vault_deposit: 'Vault deposit',
  vault_withdrawal: 'Vault withdrawal',
  vault_value_update: 'Vault value updated',
  transaction_edited: 'Transaction edited',
  transaction_deleted: 'Transaction archived',
  holding_created: 'Holding created',
  holding_edited: 'Holding edited',
  holding_deleted: 'Holding archived',
}

export function ActivityPage() {
  const [events, setEvents] = useState<ActivityEvent[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    api.listActivity(page, 20)
      .then((result) => {
        if (!active) return
        setEvents(result.items)
        setTotalPages(result.pagination.totalPages || 1)
        setError(null)
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Could not load activity.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page])

  return (
    <section className="flex flex-col gap-5">
      {error ? (
        <StickyNote label="activity could not be read" tone="warn">{error}</StickyNote>
      ) : null}
      {loading ? (
        <p className="text-center font-hand text-xl text-ink-soft">reading the history…</p>
      ) : events.length === 0 ? (
        <p className="text-center font-hand text-xl text-ink-soft">No activity recorded yet.</p>
      ) : (
        <ol className="divide-y divide-dashed divide-ink/15">
          {events.map((event) => (
            <li key={event._id} className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-display text-lg font-bold text-ink">{LABELS[event.type]}</p>
                <p className="text-sm text-ink-soft">
                  {event.description || 'No description'} · {new Date(event.occurredAt).toLocaleString()}
                </p>
              </div>
              {event.amountMinor !== undefined && event.currency ? (
                <p className="font-display text-lg font-bold text-rust-text">
                  {(event.amountMinor / 100).toFixed(2)} {event.currency}
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      )}
      {totalPages > 1 ? (
        <div className="flex items-center justify-center gap-4">
          <button className="ink-btn px-3 py-1" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>← newer</button>
          <span className="text-sm text-ink-soft">{page} / {totalPages}</span>
          <button className="ink-btn px-3 py-1" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>older →</button>
        </div>
      ) : null}
    </section>
  )
}
