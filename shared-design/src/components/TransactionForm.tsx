import { useState, type FormEvent } from 'react'

import { useCurrency } from '../context/CurrencyContext'
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type Transaction,
  type TransactionType,
} from '../types'
import {
  formatDateTime,
  toDateInputValue,
  toTimeInputValue,
} from '../utils/formatDate'
import {
  isValidAmount,
  toCurrencyCode,
  toMinor,
  type CurrencyCode,
} from '../utils/money'
import { InkButton, PaperCard, StickyNote } from './ui'

interface TransactionFormProps {
  /** When present the card switches to "correct this entry" mode. */
  editing?: Transaction | null
  /**
   * Values read from a receipt or a dictated note.
   *
   * Applied once, on mount — the parent changes this form's `key` when a new draft
   * arrives, which is what lets a fresh reading replace the last without an effect.
   */
  prefill?: {
    type: TransactionType
    amount: string
    currency: CurrencyCode
    category: string
    description: string
    date: string
    time: string
  } | null
  onSubmit: (input: {
    type: TransactionType
    amountMinor: number
    currency: string
    category: string
    description?: string
    date: string
  }) => Promise<boolean>
  onCancelEdit?: () => void
  saving: boolean
}

interface FormState {
  type: TransactionType
  amount: string
  /**
   * The currency THIS entry is recorded in, which is not always the one the ledger is
   * being read in. A receipt paid in euros must be stored as euros even when the reader
   * has their pages set to dollars.
   */
  currency: CurrencyCode
  category: string
  description: string
  date: string
  time: string
}

function blankState(type: TransactionType, currency: CurrencyCode): FormState {
  return {
    type,
    amount: '',
    currency,
    category: type === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0],
    description: '',
    date: toDateInputValue(new Date()),
    time: toTimeInputValue(new Date()),
  }
}

/** Load an already-pinned entry into the form. */
function stateFromTransaction(entry: Transaction): FormState {
  return {
    type: entry.type,
    // Major units for the input box - the only place a decimal appears.
    amount: (entry.amountMinor / 100).toFixed(2),
    currency: toCurrencyCode(entry.currency),
    category: entry.category,
    description: entry.description ?? '',
    date: toDateInputValue(new Date(entry.date)),
    time: toTimeInputValue(new Date(entry.date)),
  }
}

/**
 * Pin a new entry - or, when `editing` is set, correct one already pinned.
 *
 * The parent gives this component a `key` that changes with the entry under edit and
 * with any freshly read receipt, so switching targets remounts it with fresh state
 * instead of needing an effect to sync props into state after the first paint.
 */
