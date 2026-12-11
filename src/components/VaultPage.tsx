/**
 * VaultPage — the ledger's savings envelope.
 *
 * Holdings sit on small paper cards: worth-now figures, archive/restore actions
 * and an inline withdrawal form that records an ordinary Money out entry.
 */

import { useMemo, useState } from 'react'
import { DateTimePicker } from '@expo/ui/community/datetime-picker'
import { FlatList, Platform, StatusBar, View } from 'react-native'

import { useCurrency } from '../context/CurrencyContext'
import { EXPENSE_CATEGORIES, type Investment, type InvestmentKind } from '../types'
import {
  formatShortDate,
  toDateInputValue,
  toTimeInputValue,
} from '../utils/formatDate'
import { isValidAmount, toCurrencyCode, toMinor } from '../utils/money'
import { AppText } from './AppText'
import { ChoiceModal } from './ChoiceModal'
import { PickerField, TextField } from './Controls'
import { EmptyState } from './EmptyState'
import { Icon } from './Icons'
import { InkButton } from './InkButton'
import { PaperCard } from './PaperCard'
import { PaperTexture } from './PaperTexture'
import { DashedRule } from './SectionHeader'
import { Stamp } from './Stamp'
import { colors, layout, radius, spacing } from '../theme/native'

const KIND_TONE: Record<InvestmentKind, 'sage' | 'mustard' | 'dusty' | 'rust'> = {
  savings: 'sage',
  fund: 'mustard',
  stock: 'dusty',
  other: 'rust',
}

const COMPACT_BUTTON = { fontSize: 11.5, letterSpacing: 0.2 }

