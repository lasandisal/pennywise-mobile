import { useState, type FormEvent } from 'react'

import { useCurrency } from '../context/CurrencyContext'
import {
  INVESTMENT_KINDS,
  type CreateInvestmentInput,
  type Investment,
  type InvestmentKind,
} from '../types'
import { toDateInputValue } from '../utils/formatDate'
import {
  isValidAmount,
  toCurrencyCode,
  toMinor,
  type CurrencyCode,
} from '../utils/money'
import { InkButton, PaperCard } from './ui'

const KIND_LABEL: Record<InvestmentKind, string> = {
  savings: 'Savings pot',
  fund: 'Fund',
  stock: 'Stock',
  other: 'Other',
}

interface InvestmentFormProps {
  editing?: Investment | null
  saving: boolean
  onSubmit: (input: CreateInvestmentInput) => Promise<boolean>
  onCancelEdit?: () => void
}

interface FormState {
  name: string
  kind: InvestmentKind
  amount: string
  current: string
  currency: CurrencyCode
  openedAt: string
  note: string
}

function blankState(currency: CurrencyCode): FormState {
  return {
    name: '',
    kind: 'savings',
    amount: '',
    current: '',
    currency,
    openedAt: toDateInputValue(new Date()),
    note: '',
  }
}

function stateFromHolding(holding: Investment): FormState {
  return {
    name: holding.name,
    kind: holding.kind,
    amount: (holding.amountMinor / 100).toFixed(2),
    current: (holding.currentMinor / 100).toFixed(2),
    currency: toCurrencyCode(holding.currency),
    openedAt: toDateInputValue(new Date(holding.openedAt)),
    note: holding.note ?? '',
  }
}

function isValidCurrent(value: string): boolean {
  if (value.trim() === '') return true

  const parsed = Number(value)

  return Number.isFinite(parsed) && parsed >= 0 && Number.isSafeInteger(toMinor(parsed))
}

export function InvestmentForm({
  editing,
  saving,
  onSubmit,
  onCancelEdit,
}: InvestmentFormProps) {
  const { options, display } = useCurrency()
  const [state, setState] = useState<FormState>(() =>
    editing ? stateFromHolding(editing) : blankState(display),
  )
  const [touched, setTouched] = useState(false)

  const amountError = touched && !isValidAmount(state.amount)
  const currentError = touched && !isValidCurrent(state.current)
  const nameError = touched && state.name.trim() === ''

  async function submit() {
    setTouched(true)

    if (!isValidAmount(state.amount) || !isValidCurrent(state.current) || !state.name.trim()) {
      return
    }

    const amountMinor = toMinor(Number(state.amount))
    const currentMinor =
      state.current.trim() === '' ? amountMinor : toMinor(Number(state.current))

    const ok = await onSubmit({
      name: state.name.trim(),
      kind: state.kind,
      amountMinor,
      currentMinor,
      currency: state.currency,
      openedAt: new Date(`${state.openedAt}T12:00:00`).toISOString(),
      note: state.note.trim() || undefined,
    })

    if (ok && !editing) {
      setState(blankState(state.currency))
      setTouched(false)
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    void submit()
  }

  return (
    <PaperCard
      tilt={editing ? 0.4 : -0.3}
      tape={editing ? 'rust' : 'sage'}
      tapePosition="top-left"
      tapeLabel={editing ? 'correcting' : 'new holding'}
      className="p-5 sm:p-6"
    >
      <h2 className="font-display text-xl font-bold text-ink">
        {editing ? 'Correct this holding' : 'Press into the vault'}
      </h2>

      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
        <div>
          <label htmlFor="holding-name" className="mb-1 block font-hand text-lg text-dusty-text">
            what is it called?
          </label>
          <input
            id="holding-name"
            type="text"
            maxLength={80}
            placeholder="Emergency fund"
            value={state.name}
            onChange={(event) =>
              setState((current) => ({ ...current, name: event.target.value }))
            }
            className="ink-input"
          />
          {nameError ? (
            <p role="alert" className="mt-1 font-hand text-base text-rust-text">
              give it a name
            </p>
          ) : null}
        </div>

        <fieldset>
          <legend className="mb-1.5 font-hand text-lg text-dusty-text">what kind?</legend>
          <div className="grid grid-cols-2 gap-2">
            {INVESTMENT_KINDS.map((kind) => {
              const selected = state.kind === kind

              return (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setState((current) => ({ ...current, kind }))}
                  aria-pressed={selected}
                  className={`border-2 border-dashed px-2 py-1.5 text-sm transition-colors ${
                    selected
                      ? 'border-sage bg-sage/15 text-sage-text'
                      : 'border-ink/25 text-ink-soft hover:border-ink/45'
                  }`}
                >
                  {KIND_LABEL[kind]}
                </button>
              )
            })}
          </div>
        </fieldset>

        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <div>
            <label htmlFor="holding-amount" className="mb-1 block font-hand text-lg text-dusty-text">
              what did you put in?
            </label>
            <div className="flex items-baseline gap-2">
              <span className="font-body text-lg text-ink-soft">
                {options[state.currency].symbol}
              </span>
              <input
                id="holding-amount"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                value={state.amount}
                onChange={(event) =>
                  setState((current) => ({ ...current, amount: event.target.value }))
                }
                className="ink-input tabular"
              />
            </div>
            {amountError ? (
              <p role="alert" className="mt-1 font-hand text-base text-rust-text">
                enter an amount greater than zero
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="holding-currency" className="mb-1 block font-hand text-lg text-dusty-text">
              in
            </label>
            <select
              id="holding-currency"
              value={state.currency}
              onChange={(event) =>
                setState((current) => ({
                  ...current,
                  currency: event.target.value as CurrencyCode,
                }))
              }
              className="ink-input"
            >
              {Object.keys(options).map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="holding-current" className="mb-1 block font-hand text-lg text-dusty-text">
            what is it worth now? (optional)
          </label>
          <input
            id="holding-current"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="same as what you put in"
            value={state.current}
            onChange={(event) =>
              setState((current) => ({ ...current, current: event.target.value }))
            }
            className="ink-input tabular"
          />
          {currentError ? (
            <p role="alert" className="mt-1 font-hand text-base text-rust-text">
              enter zero or more
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="holding-opened" className="mb-1 block font-hand text-lg text-dusty-text">
            when did you open it?
          </label>
          <input
            id="holding-opened"
            type="date"
            value={state.openedAt}
            onChange={(event) =>
              setState((current) => ({ ...current, openedAt: event.target.value }))
            }
            className="ink-input"
          />
        </div>

        <div>
          <label htmlFor="holding-note" className="mb-1 block font-hand text-lg text-dusty-text">
            a note for later? (optional)
          </label>
          <input
            id="holding-note"
            type="text"
            maxLength={500}
            placeholder="NSB passbook"
            value={state.note}
            onChange={(event) =>
              setState((current) => ({ ...current, note: event.target.value }))
            }
            className="ink-input"
          />
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-3">
          <InkButton variant="primary" type="submit" disabled={saving}>
            {editing ? 'Save correction' : 'Add to the vault'}
          </InkButton>

          {editing && onCancelEdit ? (
            <InkButton onClick={onCancelEdit} disabled={saving}>
              Leave it as it was
            </InkButton>
          ) : null}

          {saving ? (
            <span className="font-hand text-lg text-dusty-text">saving…</span>
          ) : null}
        </div>
      </form>
    </PaperCard>
  )
}
