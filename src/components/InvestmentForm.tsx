/**
 * InvestmentForm — pressing a new holding into the vault.
 *
 * Shares the journal's labelled-field, chip and paper-card patterns so the vault
 * form feels like another page rather than a separate product.
 */

import { useState } from 'react'
import { DateTimePicker } from '@expo/ui/community/datetime-picker'
import {
  Platform,
  ScrollView,
  StatusBar,
  View,
} from 'react-native'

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
import { AppText } from './AppText'
import { ChoiceModal } from './ChoiceModal'
import { Chip, PickerField, TextField } from './Controls'
import { InkButton } from './InkButton'
import { PaperCard } from './PaperCard'
import { PaperTexture } from './PaperTexture'
import { StickyNote } from './StickyNote'
import { colors, layout, spacing } from '../theme/native'

const KIND_LABEL: Record<InvestmentKind, string> = {
  savings: 'Savings pot',
  fund: 'Fund',
  stock: 'Stock',
  other: 'Other',
}

interface InvestmentFormProps {
  editing?: Investment | null
  saving: boolean
  offline: boolean
  error?: string | null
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
  offline,
  error,
  onSubmit,
  onCancelEdit,
}: InvestmentFormProps) {
  const { options, display } = useCurrency()
  const [state, setState] = useState<FormState>(() =>
    editing ? stateFromHolding(editing) : blankState(display),
  )
  const [touched, setTouched] = useState(false)
  const [currencyPickerOpen, setCurrencyPickerOpen] = useState(false)
  const [openedAtPickerOpen, setOpenedAtPickerOpen] = useState(false)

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

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.parchment }}
      contentContainerStyle={{
        ...layout.contentWidth,
        padding: spacing.lg,
        paddingBottom: spacing.xxxl,
      }}
      showsVerticalScrollIndicator={false}
    >
      <StatusBar barStyle="auto" />
      <PaperTexture opacity={0.8} />

      <PaperCard
        layered
        tape={editing ? 'rust' : 'sage'}
        tapePosition="top-left"
        tapeLabel={editing ? 'correcting' : 'new holding'}
        style={{ padding: spacing.lg, paddingTop: spacing.xxl, gap: spacing.lg }}
      >
        <View style={{ gap: 2 }}>
          <AppText variant="label">{editing ? 'A correction' : 'The vault'}</AppText>
          <AppText variant="title">
            {editing ? 'Correct this holding' : 'Press into the vault'}
          </AppText>
          <AppText variant="handSmall" tone="muted">
            {editing ? 'change what needs changing' : 'keep a little money set aside'}
          </AppText>
        </View>

        {offline ? (
          <StickyNote label="not saved offline" tone="info">
            This form stays on this screen and is not queued. Reconnect before saving.
          </StickyNote>
        ) : null}

        {/* Name */}
        <TextField
          label="What is it called?"
          placeholder="Emergency fund"
          value={state.name}
          onChangeText={text => setState((current) => ({ ...current, name: text }))}
          maxLength={80}
          error={nameError ? 'Give it a name' : undefined}
        />

        {/* Kind */}
        <View style={{ gap: spacing.sm }}>
          <AppText variant="label">What kind?</AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {INVESTMENT_KINDS.map((kind) => (
              <Chip
                key={kind}
                label={KIND_LABEL[kind]}
                tone="sage"
                active={state.kind === kind}
                onPress={() => setState((current) => ({ ...current, kind }))}
              />
            ))}
          </View>
        </View>

        {/* Amount */}
        <TextField
          label="What did you put in?"
          prefix={options[state.currency].symbol}
          emphasis="amount"
          keyboardType="decimal-pad"
          placeholder="0.00"
          value={state.amount}
          onChangeText={text => setState((current) => ({ ...current, amount: text }))}
          error={amountError ? 'Enter an amount greater than zero' : undefined}
          right={
            <AppText variant="label" tone="muted">
              {state.currency}
            </AppText>
          }
        />

        {/* Currency */}
        <PickerField
          label="In"
          value={`${state.currency} · ${options[state.currency].name}`}
          accessibilityLabel={`Currency, ${state.currency}`}
          onPress={() => setCurrencyPickerOpen(true)}
        />

        {/* Current value */}
        <TextField
          label="What is it worth now? (optional)"
          hint="This value is manual; Pennywise does not fetch live market prices."
          keyboardType="decimal-pad"
          placeholder="Same as what you put in"
          value={state.current}
          onChangeText={text => setState((current) => ({ ...current, current: text }))}
          error={currentError ? 'Enter zero or more' : undefined}
        />

        {/* Opened at */}
        <View style={{ gap: spacing.sm }}>
          <PickerField
            label="When did you open it?"
            value={state.openedAt}
            accessibilityLabel={`Opened date, ${state.openedAt}`}
            onPress={() => setOpenedAtPickerOpen(true)}
          />
          {openedAtPickerOpen ? (
            <View style={{ marginTop: spacing.sm }}>
              <DateTimePicker
                value={new Date(`${state.openedAt}T12:00:00`)}
                mode="date"
                presentation={Platform.OS === 'android' ? 'dialog' : 'inline'}
                accentColor={colors.sageInk}
                onValueChange={(_, selectedDate) => {
                  setState((current) => ({
                    ...current,
                    openedAt: toDateInputValue(selectedDate),
                  }))
                  if (Platform.OS === 'android') setOpenedAtPickerOpen(false)
                }}
                onDismiss={() => setOpenedAtPickerOpen(false)}
              />
              {Platform.OS === 'ios' ? (
                <InkButton
                  onPress={() => setOpenedAtPickerOpen(false)}
                  style={{ alignSelf: 'flex-end', marginTop: spacing.sm }}
                >
                  Done
                </InkButton>
              ) : null}
            </View>
          ) : null}
        </View>

        {/* Note */}
        <TextField
          label="A note for later? (optional)"
          placeholder="NSB passbook"
          value={state.note}
          onChangeText={text => setState((current) => ({ ...current, note: text }))}
          maxLength={500}
        />

        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs }}>
          <InkButton
            variant="primary"
            icon={editing ? 'check' : 'vault'}
            onPress={submit}
            disabled={saving || offline}
            style={{ flex: 1 }}
          >
            {editing ? 'Save correction' : 'Add to the vault'}
          </InkButton>
          {editing && onCancelEdit ? (
            <InkButton onPress={onCancelEdit} disabled={saving}>
              Leave it
            </InkButton>
          ) : null}
        </View>

        {error ? (
          <StickyNote label="could not save holding" tone="warn">
            {error}
          </StickyNote>
        ) : null}

        {saving ? (
          <AppText variant="handSmall" tone="muted" align="center">
            Saving…
          </AppText>
        ) : null}
      </PaperCard>

      <ChoiceModal
        visible={currencyPickerOpen}
        title="Choose a currency"
        items={Object.entries(options).map(([code, option]) => ({
          value: code,
          label: `${code} · ${option.name}`,
        }))}
        selectedValue={state.currency}
        onSelect={(value) =>
          setState((current) => ({
            ...current,
            currency: toCurrencyCode(value),
          }))
        }
        onClose={() => setCurrencyPickerOpen(false)}
      />
    </ScrollView>
  )
}
