/**
 * New / Edit entry — "pin a new entry" or "correct an entry".
 *
 * react-hook-form + Zod validation mirrors the backend's Zod rules. Uses
 * Controller for React Native TextInputs and TanStack Query useMutation with
 * the authenticated API client.
 */

import { useEffect, useState } from 'react'
import { DateTimePicker } from '@expo/ui/community/datetime-picker'
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native'
import { Controller, useForm, useWatch, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import * as Crypto from 'expo-crypto'
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router'

import { ApiError } from '@/api/client'
import { useCurrency } from '@/context/CurrencyContext'
import { useMonth } from '@/context/MonthContext'
import { useOnline } from '@/hooks/useOnline'
import type {
  QueuedCreateVariables,
  QueuedUpdateVariables,
} from '@/offline/transactions'
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type ReceiptDraft,
  type Transaction,
  type TransactionType,
} from '@/types'
import { fromMinor, isValidAmount, toCurrencyCode, toMinor, type CurrencyCode } from '@/utils/money'
import {
  formatShortDate,
  toDateInputValue,
  toIsoDayEnd,
  toIsoDayStart,
  toTimeInputValue,
} from '@/utils/formatDate'
import {
  AppText,
  CategoryIcon,
  ChoiceModal,
  NotePopup,
  InkButton,
  PaperCard,
  PaperTabs,
  PaperTexture,
  PickerField,
  ReceiptClip,
  StickyNote,
  TextField,
  VoiceClip,
} from '@/components'
import { Icon, type IconName } from '@/components/Icons'
import { colors, fonts, layout, radius, spacing } from '@/theme/native'

type EntryMode = 'manual' | 'voice' | 'receipt'

const ENTRY_MODES: { key: EntryMode; label: string; icon: IconName; hint: string }[] = [
  { key: 'manual', label: 'Type it', icon: 'pen', hint: 'fill in the details' },
  { key: 'voice', label: 'Say it', icon: 'mic', hint: 'speak naturally' },
  { key: 'receipt', label: 'Scan it', icon: 'receipt', hint: 'read a receipt' },
]

const MODE_TONE: Record<
  EntryMode,
  { ink: string; tint: string; border: string }
> = {
  manual: { ink: colors.burgundyDeep, tint: colors.expenseTint, border: colors.burgundy },
  voice: { ink: colors.sageInk, tint: colors.sageTint, border: colors.sageInk },
  receipt: { ink: colors.goldInk, tint: colors.goldTint, border: colors.goldInk },
}

const schema = z.object({
  type: z.enum(['income', 'expense']),
  amount: z.string().refine(
    (val) => isValidAmount(val),
    'Enter an amount greater than zero.',
  ),
  currency: z.string().min(1, 'Choose a currency.'),
  category: z.string().min(1, 'Pick a valid category.'),
  description: z.string().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format.'),
  time: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM format.'),
})

type FormData = z.infer<typeof schema>

function pickParam(val: string | string[] | undefined): string | undefined {
  return Array.isArray(val) ? val[0] : val
}

