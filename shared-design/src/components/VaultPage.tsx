import { useMemo, useState } from 'react'

import { useCurrency } from '../context/CurrencyContext'
import type { Investment, InvestmentKind } from '../types'
import { formatShortDate } from '../utils/formatDate'
import { toDateInputValue, toTimeInputValue } from '../utils/formatDate'
import { isValidAmount, toMinor } from '../utils/money'
import { EmptyState, InkButton, PaperCard, Stamp } from './ui'

const KIND_TONE: Record<InvestmentKind, 'sage' | 'mustard' | 'dusty' | 'rust'> = {
  savings: 'sage',
  fund: 'mustard',
  stock: 'dusty',
  other: 'rust',
}

const KIND_LABEL: Record<InvestmentKind, string> = {
  savings: 'savings',
  fund: 'fund',
  stock: 'stock',
  other: 'other',
}

interface VaultPageProps {
  holdings: Investment[]
  loading: boolean
  saving: boolean
  editingId: string | null
  onEdit: (holding: Investment) => void
  onCancelEdit: () => void
  onDelete: (holding: Investment) => void
  onWithdraw: (
    holding: Investment,
    input: {
      amountMinor: number
      category: string
      description?: string
      date: string
    },
  ) => Promise<boolean>
}

export function VaultPage({
  holdings,
  loading,
  saving,
  editingId,
  onEdit,
  onCancelEdit,
  onDelete,
  onWithdraw,
}: VaultPageProps) {
  const { convert, money, format } = useCurrency()
  const [withdrawing, setWithdrawing] = useState<Investment | null>(null)
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('Other')
  const [description, setDescription] = useState('')
  const [date, setDate] = useState(toDateInputValue(new Date()))
  const [time, setTime] = useState(toTimeInputValue(new Date()))
  const [pendingDelete, setPendingDelete] = useState<Investment | null>(null)

  const totals = useMemo(() => {
    let cost = 0
    let current = 0

    for (const holding of holdings) {
      cost += convert(holding.amountMinor, holding.currency)
      current += convert(holding.currentMinor, holding.currency)
    }

    return { cost, current, gain: current - cost }
  }, [holdings, convert])

  const gainPositive = totals.gain >= 0

  return (
    <section className="flex flex-col gap-8">
      <PaperCard tilt={-0.5} tape="sage" tapePosition="top-left" tapeLabel="vault" className="p-5 sm:p-7">
        <p className="font-hand text-xl text-dusty-text">Pressed into the vault</p>

        <p className="tabular mt-1 text-4xl font-black text-sage-text sm:text-5xl">
          {format(totals.current)}
        </p>

        <p className="mt-1 text-sm text-ink-soft">
          what it is worth now · {holdings.length}{' '}
          {holdings.length === 1 ? 'holding' : 'holdings'}
        </p>

        <hr className="dotted-rule my-5" />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="font-hand text-lg text-dusty-text">Put in</p>
            <p className="tabular text-2xl font-bold text-ink">{format(totals.cost)}</p>
          </div>
          <div>
            <p className="font-hand text-lg text-dusty-text">
              {gainPositive ? 'Grown by' : 'Shrunken by'}
            </p>
            <p
              className={`tabular text-2xl font-bold ${
                gainPositive ? 'text-sage-text' : 'text-rust-text'
              }`}
            >
              {format(Math.abs(totals.gain))}
            </p>
          </div>
        </div>
      </PaperCard>

      {loading ? (
        <p className="py-6 text-center font-hand text-xl text-ink-soft/70">
          opening the vault…
        </p>
      ) : holdings.length === 0 ? (
        <PaperCard tilt={0.4} className="p-2">
          <EmptyState
            message="The vault is empty."
            caption="Press a savings pot, a fund or a stock into the margin."
          />
        </PaperCard>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {holdings.map((holding) => {
            const editing = editingId === holding._id
            const isWithdrawing = withdrawing?._id === holding._id

            return (
              <li key={holding._id}>
                <PaperCard
                  tilt={(holding._id.charCodeAt(0) % 3) - 1}
                  tape={KIND_TONE[holding.kind]}
                  tapePosition="top-right"
                  tapeLabel={KIND_LABEL[holding.kind]}
                  className="p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Stamp tone={KIND_TONE[holding.kind]}>{holding.kind}</Stamp>
                      <p className="mt-2 truncate font-display text-lg font-bold text-ink">
                        {holding.name}
                      </p>
                      {holding.note ? (
                        <p className="truncate text-sm text-ink-soft">{holding.note}</p>
                      ) : null}
                      <p className="text-xs text-ink-soft/70">
                        opened {formatShortDate(holding.openedAt)}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="tabular text-lg font-bold text-sage-text">
                        {money(holding.currentMinor, holding.currency)}
                      </p>
                      <p className="text-xs text-ink-soft">
                        put in {money(holding.amountMinor, holding.currency)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {editing ? (
                      <InkButton onClick={onCancelEdit} disabled={saving} className="text-xs">
                        Leave it
                      </InkButton>
                    ) : (
                      <InkButton
                        onClick={() => onEdit(holding)}
                        disabled={saving}
                        className="text-xs"
                      >
                        Correct
                      </InkButton>
                    )}
                    <InkButton
                      onClick={() => setPendingDelete(holding)}
                      disabled={saving}
                      className="text-xs"
                    >
                      Tear out
                    </InkButton>
                    <InkButton
                      onClick={() => {
                        setWithdrawing(holding)
                        setAmount('')
                        setDescription('')
                        setDate(toDateInputValue(new Date()))
                        setTime(toTimeInputValue(new Date()))
                      }}
                      disabled={saving}
                      className="text-xs"
                    >
                      Take money out
                    </InkButton>
                  </div>

                  {isWithdrawing ? (
                    <form
                      className="mt-4 border-t border-dashed border-ink/20 pt-4"
                      onSubmit={async (event) => {
                        event.preventDefault()
                        if (!isValidAmount(amount)) return

                        const ok = await onWithdraw(holding, {
                          amountMinor: toMinor(Number(amount)),
                          category,
                          description: description.trim() || undefined,
                          date: new Date(`${date}T${time}`).toISOString(),
                        })

                        if (ok) setWithdrawing(null)
                      }}
                    >
                      <p className="font-hand text-lg text-dusty-text">
                        Take money out for an ordinary expense
                      </p>
                      <p className="mt-1 text-xs text-ink-soft">
                        Available: {money(holding.currentMinor, holding.currency)}.
                        This will reduce the holding and add a Money out entry.
                      </p>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <input
                          className="ink-input tabular"
                          inputMode="decimal"
                          placeholder="Amount"
                          value={amount}
                          onChange={(event) => setAmount(event.target.value)}
                          aria-label="Withdrawal amount"
                        />
                        <select
                          className="ink-input ink-select"
                          value={category}
                          onChange={(event) => setCategory(event.target.value)}
                          aria-label="Expense category"
                        >
                          {['Food', 'Rent', 'Utilities', 'Transport', 'Entertainment', 'Health', 'Shopping', 'Other'].map((item) => (
                            <option key={item}>{item}</option>
                          ))}
                        </select>
                        <input
                          className="ink-input tabular"
                          type="date"
                          value={date}
                          onChange={(event) => setDate(event.target.value)}
                          aria-label="Expense date"
                        />
                        <input
                          className="ink-input tabular"
                          type="time"
                          value={time}
                          onChange={(event) => setTime(event.target.value)}
                          aria-label="Expense time"
                        />
                      </div>
                      <input
                        className="ink-input mt-3"
                        placeholder="What was it for? (optional)"
                        value={description}
                        onChange={(event) => setDescription(event.target.value)}
                        aria-label="Withdrawal note"
                      />
                      <div className="mt-3 flex gap-2">
                        <InkButton variant="primary" type="submit" disabled={saving || !isValidAmount(amount)}>
                          Confirm withdrawal
                        </InkButton>
                        <InkButton type="button" onClick={() => setWithdrawing(null)} disabled={saving}>
                          Cancel
                        </InkButton>
                      </div>
                    </form>
                  ) : null}

                  {pendingDelete?._id === holding._id ? (
                    <div
                      role="alertdialog"
                      aria-label="Confirm holding removal"
                      className="mt-4 border border-dashed border-rust/60 bg-rust/5 p-3"
                    >
                      <p className="font-hand text-xl text-rust-text">
                        Tear this holding out permanently?
                      </p>
                      <p className="mt-1 text-xs text-ink-soft">
                        {holding.name} · {money(holding.currentMinor, holding.currency)}
                        {' '}will be removed from the Vault. This cannot be undone.
                        Any Ledger transactions already created from withdrawals will
                        remain in the Ledger.
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <InkButton
                          variant="primary"
                          disabled={saving}
                          onClick={() => {
                            onDelete(holding)
                            setPendingDelete(null)
                          }}
                          className="px-3 py-1.5 text-xs"
                        >
                          Yes, tear it out
                        </InkButton>
                        <InkButton
                          disabled={saving}
                          onClick={() => setPendingDelete(null)}
                          className="px-3 py-1.5 text-xs"
                        >
                          Keep it
                        </InkButton>
                      </div>
                    </div>
                  ) : null}
                </PaperCard>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
