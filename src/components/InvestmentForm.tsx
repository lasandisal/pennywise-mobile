import { useState } from 'react'
import { DateTimePicker } from '@expo/ui/community/datetime-picker'
import {
  Platform,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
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
import { ChoiceModal } from './ChoiceModal'
import { InkButton, PaperCard, StickyNote } from './ui'
import { colors, fonts, spacing } from '../theme/native'

const KIND_LABEL: Record<InvestmentKind, string> = {
  savings: 'Savings pot',
  fund: 'Fund',
  stock: 'Stock',
  other: 'Other',
}

interface InvestmentFormProps {
  editing?: Investment | null
  saving: boolean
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
      contentContainerStyle={{ padding: spacing.lg }}
    >
      <StatusBar barStyle="auto" />

      <PaperCard
        tilt={editing ? 0.4 : -0.3}
        tape={editing ? 'rust' : 'sage'}
        tapePosition="top-left"
        tapeLabel={editing ? 'correcting' : 'new holding'}
        style={{ padding: spacing.lg }}
      >
        <Text style={{
          fontFamily: fonts.systemDisplay,
          fontSize: 20,
          fontWeight: 'bold',
          color: colors.ink,
        }}>
          {editing ? 'Correct this holding' : 'Press into the vault'}
        </Text>

        {/* Name */}
        <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
          <Text style={{
            fontFamily: fonts.systemHand,
            fontSize: 16,
            color: colors.dustyText,
          }}>
            What is it called?
          </Text>
          <TextInput
            id="holding-name"
            placeholder="Emergency fund"
            value={state.name}
            onChangeText={text => setState((current) => ({ ...current, name: text }))}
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
            maxLength={80}
          />
          {nameError ? (
            <Text style={{ marginTop: 2, fontFamily: fonts.systemHand, fontSize: 12, color: colors.rustText }}>
              Give it a name
            </Text>
          ) : null}
        </View>

        {/* Kind */}
        <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
          <Text style={{
            fontFamily: fonts.systemHand,
            fontSize: 16,
            color: colors.dustyText,
          }}>
            What kind?
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {INVESTMENT_KINDS.map((kind) => {
              const selected = state.kind === kind
              return (
                <TouchableOpacity
                  key={kind}
                  onPress={() => setState((current) => ({ ...current, kind }))}
                  style={{
                    borderWidth: 2,
                    borderStyle: 'dashed',
                    paddingHorizontal: 8,
                    paddingVertical: 6,
                    borderColor: selected ? colors.sage : `${colors.ink}25`,
                    backgroundColor: selected ? `${colors.sage}1a` : `${colors.cream}60`,
                    borderRadius: 2,
                  }}
                >
                  <Text style={{
                    fontSize: 13,
                    color: selected ? colors.sageText : `${colors.inkSoft}99`,
                    fontFamily: fonts.systemBody,
                  }}>
                    {KIND_LABEL[kind]}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>
        </View>

        {/* Amount */}
        <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
          <Text style={{
            fontFamily: fonts.systemHand,
            fontSize: 16,
            color: colors.dustyText,
          }}>
            What did you put in?
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
            <Text style={{ fontSize: 16, color: colors.inkSoft, fontFamily: fonts.systemBody }}>
              {options[state.currency].symbol}
            </Text>
            <TextInput
              id="holding-amount"
              keyboardType="numeric"
              placeholder="0.00"
              value={state.amount}
              onChangeText={text => setState((current) => ({ ...current, amount: text }))}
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
            {amountError ? (
              <Text style={{ marginTop: 2, fontFamily: fonts.systemHand, fontSize: 12, color: colors.rustText }}>
                Enter an amount greater than zero
              </Text>
            ) : null}
          </View>
        </View>

        {/* Currency */}
        <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
          <Text style={{
            fontFamily: fonts.systemHand,
            fontSize: 16,
            color: colors.dustyText,
          }}>
            In
          </Text>
          <TouchableOpacity
            onPress={() => setCurrencyPickerOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`Currency, ${state.currency}`}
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
              {state.currency} · {options[state.currency].name}
            </Text>
            <Text style={{ fontSize: 14, color: colors.inkSoft }}>Change</Text>
          </TouchableOpacity>
        </View>

        {/* Current value */}
        <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
          <Text style={{
            fontFamily: fonts.systemHand,
            fontSize: 16,
            color: colors.dustyText,
          }}>
            What is it worth now? (optional)
          </Text>
          <Text style={{ fontSize: 12, lineHeight: 17, color: colors.inkSoft }}>
            This value is manual; Pennywise does not fetch live market prices.
          </Text>
          <TextInput
            id="holding-current"
            keyboardType="numeric"
            placeholder="Same as what you put in"
            value={state.current}
            onChangeText={text => setState((current) => ({ ...current, current: text }))}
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
          {currentError ? (
            <Text style={{ marginTop: 2, fontFamily: fonts.systemHand, fontSize: 12, color: colors.rustText }}>
              Enter zero or more
            </Text>
          ) : null}
        </View>

        {/* Opened at */}
        <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
          <Text style={{
            fontFamily: fonts.systemHand,
            fontSize: 16,
            color: colors.dustyText,
          }}>
            When did you open it?
          </Text>
          <TouchableOpacity
            onPress={() => setOpenedAtPickerOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`Opened date, ${state.openedAt}`}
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
              {state.openedAt}
            </Text>
            <Text style={{ fontSize: 14, color: colors.inkSoft }}>Change</Text>
          </TouchableOpacity>
          {openedAtPickerOpen ? (
            <View style={{ marginTop: spacing.sm }}>
              <DateTimePicker
                value={new Date(`${state.openedAt}T12:00:00`)}
                mode="date"
                presentation={Platform.OS === 'android' ? 'dialog' : 'inline'}
                accentColor={colors.sageText}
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
        <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
          <Text style={{
            fontFamily: fonts.systemHand,
            fontSize: 16,
            color: colors.dustyText,
          }}>
            A note for later? (optional)
          </Text>
          <TextInput
            id="holding-note"
            placeholder="NSB passbook"
            value={state.note}
            onChangeText={text => setState((current) => ({ ...current, note: text }))}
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
            maxLength={500}
          />
        </View>

        <View style={{ marginTop: spacing.lg, flexDirection: 'row', gap: spacing.sm }}>
          <InkButton variant="primary" onPress={submit} disabled={saving}>
            {editing ? 'Save correction' : 'Add to the vault'}
          </InkButton>
          {editing && onCancelEdit ? (
            <InkButton onPress={onCancelEdit} disabled={saving}>
              Leave it as it was
            </InkButton>
          ) : null}
        </View>

        {error ? (
          <StickyNote label="could not save holding" tone="warn">
            {error}
          </StickyNote>
        ) : null}

        {saving ? (
          <Text style={{ marginTop: 4, fontFamily: fonts.systemHand, fontSize: 16, color: colors.dustyText }}>
            Saving…
          </Text>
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