export default function NewEntryScreen() {
  const router = useRouter()
  const navigation = useNavigation()
  const queryClient = useQueryClient()
  const { options, display } = useCurrency()
  const { cursor, isCurrentMonth } = useMonth()

  const params = useLocalSearchParams<{
    id?: string | string[]
    clientId?: string | string[]
    type?: string | string[]
    amount?: string | string[]
    currency?: string | string[]
    category?: string | string[]
    description?: string | string[]
    date?: string | string[]
    time?: string | string[]
    mode?: string | string[]
  }>()

  const editId = pickParam(params.id)
  const entryClientId = pickParam(params.clientId)
  const isOnline = useOnline()
  const requestedMode = pickParam(params.mode)
  const startingMode: EntryMode =
    requestedMode === 'voice' || requestedMode === 'receipt'
      ? requestedMode
      : 'manual'
  const initialType: TransactionType =
    pickParam(params.type) === 'income' ? 'income' : 'expense'
  const initialCurrency = toCurrencyCode(pickParam(params.currency) ?? display)
  const initialCategory =
    pickParam(params.category) ??
    (initialType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0])

  const now = new Date()
  const defaultDate =
    pickParam(params.date) ??
    (isCurrentMonth
      ? toDateInputValue(now)
      : `${cursor.year}-${String(cursor.month).padStart(2, '0')}-01`)

  const [mode, setMode] = useState<EntryMode>(startingMode)
  const [draftBanner, setDraftBanner] = useState<ReceiptDraft | null>(null)
  const [type, setType] = useState<TransactionType>(initialType)
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>(initialCurrency)
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory)
  const [currencyModalOpen, setCurrencyModalOpen] = useState(false)
  const [datePickerMode, setDatePickerMode] = useState<'date' | 'time' | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)

  useEffect(() => {
    navigation.setOptions({
      title: editId ? 'Correct entry' : 'Pin a new entry',
    })
  }, [editId, navigation])

  const {
    control,
    handleSubmit,
    formState: { errors },
    setValue,
    getValues,
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: initialType,
      amount: pickParam(params.amount) ?? '',
      currency: initialCurrency,
      category: initialCategory,
      description: pickParam(params.description) ?? '',
      date: defaultDate,
      time: pickParam(params.time) ?? toTimeInputValue(now),
    },
  })

  const createMutation = useMutation<
    { data: Transaction },
    Error,
    QueuedCreateVariables & { queued: boolean }
  >({
    mutationKey: ['transactions', 'create'],
  })
  const updateMutation = useMutation<
    { data: Transaction },
    Error,
    QueuedUpdateVariables
  >({
    mutationKey: ['transactions', 'update'],
  })

  const savePending = createMutation.isPending || updateMutation.isPending
  const activeSaveIsSuccess = editId
    ? updateMutation.isSuccess
    : createMutation.isSuccess
  const activeSaveIsError = editId
    ? updateMutation.isError
    : createMutation.isError
  const activeSaveError = editId ? updateMutation.error : createMutation.error
  const activeSaveVariables = editId
    ? updateMutation.variables
    : createMutation.variables
  const createEntry = createMutation.mutate

  useEffect(() => {
    if (activeSaveIsSuccess) {
      void queryClient.invalidateQueries({ queryKey: ['transactions'] })
      void queryClient.invalidateQueries({ queryKey: ['activity'] })
      router.back()
    }
  }, [activeSaveIsSuccess, queryClient, router])

  useEffect(() => {
    if (!activeSaveIsError || !activeSaveError) return

    const caught = activeSaveError
    console.error('[Pennywise][entry] save request failed', {
      status: caught instanceof ApiError ? caught.status : undefined,
      requestId: caught instanceof ApiError ? caught.requestId : undefined,
      errorName: caught instanceof Error ? caught.name : undefined,
      message: caught instanceof Error ? caught.message : String(caught),
    })

    const variables = activeSaveVariables
    if (
      !editId &&
      variables &&
      'duplicateCheck' in variables &&
      !variables.queued &&
      !variables.duplicateCheck.allowDuplicate &&
      caught instanceof ApiError &&
      caught.status === 409
    ) {
      Alert.alert('Possible duplicate entry', caught.message, [
        { text: 'Keep editing', style: 'cancel' },
        {
          text: 'Add anyway',
          onPress: () =>
            createEntry({
              ...variables,
              duplicateCheck: {
                ...variables.duplicateCheck,
                allowDuplicate: true,
              },
            }),
        },
      ])
      return
    }
  }, [
    activeSaveError,
    activeSaveIsError,
    activeSaveVariables,
    createEntry,
    editId,
  ])
  const displayedSubmitError =
    submitError ??
    (activeSaveError instanceof Error
      ? activeSaveError.message
      : activeSaveIsError
        ? 'The entry could not be saved. Please try again.'
        : null)

  const onSubmit = (data: FormData) => {
    setSubmitError(null)
    const input = {
      type: data.type,
      amountMinor: toMinor(Number(data.amount)),
      currency: data.currency,
      category: data.category,
      description: data.description?.trim() || undefined,
      date: new Date(`${data.date}T${data.time}`).toISOString(),
    }
    console.info('[Pennywise][entry] save request started', {
      operation: editId ? 'update' : 'create',
      type: input.type,
      category: input.category,
      currency: input.currency,
      hasDescription: Boolean(input.description),
    })

    if (editId) {
      updateMutation.mutate({
        id: editId,
        clientId: entryClientId,
        input,
        queued: !isOnline,
      })
      if (!isOnline) router.back()
      return
    }

    const clientId = Crypto.randomUUID()
    createMutation.mutate({
      queued: !isOnline,
      clientId,
      input,
      duplicateCheck: {
        dayStart: toIsoDayStart(new Date(`${data.date}T12:00:00`)),
        dayEnd: toIsoDayEnd(new Date(`${data.date}T12:00:00`)),
        allowDuplicate: false,
      },
    })

    if (!isOnline) router.back()
  }

  const onInvalid = (formErrors: FieldErrors<FormData>) => {
    console.warn('[Pennywise][entry] form validation blocked save', {
      fields: Object.keys(formErrors),
    })
  }

  const switchType = (next: TransactionType) => {
    const defaultCategory = next === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]
    setType(next)
    setSelectedCategory(defaultCategory)
    setValue('type', next)
    setValue('category', defaultCategory)
  }

  const applyDraft = (draft: ReceiptDraft) => {
    const nextType: TransactionType = draft.type === 'income' ? 'income' : 'expense'
    const validCategories: readonly string[] =
      nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
    const matchedCategory =
      validCategories.find(
        (cat) => cat.toLowerCase() === draft.category.trim().toLowerCase(),
      ) ?? 'Other'

    const upperCurrency = draft.currency.toUpperCase()
    const nextCurrency: CurrencyCode =
      upperCurrency in options ? toCurrencyCode(upperCurrency) : display

    const nextAmount =
      draft.amount && draft.amount.trim() !== ''
        ? draft.amount.trim()
        : draft.amountMinor != null && draft.amountMinor > 0
          ? String(fromMinor(draft.amountMinor))
          : ''

    const parsedDate = draft.date ? new Date(draft.date) : null
    const hasValidDate = parsedDate !== null && !Number.isNaN(parsedDate.getTime())

    console.info('[Pennywise][receipt] applying draft to entry form', {
      parsedType: draft.type,
      appliedType: nextType,
      parsedCategory: draft.category,
      appliedCategory: matchedCategory,
      currency: nextCurrency,
      amountPresent: Boolean(nextAmount),
      datePresent: hasValidDate,
    })

    setType(nextType)
    setSelectedCurrency(nextCurrency)
    setSelectedCategory(matchedCategory)
    setSubmitError(null)

    reset({
      ...getValues(),
      type: nextType,
      amount: nextAmount,
      currency: nextCurrency,
      category: matchedCategory,
      description: draft.note ?? draft.merchant ?? '',
      ...(hasValidDate && parsedDate
        ? {
            date: toDateInputValue(parsedDate),
            time: toTimeInputValue(parsedDate),
          }
        : {}),
    })

    setDraftBanner(draft)
    setMode('manual')
  }

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
  const currencyCodes = Object.keys(options) as CurrencyCode[]
  const currencyChoices = currencyCodes.map((code) => ({
    value: code,
    label: `${code} (${options[code].symbol}) · ${options[code].name}`,
  }))
  const watchedDate = useWatch({ control, name: 'date' })
  const watchedTime = useWatch({ control, name: 'time' })
  const pickerDateValue = (() => {
    const candidate = new Date(`${watchedDate}T${watchedTime}:00`)
    return Number.isNaN(candidate.getTime()) ? new Date() : candidate
  })()
  const formattedTimeLabel = pickerDateValue.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
  const isIncome = type === 'income'
  const categoryTone = isIncome
    ? { ink: colors.sageInk, tint: colors.sageTint, border: colors.sageInk }
    : { ink: colors.burgundyDeep, tint: colors.expenseTint, border: colors.burgundy }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1, backgroundColor: colors.parchment }}
    >
      <PaperTexture opacity={0.8} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          ...layout.contentWidth,
          padding: spacing.lg,
          gap: spacing.lg,
          paddingBottom: spacing.huge,
        }}
      >
        {!isOnline ? (
          <NotePopup label="offline entry">
            Entries are saved on this device and sync when you reconnect. Receipt
            scanning and voice parsing need an internet connection.
          </NotePopup>
        ) : null}

        {!editId ? (
          <PaperCard
            layered
            tape="gold"
            tapePosition="top-right"
            tapeLabel="new entry"
            style={{ padding: spacing.lg, paddingTop: spacing.xxl, gap: spacing.md }}
          >
            <View style={{ gap: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                <Icon name="pin" size={16} color={colors.burgundy} strokeWidth={1.7} />
                <AppText variant="subtitle">How shall we pin it?</AppText>
              </View>
              <AppText variant="handSmall" tone="muted">
                choose a way to add it
              </AppText>
            </View>

            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              {ENTRY_MODES.map((item) => {
                const active = mode === item.key
                const disabled = item.key !== 'manual' && !isOnline
                const tone = MODE_TONE[item.key]

                return (
                  <Pressable
                    key={item.key}
                    disabled={disabled}
                    onPress={() => setMode(item.key)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active, disabled }}
                    style={({ pressed }) => ({
                      flex: 1,
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 4,
                      minHeight: 82,
                      paddingVertical: spacing.sm,
                      paddingHorizontal: spacing.xs,
                      borderWidth: 1,
                      borderStyle: active ? 'solid' : 'dashed',
                      borderColor: active ? tone.border : colors.border,
                      borderRadius: radius.sm,
                      backgroundColor: active ? tone.tint : colors.parchment,
                      opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
                    })}
                  >
                    <Icon name={item.icon} size={20} color={active ? tone.ink : colors.inkMuted} />
                    <AppText
                      variant="bodySmall"
                      numberOfLines={1}
                      style={{
                        fontFamily: active ? fonts.bodySemi : fonts.bodyMedium,
                        fontSize: 12,
                        color: active ? tone.ink : colors.inkSoft,
                      }}
                    >
                      {item.label}
                    </AppText>
                    <AppText
                      variant="caption"
                      align="center"
                      numberOfLines={1}
                      style={{ fontSize: 9.5, lineHeight: 12, color: active ? tone.ink : colors.inkFaint }}
                    >
                      {disabled ? 'needs signal' : item.hint}
                    </AppText>
                  </Pressable>
                )
              })}
            </View>
          </PaperCard>
        ) : null}

        {!editId && mode === 'voice' ? <VoiceClip onParsed={applyDraft} /> : null}
        {!editId && mode === 'receipt' ? <ReceiptClip onParsed={applyDraft} /> : null}

        {mode === 'manual' || editId ? (
          <PaperCard
            torn={!editId}
            style={{ padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.lg }}
          >
            {draftBanner ? (
              <StickyNote
                label={draftBanner.mocked ? 'demo draft filled in' : 'draft filled in'}
                tone={draftBanner.confident ? 'info' : 'warn'}
              >
                {draftBanner.confident
                  ? 'Review the details below, then tap "Add to the ledger" to save.'
                  : 'The amount could not be read clearly — enter it below, then tap "Add to the ledger".'}
              </StickyNote>
            ) : null}

            <View style={{ gap: 1 }}>
              <AppText variant="label">{editId ? 'Correction' : 'The details'}</AppText>
              <AppText variant="hand" tone="muted" style={{ fontSize: 16 }}>
                {editId ? 'fix the line, keep the story' : 'a few lines and it is recorded'}
              </AppText>
            </View>

            {/* Type */}
            <PaperTabs
              options={[
                { value: 'expense', label: 'Money out', icon: 'expense' },
                { value: 'income', label: 'Money in', icon: 'income' },
              ]}
              value={type}
              onChange={switchType}
            />

            {/* Amount */}
            <Controller
              control={control}
              name="amount"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextField
                  label="How much?"
                  prefix={options[selectedCurrency].symbol}
                  emphasis="amount"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                  error={errors.amount?.message}
                  right={
                    <AppText variant="label" tone="muted">
                      {selectedCurrency}
                    </AppText>
                  }
                />
              )}
            />

            {/* Currency */}
            <PickerField
              label="In which currency?"
              value={`${selectedCurrency} (${options[selectedCurrency].symbol}) · ${options[selectedCurrency].name}`}
              onPress={() => setCurrencyModalOpen(true)}
              accessibilityLabel={`Choose currency, currently ${selectedCurrency}`}
            />

            {/* Category */}
            <View style={{ gap: spacing.sm }}>
              <AppText variant="label">Which category?</AppText>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                {categories.map((cat) => {
                  const active = selectedCategory === cat
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => {
                        setSelectedCategory(cat)
                        setValue('category', cat)
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={({ pressed }) => ({
                        width: '31.5%',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 4,
                        minHeight: 68,
                        paddingVertical: spacing.sm,
                        paddingHorizontal: 4,
                        borderWidth: 1,
                        borderStyle: active ? 'solid' : 'dashed',
                        borderColor: active ? categoryTone.border : colors.border,
                        borderRadius: radius.sm,
                        backgroundColor: active ? categoryTone.tint : colors.parchment,
                        opacity: pressed ? 0.75 : 1,
                      })}
                    >
                      <CategoryIcon
                        category={cat}
                        size={26}
                        color={active ? categoryTone.ink : colors.coffee}
                        background={active ? colors.cream : colors.creamDeep}
                      />
                      <AppText
                        variant="bodySmall"
                        numberOfLines={1}
                        style={{
                          fontFamily: active ? fonts.bodySemi : fonts.bodyMedium,
                          fontSize: 11,
                          lineHeight: 14,
                          color: active ? categoryTone.ink : colors.inkSoft,
                        }}
                      >
                        {cat}
                      </AppText>
                    </Pressable>
                  )
                })}
              </View>
              {errors.category ? (
                <AppText variant="caption" tone="burgundy">
                  {errors.category.message}
                </AppText>
              ) : null}
            </View>

            {/* Date + time */}
            {Platform.OS === 'web' ? (
              <View style={{ flexDirection: 'row', gap: spacing.md }}>
                <Controller
                  control={control}
                  name="date"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextField
                      label="Which day?"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      placeholder="YYYY-MM-DD"
                      keyboardType="numbers-and-punctuation"
                      containerStyle={{ flex: 1 }}
                      error={errors.date?.message}
                    />
                  )}
                />
                <Controller
                  control={control}
                  name="time"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextField
                      label="What time?"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      placeholder="HH:MM"
                      keyboardType="numbers-and-punctuation"
                      containerStyle={{ width: 118 }}
                      error={errors.time?.message}
                    />
                  )}
                />
              </View>
            ) : (
              <View style={{ gap: spacing.sm }}>
                <View style={{ flexDirection: 'row', gap: spacing.md }}>
                  <View style={{ flex: 1, gap: spacing.xs }}>
                    <PickerField
                      label="Which day?"
                      value={formatShortDate(pickerDateValue)}
                      onPress={() =>
                        setDatePickerMode((current) =>
                          current === 'date' ? null : 'date',
                        )
                      }
                      accessibilityLabel={`Choose day, currently ${formatShortDate(pickerDateValue)}`}
                    />
                    {errors.date ? (
                      <AppText variant="caption" tone="burgundy">
                        {errors.date.message}
                      </AppText>
                    ) : null}
                  </View>
                  <View style={{ width: 132, gap: spacing.xs }}>
                    <PickerField
                      label="What time?"
                      value={formattedTimeLabel}
                      onPress={() =>
                        setDatePickerMode((current) =>
                          current === 'time' ? null : 'time',
                        )
                      }
                      accessibilityLabel={`Choose time, currently ${formattedTimeLabel}`}
                    />
                    {errors.time ? (
                      <AppText variant="caption" tone="burgundy">
                        {errors.time.message}
                      </AppText>
                    ) : null}
                  </View>
                </View>

                {datePickerMode ? (
                  <View style={{ gap: spacing.sm }}>
                    <DateTimePicker
                      value={pickerDateValue}
                      mode={datePickerMode}
                      presentation={Platform.OS === 'android' ? 'dialog' : 'inline'}
                      accentColor={categoryTone.ink}
                      onValueChange={(_, selectedDate) => {
                        if (selectedDate) {
                          if (datePickerMode === 'date') {
                            setValue('date', toDateInputValue(selectedDate), {
                              shouldDirty: true,
                              shouldValidate: true,
                            })
                          } else {
                            setValue('time', toTimeInputValue(selectedDate), {
                              shouldDirty: true,
                              shouldValidate: true,
                            })
                          }
                        }
                        if (Platform.OS === 'android') {
                          setDatePickerMode(null)
                        }
                      }}
                      onDismiss={() => setDatePickerMode(null)}
                    />
                    {Platform.OS === 'ios' ? (
                      <InkButton
                        onPress={() => setDatePickerMode(null)}
                        style={{ alignSelf: 'flex-end' }}
                      >
                        Done
                      </InkButton>
                    ) : null}
                  </View>
                ) : null}
              </View>
            )}

            {/* Note */}
            <Controller
              control={control}
              name="description"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextField
                  label="A note for later? (optional)"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  placeholder="Sunday market"
                  maxLength={200}
                />
              )}
            />

            {displayedSubmitError ? (
              <StickyNote label="it did not work" tone="warn">
                {displayedSubmitError}
              </StickyNote>
            ) : null}

            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs }}>
              <InkButton
                variant="primary"
                icon={editId ? 'check' : 'plus'}
                onPress={() => void handleSubmit(onSubmit, onInvalid)()}
                disabled={savePending}
                style={{ flex: 1 }}
              >
                {savePending
                  ? isOnline ? 'Saving…' : 'Waiting to sync…'
                  : editId
                    ? 'Save correction'
                    : 'Add to the ledger'}
              </InkButton>
              <InkButton
                onPress={() => router.back()}
                disabled={savePending}
              >
                Cancel
              </InkButton>
            </View>

            {isIncome ? (
              <NotePopup label="good to know">
                Income entries join the month&apos;s total straight away, so the balance
                updates as soon as this is pinned.
              </NotePopup>
            ) : null}
          </PaperCard>
        ) : null}
      </ScrollView>

      <ChoiceModal
        visible={currencyModalOpen}
        title="Choose currency"
        items={currencyChoices}
        selectedValue={selectedCurrency}
        onSelect={(code) => {
          const nextCode = toCurrencyCode(code)
          setSelectedCurrency(nextCode)
          setValue('currency', nextCode, { shouldDirty: true })
        }}
        onClose={() => setCurrencyModalOpen(false)}
      />
    </KeyboardAvoidingView>
  )
}