export function TransactionForm({
  editing,
  prefill,
  onSubmit,
  onCancelEdit,
  saving,
}: TransactionFormProps) {
  const { options, display } = useCurrency()

  const [state, setState] = useState<FormState>(() => {
    if (editing) return stateFromTransaction(editing)

    if (prefill) {
      return {
        ...blankState(prefill.type, prefill.currency),
        ...prefill,
      }
    }

    return blankState('expense', display)
  })

  const [touched, setTouched] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const categories: readonly string[] =
    state.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES

  const amountIsEmpty = state.amount.trim() === ''
  const amountError = touched && (amountIsEmpty || !isValidAmount(state.amount))
  const categoryUnknown = !categories.includes(state.category)
  const dateIsValid = !Number.isNaN(
    new Date(`${state.date}T${state.time}`).getTime(),
  )
  const timeIsValid = /^\d{2}:\d{2}$/.test(state.time)
  const dateError = touched && !dateIsValid

  function switchType(next: TransactionType) {
    setState((current) => ({
      ...current,
      type: next,
      // Keep the category valid for the new direction.
      category: next === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0],
    }))
  }

  async function submit() {
    setTouched(true)
    setSubmitError(null)

    if (!isValidAmount(state.amount) || categoryUnknown || !dateIsValid || !timeIsValid) {
      return
    }

    try {
      const ok = await onSubmit({
        type: state.type,
        // Typed decimal becomes exact integer cents, before it leaves the browser.
        amountMinor: toMinor(Number(state.amount)),
        // The currency of the entry itself, which may differ from the display currency.
        currency: state.currency,
        category: state.category,
        description: state.description.trim() || undefined,
        // The API insists on an ISO datetime WITH an offset.
        date: new Date(`${state.date}T${state.time}`).toISOString(),
      })

      if (ok && !editing) {
        // Reset keeps the chosen currency: someone entering a week of euro receipts
        // should not have to re-pick EUR every time.
        setState(blankState(state.type, state.currency))
        setTouched(false)
      }
    } catch {
      setSubmitError('The entry could not be saved. Please try again.')
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    void submit()
  }

  return (
    <PaperCard
      tilt={editing ? 0.5 : -0.4}
      tape={editing ? 'rust' : 'mustard'}
      tapePosition="top-left"
      tapeLabel={editing ? 'correcting' : 'new entry'}
      className="p-5 sm:p-6"
    >
      <h2 className="font-display text-xl font-bold text-ink">
        {editing ? 'Correct this entry' : 'Pin a new entry'}
      </h2>

      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
        {/* income / expense toggle */}
        <fieldset>
          <legend className="mb-1.5 font-hand text-lg text-dusty-text">
            what kind of entry?
          </legend>

          <div className="flex gap-3">
            {(['expense', 'income'] as const).map((option) => {
              const selected = state.type === option

              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => switchType(option)}
                  aria-pressed={selected}
                  className={`flex-1 border-2 border-dashed px-3 py-2 text-sm transition-colors ${
                    selected
                      ? option === 'income'
                        ? 'border-sage bg-sage/15 text-sage-text'
                        : 'border-rust bg-rust/15 text-rust-text'
                      : 'border-ink/25 text-ink-soft hover:border-ink/45'
                  }`}
                >
                  <span aria-hidden="true" className="mr-1">
                    {option === 'income' ? '↑' : '↓'}
                  </span>
                  {option === 'income' ? 'Money in' : 'Money out'}
                </button>
              )
            })}
          </div>
        </fieldset>

        {/* amount + currency */}
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="amount"
              className="mb-1 block font-hand text-lg text-dusty-text"
            >
              how much?
            </label>

            <div className="flex items-baseline gap-2">
              <span className="font-body text-lg text-ink-soft">
                {options[state.currency].symbol}
              </span>

              <input
                id="amount"
                name="amount"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                value={state.amount}
                onChange={(event) =>
                  setState((current) => ({ ...current, amount: event.target.value }))
                }
                aria-invalid={Boolean(amountError)}
                aria-describedby={amountError ? 'amount-error' : undefined}
                className="ink-input tabular"
              />
            </div>

            {amountError ? (
              <p
                id="amount-error"
                role="alert"
                className="mt-1 font-hand text-base text-rust-text"
              >
                {amountIsEmpty
                  ? 'enter an amount'
                  : 'enter an amount greater than zero'}
              </p>
            ) : null}
          </div>

          {/* The currency of THIS entry, not the one the ledger is read in. */}
          <div>
            <label
              htmlFor="entry-currency"
              className="mb-1 block font-hand text-lg text-dusty-text"
            >
              in which?
            </label>

            <select
              id="entry-currency"
              name="currency"
              value={state.currency}
              onChange={(event) =>
                setState((current) => ({
                  ...current,
                  currency: event.target.value as CurrencyCode,
                }))
              }
              className="ink-input ink-select sm:w-32"
            >
              {(Object.keys(options) as CurrencyCode[]).map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>

            {state.currency !== display ? (
              <p className="mt-1 font-hand text-sm text-dusty-text">
                read as {options[display].symbol}
                {options[display].label}
              </p>
            ) : null}
          </div>
        </div>

        {/* category + date */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="category"
              className="mb-1 block font-hand text-lg text-dusty-text"
            >
              which category?
            </label>

            <select
              id="category"
              name="category"
              value={state.category}
              onChange={(event) =>
                setState((current) => ({ ...current, category: event.target.value }))
              }
              className="ink-input ink-select"
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            {touched && categoryUnknown ? (
              <p
                role="alert"
                className="mt-1 font-hand text-base text-rust-text"
              >
                pick a valid category
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="date"
              className="mb-1 block font-hand text-lg text-dusty-text"
            >
              which day?
            </label>

            <input
              id="date"
              name="date"
              type="date"
              value={state.date}
              onChange={(event) =>
                setState((current) => ({ ...current, date: event.target.value }))
              }
              className="ink-input tabular"
            />
            {dateError ? (
              <p role="alert" className="mt-1 font-hand text-base text-rust-text">
                choose a valid date
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="time"
              className="mb-1 block font-hand text-lg text-dusty-text"
            >
              what time?
            </label>

            <input
              id="time"
              name="time"
              type="time"
              value={state.time}
              onChange={(event) =>
                setState((current) => ({ ...current, time: event.target.value }))
              }
              aria-invalid={touched && !timeIsValid}
              className="ink-input tabular"
            />
            {touched && !timeIsValid ? (
              <p role="alert" className="mt-1 font-hand text-base text-rust-text">
                choose a valid time
              </p>
            ) : null}
          </div>
          </div>
        </div>

        {/* note */}
        <div>
          <label
            htmlFor="description"
            className="mb-1 block font-hand text-lg text-dusty-text"
          >
            a note for later? (optional)
          </label>

          <input
            id="description"
            name="description"
            type="text"
            maxLength={500}
            placeholder="Sunday market"
            value={state.description}
            onChange={(event) =>
              setState((current) => ({ ...current, description: event.target.value }))
            }
            className="ink-input"
          />
        </div>

        {/* actions */}
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <InkButton variant="primary" type="submit" disabled={saving}>
            {editing ? 'Save correction' : 'Add to the ledger'}
          </InkButton>

          {submitError ? (
            <p role="alert" className="basis-full font-hand text-base text-rust-text">
              {submitError}
            </p>
          ) : null}

          {editing && onCancelEdit ? (
            <InkButton onClick={onCancelEdit} disabled={saving}>
              Leave it as it was
            </InkButton>
          ) : null}

          {saving ? (
            <span className="font-hand text-lg text-dusty-text">pinning…</span>
          ) : null}
        </div>
      </form>

      {state.type === 'income' ? (
        <div className="mt-5">
          <StickyNote label="good to know" tone="info">
            Income entries join the month&apos;s total straight away, so the balance
            updates as soon as this is pinned.
          </StickyNote>
        </div>
      ) : null}

      {editing ? (
        <p className="mt-4 border-t border-dashed border-ink/20 pt-3 text-xs text-ink-soft/80">
          Correcting {formatDateTime(editing.date)}. The owner of this entry stays the same
          - it is always read from your token, never from the form.
        </p>
      ) : null}
    </PaperCard>
  )
}