import { useState } from 'react'
import {
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'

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
import { colors, fonts, spacing } from '../theme/native'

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
        // Typed decimal becomes exact integer cents, before it leaves the device.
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

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.parchment }}
      contentContainerStyle={{ padding: spacing.lg }}
    >
      <StatusBar barStyle="auto" />

      <PaperCard
        tilt={editing ? 0.5 : -0.4}
        tape={editing ? 'rust' : 'mustard'}
        tapePosition="top-left"
        tapeLabel={editing ? 'correcting' : 'new entry'}
        style={{ padding: spacing.lg }}
      >
        <Text style={{
          fontFamily: fonts.systemDisplay,
          fontSize: 20,
          fontWeight: 'bold',
          color: colors.ink,
        }}>
          {editing ? 'Correct this entry' : 'Pin a new entry'}
        </Text>

        {/* income / expense toggle */}
        <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
          <Text style={{
            fontFamily: fonts.systemHand,
            fontSize: 16,
            color: colors.dustyText,
          }}>
            What kind of entry?
          </Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {(['expense', 'income'] as const).map((option) => {
              const selected = state.type === option
              return (
                <TouchableOpacity
                  key={option}
                  onPress={() => switchType(option)}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 2,
                    borderStyle: 'dashed',
                    paddingVertical: 10,
                    borderColor: selected
                      ? (option === 'income' ? colors.sage : colors.rust)
                      : `${colors.ink}25`,
                    backgroundColor: selected
                      ? (option === 'income' ? `${colors.sage}1a` : `${colors.rust}1a`)
                      : `${colors.cream}60`,
                    borderRadius: 2,
                  }}
                >
                  <Text style={{
                    fontSize: 13,
                    color: selected
                      ? (option === 'income' ? colors.sageText : colors.rustText)
                      : `${colors.inkSoft}99`,
                    fontFamily: fonts.systemBody,
                    marginRight: 4,
                  }}>
                    {option === 'income' ? '↑' : '↓'}
                  </Text>
                  <Text style={{
                    fontSize: 13,
                    color: selected
                      ? (option === 'income' ? colors.sageText : colors.rustText)
                      : `${colors.inkSoft}99`,
                    fontFamily: fonts.systemBody,
                  }}>
                    {option === 'income' ? 'Money in' : 'Money out'}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>
        </View>

        {/* amount + currency */}
        <View style={{ marginTop: spacing.lg, flexDirection: 'row', gap: spacing.sm }}>
          <View style={{ flex: 1, gap: spacing.sm }}>
            <Text style={{
              fontFamily: fonts.systemHand,
              fontSize: 16,
              color: colors.dustyText,
            }}>
              How much?
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
              <Text style={{
                fontSize: 16,
                color: colors.inkSoft,
                fontFamily: fonts.systemBody,
              }}>
                {options[state.currency].symbol}
              </Text>
              <TextInput
                keyboardType="numeric"
                placeholder="0.00"
                value={state.amount}
                onChangeText={(text) => setState((current) => ({ ...current, amount: text }))}
                style={{
                  borderBottomWidth: 1.5,
                  borderColor: `${colors.ink}75`,
                  paddingVertical: 8,
                  fontSize: 16,
                  color: colors.ink,
                  fontFamily: fonts.systemBody,
                  minHeight: 44,
                  flex: 1,
                }}
                placeholderTextColor={`${colors.inkSoft}88`}
              />
              {amountError && (
                <Text style={{ marginTop: 2, fontFamily: fonts.systemHand, fontSize: 12, color: colors.rustText }}>
                  {amountIsEmpty
                    ? 'Enter an amount'
                    : 'Enter an amount greater than zero'}
                </Text>
              )}
            </View>
          </View>
          <View style={{ gap: spacing.sm }}>
            <Text style={{
              fontFamily: fonts.systemHand,
              fontSize: 16,
              color: colors.dustyText,
            }}>
              In which?
            </Text>
            <TouchableOpacity
              onPress={() => {}}
              style={{
                borderBottomWidth: 1.5,
                borderColor: `${colors.ink}75`,
                paddingVertical: 8,
                minHeight: 44,
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 14, color: colors.ink, fontFamily: fonts.systemBody }}>
                {state.currency}
              </Text>
            </TouchableOpacity>
            {state.currency !== display && (
              <Text style={{ marginTop: 4, fontFamily: fonts.systemHand, fontSize: 12, color: colors.dustyText }}>
                Read as {options[display].symbol} {options[display].label}
              </Text>
            )}
          </View>
        </View>

        {/* category + date */}
        <View style={{ marginTop: spacing.lg, flexDirection: 'row', gap: spacing.sm }}>
          <View style={{ flex: 1, gap: spacing.sm }}>
            <Text style={{
              fontFamily: fonts.systemHand,
              fontSize: 16,
              color: colors.dustyText,
            }}>
              Which category?
            </Text>
            <TouchableOpacity
              onPress={() => {}}
              style={{
                borderBottomWidth: 1.5,
                borderColor: `${colors.ink}75`,
                paddingVertical: 8,
                minHeight: 44,
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 14, color: colors.ink, fontFamily: fonts.systemBody }}>
                {state.type === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]}
              </Text>
            </TouchableOpacity>
            {touched && categoryUnknown && (
              <Text style={{ marginTop: 2, fontFamily: fonts.systemHand, fontSize: 12, color: colors.rustText }}>
                Pick a valid category
              </Text>
            )}
          </View>
          <View style={{ gap: spacing.sm }}>
            <Text style={{
              fontFamily: fonts.systemHand,
              fontSize: 16,
              color: colors.dustyText,
            }}>
              Which day?
            </Text>
            <TouchableOpacity
              onPress={() => {}}
              style={{
                borderBottomWidth: 1.5,
                borderColor: `${colors.ink}75`,
                paddingVertical: 8,
                minHeight: 44,
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 14, color: colors.ink, fontFamily: fonts.systemBody }}>
                {state.date}
              </Text>
            </TouchableOpacity>
            {dateError && (
              <Text style={{ marginTop: 2, fontFamily: fonts.systemHand, fontSize: 12, color: colors.rustText }}>
                Choose a valid date
              </Text>
            )}
          </View>
          <View style={{ gap: spacing.sm }}>
            <Text style={{
              fontFamily: fonts.systemHand,
              fontSize: 16,
              color: colors.dustyText,
            }}>
              What time?
            </Text>
            <TouchableOpacity
              onPress={() => {}}
              style={{
                borderBottomWidth: 1.5,
                borderColor: `${colors.ink}75`,
                paddingVertical: 8,
                minHeight: 44,
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 14, color: colors.ink, fontFamily: fonts.systemBody }}>
                {state.time}
              </Text>
            </TouchableOpacity>
            {touched && !timeIsValid && (
              <Text style={{ marginTop: 2, fontFamily: fonts.systemHand, fontSize: 12, color: colors.rustText }}>
                Choose a valid time
              </Text>
            )}
          </View>
        </View>

        {/* note */}
        <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
          <Text style={{
            fontFamily: fonts.systemHand,
            fontSize: 16,
            color: colors.dustyText,
          }}>
            A note for later? (optional)
          </Text>
          <TextInput
            maxLength={500}
            placeholder="Sunday market"
            value={state.description}
            onChangeText={(text) => setState((current) => ({ ...current, description: text }))}
            style={{
              borderBottomWidth: 1.5,
              borderColor: `${colors.ink}75`,
              paddingVertical: 8,
              fontSize: 16,
              color: colors.ink,
              fontFamily: fonts.systemBody,
              minHeight: 44,
            }}
            placeholderTextColor={`${colors.inkSoft}88`}
          />
        </View>

        {/* actions */}
        <View style={{ marginTop: spacing.lg, flexDirection: 'row', gap: spacing.sm }}>
          <InkButton variant="primary" onPress={submit} disabled={saving}>
            {editing ? 'Save correction' : 'Add to the ledger'}
          </InkButton>
          {submitError && (
            <Text style={{ fontFamily: fonts.systemHand, fontSize: 12, color: colors.rustText }}>
              {submitError}
            </Text>
          )}
          {editing && onCancelEdit && (
            <InkButton onPress={onCancelEdit} disabled={saving}>
              Leave it as it was
            </InkButton>
          )}
        </View>

        {saving && (
          <Text style={{ marginTop: 4, fontFamily: fonts.systemHand, fontSize: 16, color: colors.dustyText }}>
            Pinning…
          </Text>
        )}

        {state.type === 'income' && (
          <View style={{ marginTop: spacing.lg }}>
            <StickyNote label="Good to know" tone="info">
  Income entries join the month&apos;s total straight away, so the balance
  updates as soon as this is pinned.
</StickyNote>
          </View>
        )}

        {editing && (
          <View style={{ marginTop: spacing.lg, borderTopWidth: 1, borderColor: `${colors.ink}25`, borderStyle: 'dashed', paddingTop: spacing.sm }}>
            <Text style={{ marginTop: 4, fontSize: 11, color: `${colors.inkSoft}b3` }}>
              Correcting {formatDateTime(editing.date)}. The owner of this entry stays the same — it is always read from your token, never from the form.
            </Text>
          </View>
        )}
      </PaperCard>
    </ScrollView>
  )
}