interface VaultPageProps {
  holdings: Investment[]
  archived: boolean
  loading: boolean
  loadFailed: boolean
  offline: boolean
  hasCachedData: boolean
  saving: boolean
  editingId: string | null
  onEdit: (holding: Investment) => void
  onCancelEdit: () => void
  onDelete: (holding: Investment) => void
  onRestore: (holding: Investment) => void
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
  archived,
  loading,
  loadFailed,
  offline,
  hasCachedData,
  saving,
  editingId,
  onEdit,
  onCancelEdit,
  onDelete,
  onRestore,
  onWithdraw,
}: VaultPageProps) {
  const { convert, money, format, options } = useCurrency()
  const [withdrawing, setWithdrawing] = useState<Investment | null>(null)
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('Other')
  const [description, setDescription] = useState('')
  const [date, setDate] = useState(toDateInputValue(new Date()))
  const [time, setTime] = useState(toTimeInputValue(new Date()))
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false)
  const [datePickerMode, setDatePickerMode] = useState<'date' | 'time' | null>(null)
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

  function renderDateTimePicker(mode: 'date' | 'time') {
    if (datePickerMode !== mode) return null

    return (
      <View style={{ marginTop: spacing.sm }}>
        <DateTimePicker
          value={new Date(`${date}T${time}:00`)}
          mode={mode}
          presentation={Platform.OS === 'android' ? 'dialog' : 'inline'}
          accentColor={colors.sageInk}
          onValueChange={(_, selectedDate) => {
            if (mode === 'date') {
              setDate(toDateInputValue(selectedDate))
            } else {
              setTime(toTimeInputValue(selectedDate))
            }
            if (Platform.OS === 'android') setDatePickerMode(null)
          }}
          onDismiss={() => setDatePickerMode(null)}
        />
        {Platform.OS === 'ios' ? (
          <InkButton
            onPress={() => setDatePickerMode(null)}
            style={{ alignSelf: 'flex-end', marginTop: spacing.sm }}
          >
            Done
          </InkButton>
        ) : null}
      </View>
    )
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.parchment }}>
      <StatusBar barStyle="auto" />
      <PaperTexture opacity={0.7} />
      <FlatList
        style={{ flex: 1 }}
        contentContainerStyle={{
          ...layout.contentWidth,
          padding: spacing.lg,
          paddingBottom: spacing.xxxl,
        }}
        data={holdings}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <PaperCard
            layered
            tape="sage"
            tapePosition="top-left"
            tapeLabel={archived ? 'archive' : 'vault'}
            style={{ padding: spacing.lg, paddingTop: spacing.xxl, gap: spacing.xs }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm }}>
              <View style={{ flex: 1 }}>
                <AppText variant="label" tone="sage">
                  {archived ? 'Set aside' : 'The vault'}
                </AppText>
                <AppText variant="title">
                  {archived ? 'Archived holdings' : 'Pressed into the vault'}
                </AppText>
                <AppText variant="handSmall" tone="muted">
                  {archived
                    ? 'out of the totals, but never forgotten'
                    : 'savings, funds and little stocks'}
                </AppText>
              </View>
              <Stamp tone={archived ? 'dusty' : 'sage'}>
                {archived ? 'set aside' : 'kept safe'}
              </Stamp>
            </View>

            {archived ? (
              <AppText variant="bodySmall" style={{ marginTop: spacing.xs }}>
                Archived holdings are excluded from your active Vault totals. Restore one
                whenever it belongs in the active vault again.
              </AppText>
            ) : (
              <>
                <AppText variant="caption" style={{ marginTop: spacing.sm }}>
                  What it is worth now · {holdings.length}{' '}
                  {holdings.length === 1 ? 'holding' : 'holdings'}
                </AppText>
                <AppText variant="amount" tone="sage">
                  {format(totals.current)}
                </AppText>

                <DashedRule style={{ marginVertical: spacing.md }} />

                <View style={{ flexDirection: 'row', gap: spacing.md }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText variant="label">Put in</AppText>
                    <AppText variant="amountMedium">{format(totals.cost)}</AppText>
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText variant="label" tone={gainPositive ? 'sage' : 'burgundy'}>
                      {gainPositive ? 'Grown by' : 'Shrunken by'}
                    </AppText>
                    <AppText
                      variant="amountMedium"
                      tone={gainPositive ? 'sage' : 'burgundy'}
                    >
                      {format(Math.abs(totals.gain))}
                    </AppText>
                  </View>
                </View>
              </>
            )}
          </PaperCard>
        }
        ListHeaderComponentStyle={{ marginBottom: spacing.lg }}
        ListEmptyComponent={
          loadFailed ? undefined : (
            <View style={{ marginTop: spacing.lg }}>
              {offline && !hasCachedData ? (
                <PaperCard style={{ padding: spacing.xxl }}>
                  <EmptyState
                    message="The Vault is not available offline."
                    caption="Connect to the internet to load your holdings."
                  />
                </PaperCard>
              ) : loading ? (
                <PaperCard style={{ padding: spacing.xxl }}>
                  <AppText variant="hand" tone="muted" align="center">
                    Opening the vault…
                  </AppText>
                </PaperCard>
              ) : (
                <PaperCard tilt={0.4} style={{ padding: spacing.sm }}>
                  <EmptyState
                    message={archived ? 'No archived holdings.' : 'The vault is empty.'}
                    caption={
                      archived
                        ? 'Holdings you archive will appear here, ready to restore.'
                        : 'Press a savings pot, a fund or a stock into the margin.'
                    }
                  />
                </PaperCard>
              )}
            </View>
          )
        }
        renderItem={({ item }) => {
          const editing = editingId === item._id
          const isWithdrawing = withdrawing?._id === item._id
          const withdrawalAmountMinor = isValidAmount(amount)
            ? toMinor(Number(amount))
            : 0
          const withdrawalExceedsAvailable =
            isWithdrawing && withdrawalAmountMinor > item.currentMinor

          return (
            <PaperCard style={{ padding: spacing.md, marginBottom: spacing.md }}>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: spacing.sm,
                }}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Stamp tone={KIND_TONE[item.kind]}>{item.kind}</Stamp>
                  <AppText
                    variant="subtitle"
                    numberOfLines={1}
                    style={{ marginTop: 3 }}
                  >
                    {item.name}
                  </AppText>
                  {item.note ? (
                    <AppText variant="bodySmall" numberOfLines={2}>
                      {item.note}
                    </AppText>
                  ) : null}
                  <AppText variant="caption">
                    Opened {formatShortDate(item.openedAt)}
                  </AppText>
                  {archived && item.archivedAt ? (
                    <AppText variant="caption" tone="burgundy">
                      Archived {formatShortDate(item.archivedAt)}
                    </AppText>
                  ) : null}
                </View>
                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                  <AppText variant="amountSmall" tone="sage">
                    {money(item.currentMinor, item.currency)}
                  </AppText>
                  <AppText variant="caption" numberOfLines={1}>
                    Put in {money(item.amountMinor, item.currency)}
                  </AppText>
                </View>
              </View>

              {archived ? (
                <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
                  <DashedRule />
                  <AppText variant="bodySmall">
                    Restoring returns this holding to your active Vault and totals.
                  </AppText>
                  <InkButton
                    variant="primary"
                    icon="restore"
                    onPress={() => onRestore(item)}
                    disabled={saving || offline}
                  >
                    Restore holding
                  </InkButton>
                </View>
              ) : (
                <View
                  style={{
                    marginTop: spacing.md,
                    flexDirection: 'row',
                    gap: spacing.xs,
                  }}
                >
                  {editing ? (
                    <InkButton
                      variant="quiet"
                      onPress={onCancelEdit}
                      disabled={saving}
                      textStyle={COMPACT_BUTTON}
                      style={{ flex: 1, paddingHorizontal: 6 }}
                    >
                      Leave it
                    </InkButton>
                  ) : (
                    <InkButton
                      variant="quiet"
                      icon="pen"
                      onPress={() => onEdit(item)}
                      disabled={saving || offline}
                      textStyle={COMPACT_BUTTON}
                      style={{ flex: 1, paddingHorizontal: 6 }}
                    >
                      Correct
                    </InkButton>
                  )}
                  <InkButton
                    variant="quiet"
                    icon="archive"
                    onPress={() => setPendingDelete(item)}
                    disabled={saving || offline}
                    textStyle={COMPACT_BUTTON}
                    style={{ flex: 1, paddingHorizontal: 6 }}
                  >
                    Archive
                  </InkButton>
                  <InkButton
                    variant="quiet"
                    icon="coin"
                    onPress={() => {
                      setWithdrawing(item)
                      setAmount('')
                      setCategory('Other')
                      setDescription('')
                      setDate(toDateInputValue(new Date()))
                      setTime(toTimeInputValue(new Date()))
                      setDatePickerMode(null)
                    }}
                    disabled={saving || offline}
                    textStyle={COMPACT_BUTTON}
                    style={{ flex: 1, paddingHorizontal: 6 }}
                  >
                    Take out
                  </InkButton>
                </View>
              )}

              {!archived && isWithdrawing ? (
                <View style={{ marginTop: spacing.md, gap: spacing.md }}>
                  <DashedRule />
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                    <Icon name="coin" size={16} color={colors.sageInk} />
                    <AppText variant="heading" style={{ flex: 1 }}>
                      Take money out
                    </AppText>
                  </View>
                  <AppText variant="bodySmall">
                    Available: {money(item.currentMinor, item.currency)}. This reduces the
                    holding and adds a Money out entry to the ledger.
                  </AppText>

                  <TextField
                    label="Amount"
                    prefix={options[toCurrencyCode(item.currency)].symbol}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    value={amount}
                    onChangeText={setAmount}
                    error={
                      withdrawalExceedsAvailable
                        ? 'That is more than this holding currently has available.'
                        : undefined
                    }
                  />

                  <PickerField
                    label="Category"
                    value={category}
                    accessibilityLabel={`Expense category, ${category}`}
                    onPress={() => setCategoryPickerOpen(true)}
                  />

                  <View style={{ flexDirection: 'row', gap: spacing.md }}>
                    <View style={{ flex: 1 }}>
                      <PickerField
                        label="Date"
                        value={date}
                        accessibilityLabel={`Withdrawal date, ${date}`}
                        onPress={() => setDatePickerMode('date')}
                      />
                    </View>
                    <View style={{ width: 118 }}>
                      <PickerField
                        label="Time"
                        value={time}
                        accessibilityLabel={`Withdrawal time, ${time}`}
                        onPress={() => setDatePickerMode('time')}
                      />
                    </View>
                  </View>
                  {renderDateTimePicker('date')}
                  {renderDateTimePicker('time')}

                  <TextField
                    label="What was it for? (optional)"
                    placeholder="What was it for?"
                    value={description}
                    onChangeText={setDescription}
                    maxLength={200}
                  />

                  <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                    <InkButton
                      variant="primary"
                      onPress={async () => {
                        if (offline) return
                        if (!isValidAmount(amount) || withdrawalExceedsAvailable) return
                        const ok = await onWithdraw(item, {
                          amountMinor: withdrawalAmountMinor,
                          category,
                          description: description.trim() || undefined,
                          date: new Date(`${date}T${time}`).toISOString(),
                        })
                        if (ok) setWithdrawing(null)
                      }}
                      disabled={
                        saving ||
                        offline ||
                        !isValidAmount(amount) ||
                        withdrawalExceedsAvailable
                      }
                      style={{ flex: 1 }}
                    >
                      Confirm withdrawal
                    </InkButton>
                    <InkButton
                      onPress={() => setWithdrawing(null)}
                      disabled={saving}
                    >
                      Cancel
                    </InkButton>
                  </View>
                </View>
              ) : null}

              {!archived && pendingDelete?._id === item._id ? (
                <View
                  style={{
                    marginTop: spacing.md,
                    padding: spacing.md,
                    backgroundColor: colors.expenseTint,
                    borderWidth: 1,
                    borderColor: colors.rose,
                    borderRadius: radius.sm,
                    gap: spacing.sm,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                    <Icon name="archive" size={16} color={colors.burgundy} />
                    <AppText variant="heading" tone="burgundy" style={{ flex: 1 }}>
                      Archive this holding?
                    </AppText>
                  </View>
                  <AppText variant="bodySmall">
                    {item.name} · {money(item.currentMinor, item.currency)} will leave the
                    active Vault and totals. You can restore it later from Archived.
                  </AppText>
                  <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                    <InkButton
                      variant="primary"
                      disabled={saving || offline}
                      onPress={() => {
                        onDelete(item)
                        setPendingDelete(null)
                      }}
                      style={{ flex: 1 }}
                    >
                      Archive it
                    </InkButton>
                    <InkButton
                      disabled={saving}
                      onPress={() => setPendingDelete(null)}
                    >
                      Keep it
                    </InkButton>
                  </View>
                </View>
              ) : null}
            </PaperCard>
          )
        }}
        keyExtractor={item => item._id}
      />
      <ChoiceModal
        visible={categoryPickerOpen}
        title="Choose an expense category"
        items={EXPENSE_CATEGORIES.map((value) => ({ value, label: value }))}
        selectedValue={category}
        onSelect={setCategory}
        onClose={() => setCategoryPickerOpen(false)}
      />
    </View>
  )
}
