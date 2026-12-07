import { useMemo, useState } from 'react'
import { DateTimePicker } from '@expo/ui/community/datetime-picker'
import {
  FlatList,
  Platform,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'

import { useCurrency } from '../context/CurrencyContext'
import { EXPENSE_CATEGORIES, type Investment, type InvestmentKind } from '../types'
import {
  formatShortDate,
  toDateInputValue,
  toTimeInputValue,
} from '../utils/formatDate'
import { isValidAmount, toMinor } from '../utils/money'
import { ChoiceModal } from './ChoiceModal'
import { EmptyState, InkButton, PaperCard, Stamp } from './ui'
import { colors, fonts, spacing } from '../theme/native'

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
  archived: boolean
  loading: boolean
  loadFailed: boolean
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
  saving,
  editingId,
  onEdit,
  onCancelEdit,
  onDelete,
  onRestore,
  onWithdraw,
}: VaultPageProps) {
  const { convert, money, format } = useCurrency()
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
          accentColor={colors.sageText}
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
      <FlatList
      style={{ flex: 1, backgroundColor: colors.parchment }}
      contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}
      data={holdings}
      ListHeaderComponent={
        <PaperCard
          tilt={-0.5}
          tape="sage"
          tapePosition="top-left"
          tapeLabel="vault"
          style={{ padding: spacing.lg }}
        >
          <Text style={{
            fontFamily: fonts.systemHand,
            fontSize: 16,
            color: colors.dustyText,
          }}>
            {archived ? 'Archived holdings' : 'Pressed into the vault'}
          </Text>

          <Text style={{
            marginTop: 4,
            fontSize: 13,
            color: colors.inkSoft,
          }}>
            {archived
              ? 'Archived holdings are excluded from your active Vault totals.'
              : `What it is worth now · ${holdings.length} ${holdings.length === 1 ? 'holding' : 'holdings'}`}
          </Text>

          {!archived ? (
            <>
              <Text style={{
                fontFamily: fonts.systemBody,
                fontSize: 34,
                fontWeight: '900',
                color: colors.sageText,
                marginTop: 4,
              }}>
                {format(totals.current)}
              </Text>

              <View style={{
                marginTop: spacing.lg,
                borderTopWidth: 1,
                borderColor: `${colors.ink}35`,
                borderStyle: 'dashed',
                paddingTop: spacing.lg,
              }} />

              <View style={{ flexDirection: 'row', gap: spacing.md }}>
                <View style={{ flex: 1 }}>
                  <Text style={{
                    fontFamily: fonts.systemHand,
                    fontSize: 16,
                    color: colors.dustyText,
                  }}>
                    Put in
                  </Text>
                  <Text style={{
                    fontFamily: fonts.systemBody,
                    fontSize: 20,
                    fontWeight: 'bold',
                    color: colors.ink,
                    marginTop: 4,
                  }}>
                    {format(totals.cost)}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{
                    fontFamily: fonts.systemHand,
                    fontSize: 16,
                    color: colors.dustyText,
                  }}>
                    {gainPositive ? 'Grown by' : 'Shrunken by'}
                  </Text>
                  <Text style={{
                    fontFamily: fonts.systemBody,
                    fontSize: 20,
                    fontWeight: 'bold',
                    color: gainPositive ? colors.sageText : colors.rustText,
                    marginTop: 4,
                  }}>
                    {format(Math.abs(totals.gain))}
                  </Text>
                </View>
              </View>
            </>
          ) : null}
        </PaperCard>
      }
      ListHeaderComponentStyle={{ marginBottom: spacing.lg }}
      ListEmptyComponent={
        loadFailed ? undefined : (
          <View style={{ marginTop: spacing.lg }}>
            {loading ? (
              <View style={{ padding: spacing.xxl, alignItems: 'center' }}>
                <Text style={{ fontFamily: fonts.systemHand, fontSize: 20, color: `${colors.inkSoft}b3` }}>
                  Opening the vault…
                </Text>
              </View>
            ) : (
              <PaperCard tilt={0.4} style={{ padding: spacing.md }}>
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
              <PaperCard
                tilt={(item._id.charCodeAt(0) % 3) - 1}
                tape={KIND_TONE[item.kind]}
                tapePosition="top-right"
                tapeLabel={KIND_LABEL[item.kind]}
                style={{ padding: spacing.md, marginBottom: spacing.sm }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View>
                    <Stamp tone={KIND_TONE[item.kind]}>{item.kind}</Stamp>
                    <Text style={{ marginTop: 4, fontSize: 16, fontWeight: 'bold', color: colors.ink, fontFamily: fonts.systemDisplay }}>
                      {item.name}
                    </Text>
                    {item.note ? (
                      <Text style={{ marginTop: 2, fontSize: 12, color: colors.inkSoft }}>
                        {item.note}
                      </Text>
                    ) : null}
                    <Text style={{ marginTop: 2, fontSize: 11, color: `${colors.inkSoft}b3` }}>
                      Opened {formatShortDate(item.openedAt)}
                    </Text>
                    {archived && item.archivedAt ? (
                      <Text style={{ marginTop: 2, fontSize: 11, color: colors.rustText }}>
                        Archived {formatShortDate(item.archivedAt)}
                      </Text>
                    ) : null}
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{
                      fontFamily: fonts.systemBody,
                      fontSize: 16,
                      fontWeight: 'bold',
                      color: colors.sageText,
                    }}>
                      {money(item.currentMinor, item.currency)}
                    </Text>
                    <Text style={{ marginTop: 2, fontSize: 11, color: colors.inkSoft }}>
                      Put in {money(item.amountMinor, item.currency)}
                    </Text>
                  </View>
                </View>

                {archived ? (
                  <View style={{ marginTop: 10, gap: spacing.sm, borderTopWidth: 1, borderColor: `${colors.ink}15`, paddingTop: 8 }}>
                    <Text style={{ fontSize: 12, color: colors.inkSoft }}>
                      Restoring returns this holding to your active Vault and totals.
                    </Text>
                    <InkButton
                      variant="primary"
                      onPress={() => onRestore(item)}
                      disabled={saving}
                    >
                      Restore holding
                    </InkButton>
                  </View>
                ) : (
                <View style={{ marginTop: 10, flexDirection: 'row', gap: 6 }}>
                  {editing ? (
                    <InkButton onPress={onCancelEdit} disabled={saving} style={{ flex: 1, paddingHorizontal: 8, paddingVertical: 6 }}>
                      Leave it
                    </InkButton>
                  ) : (
                    <InkButton
                      onPress={() => onEdit(item)}
                      disabled={saving}
                      style={{ flex: 1, paddingHorizontal: 8, paddingVertical: 6 }}
                    >
                      Correct
                    </InkButton>
                  )}
                  <InkButton
                    onPress={() => setPendingDelete(item)}
                    disabled={saving}
                    style={{ flex: 1, paddingHorizontal: 8, paddingVertical: 6 }}
                  >
                    Archive
                  </InkButton>
                  <InkButton
                    onPress={() => {
                      setWithdrawing(item)
                      setAmount('')
                      setCategory('Other')
                      setDescription('')
                      setDate(toDateInputValue(new Date()))
                      setTime(toTimeInputValue(new Date()))
                      setDatePickerMode(null)
                    }}
                    disabled={saving}
                    style={{ flex: 1, paddingHorizontal: 8, paddingVertical: 6 }}
                  >
                    Take money out
                  </InkButton>
                </View>
                )}

                {!archived && isWithdrawing ? (
                  <View style={{ marginTop: 10, paddingTop: spacing.lg, borderTopWidth: 1, borderColor: `${colors.ink}25`, borderStyle: 'dashed' }}>
                    <Text style={{
                      fontFamily: fonts.systemHand,
                      fontSize: 16,
                      color: colors.dustyText,
                      marginBottom: 4,
                    }}>
                      Take money out for an ordinary expense
                    </Text>
                    <Text style={{ fontSize: 11, color: colors.inkSoft, marginBottom: 8 }}>
                      Available: {money(item.currentMinor, item.currency)}. This will reduce the holding and add a Money out entry.
                    </Text>

                    <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontFamily: fonts.systemHand, fontSize: 14, color: colors.dustyText }}>
                          Amount
                        </Text>
                        <TextInput
                          keyboardType="numeric"
                          placeholder="Amount"
                          value={amount}
                          onChangeText={setAmount}
                          style={{
                            borderBottomWidth: 1.5,
                            borderColor: `${colors.ink}75`,
                            paddingVertical: 8,
                            fontSize: 14,
                            color: colors.ink,
                            fontFamily: fonts.systemBody,
                            minHeight: 44,
                          }}
                          placeholderTextColor={`${colors.inkSoft}88`}
                          aria-label="Withdrawal amount"
                        />
                        {withdrawalExceedsAvailable ? (
                          <Text style={{ fontSize: 12, color: colors.rustText, marginTop: 4 }}>
                            That is more than this holding currently has available.
                          </Text>
                        ) : null}
                      </View>
                    </View>

                    <View style={{ marginTop: spacing.sm }}>
                      <Text style={{ fontFamily: fonts.systemHand, fontSize: 14, color: colors.dustyText }}>
                        Category
                      </Text>
                      <TouchableOpacity
                        onPress={() => setCategoryPickerOpen(true)}
                        accessibilityRole="button"
                        accessibilityLabel={`Expense category, ${category}`}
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
                          {category}
                        </Text>
                        <Text style={{ fontSize: 14, color: colors.inkSoft }}>Change</Text>
                      </TouchableOpacity>
                    </View>

                    <View style={{ marginTop: spacing.sm }}>
                      <Text style={{ fontFamily: fonts.systemHand, fontSize: 14, color: colors.dustyText }}>
                        Date
                      </Text>
                      <TouchableOpacity
                        onPress={() => setDatePickerMode('date')}
                        accessibilityRole="button"
                        accessibilityLabel={`Withdrawal date, ${date}`}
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
                          {date}
                        </Text>
                        <Text style={{ fontSize: 14, color: colors.inkSoft }}>Change</Text>
                      </TouchableOpacity>
                      {renderDateTimePicker('date')}
                    </View>

                    <View style={{ marginTop: spacing.sm }}>
                      <Text style={{ fontFamily: fonts.systemHand, fontSize: 14, color: colors.dustyText }}>
                        Time
                      </Text>
                      <TouchableOpacity
                        onPress={() => setDatePickerMode('time')}
                        accessibilityRole="button"
                        accessibilityLabel={`Withdrawal time, ${time}`}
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
                          {time}
                        </Text>
                        <Text style={{ fontSize: 14, color: colors.inkSoft }}>Change</Text>
                      </TouchableOpacity>
                      {renderDateTimePicker('time')}
                    </View>

                    <View style={{ marginTop: spacing.sm }}>
                      <Text style={{ fontFamily: fonts.systemHand, fontSize: 14, color: colors.dustyText }}>
                        What was it for? (optional)
                      </Text>
                      <TextInput
                        placeholder="What was it for? (optional)"
                        value={description}
                        onChangeText={setDescription}
                        style={{
                          borderBottomWidth: 1.5,
                          borderColor: `${colors.ink}75`,
                          paddingVertical: 8,
                          fontSize: 14,
                          color: colors.ink,
                          fontFamily: fonts.systemBody,
                          minHeight: 44,
                        }}
                        placeholderTextColor={`${colors.inkSoft}88`}
                        aria-label="Withdrawal note"
                      />
                    </View>

                    <View style={{ marginTop: spacing.lg, flexDirection: 'row', gap: spacing.sm }}>
                      <InkButton
                        variant="primary"
                        onPress={async () => {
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
                          !isValidAmount(amount) ||
                          withdrawalExceedsAvailable
                        }
                        style={{ flex: 1, paddingHorizontal: 8, paddingVertical: 6 }}
                      >
                        Confirm withdrawal
                      </InkButton>
                      <InkButton
                        onPress={() => setWithdrawing(null)}
                        disabled={saving}
                        style={{ flex: 1, paddingHorizontal: 8, paddingVertical: 6 }}
                      >
                        Cancel
                      </InkButton>
                    </View>
                  </View>
                ) : null}

                {!archived && pendingDelete?._id === item._id ? (
                  <View style={{ marginTop: 8, padding: 8, backgroundColor: `${colors.rust}10`, borderWidth: 1.5, borderColor: colors.rust, borderStyle: 'dashed', borderRadius: 2 }}>
                    <Text style={{ fontFamily: fonts.systemHand, fontSize: 18, color: colors.rustText, marginBottom: 4 }}>
                      Archive this holding?
                    </Text>
                    <Text style={{ fontSize: 11, color: colors.inkSoft, marginBottom: 8 }}>
                      {item.name} · {money(item.currentMinor, item.currency)} will leave the active Vault and totals. You can restore it later from Archived.
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      <InkButton
                        variant="primary"
                        disabled={saving}
                        onPress={() => {
                          onDelete(item)
                          setPendingDelete(null)
                        }}
                        style={{ flex: 1, paddingHorizontal: 8, paddingVertical: 6 }}
                      >
                        Archive holding
                      </InkButton>
                      <InkButton
                        disabled={saving}
                        onPress={() => setPendingDelete(null)}
                        style={{ flex: 1, paddingHorizontal: 8, paddingVertical: 6 }}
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
      showsVerticalScrollIndicator={false}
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
