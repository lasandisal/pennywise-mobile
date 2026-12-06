/**
 * New / Edit entry — "pin a new entry" or "correct an entry".
 *
 * react-hook-form + Zod validation mirrors the backend's Zod rules. Uses
 * Controller for React Native TextInputs and TanStack Query useMutation with
 * the authenticated API client.
 */

import { useEffect, useState } from 'react'
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  View,
} from 'react-native'
import { Controller, useForm, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router'

import { ApiError, api } from '@/api/client'
import { useCurrency } from '@/context/CurrencyContext'
import { useMonth } from '@/context/MonthContext'
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type ReceiptDraft,
  type TransactionType,
} from '@/types'
import { fromMinor, isValidAmount, toCurrencyCode, toMinor, type CurrencyCode } from '@/utils/money'
import {
  toDateInputValue,
  toIsoDayEnd,
  toIsoDayStart,
  toTimeInputValue,
} from '@/utils/formatDate'
import { InkButton, PaperCard, ReceiptClip, StickyNote, VoiceClip } from '@/components'
import { colors, fonts, spacing } from '@/theme/native'

type EntryMode = 'manual' | 'voice' | 'receipt'

const ENTRY_MODES: { key: EntryMode; label: string; icon: string }[] = [
  { key: 'manual', label: 'Type manually', icon: '✍' },
  { key: 'voice', label: 'Speak', icon: '🎙' },
  { key: 'receipt', label: 'Scan receipt', icon: '📷' },
]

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
type SaveVariables = { data: FormData; allowDuplicate: boolean }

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
    type?: string | string[]
    amount?: string | string[]
    currency?: string | string[]
    category?: string | string[]
    description?: string | string[]
    date?: string | string[]
    time?: string | string[]
  }>()

  const editId = pickParam(params.id)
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

  const [mode, setMode] = useState<EntryMode>('manual')
  const [draftBanner, setDraftBanner] = useState<ReceiptDraft | null>(null)
  const [type, setType] = useState<TransactionType>(initialType)
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>(initialCurrency)
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory)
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

  const saveMutation = useMutation({
    mutationFn: ({ data, allowDuplicate }: SaveVariables) => {
      const payload = {
        type: data.type,
        amountMinor: toMinor(Number(data.amount)),
        currency: data.currency,
        category: data.category,
        description: data.description?.trim() || undefined,
        date: new Date(`${data.date}T${data.time}`).toISOString(),
      }
      console.info('[Pennywise][entry] save request started', {
        operation: editId ? 'update' : 'create',
        type: payload.type,
        category: payload.category,
        currency: payload.currency,
        hasDescription: Boolean(payload.description),
      })
      return editId
        ? api.updateTransaction(editId, payload)
        : api.createTransaction(payload, {
            dayStart: toIsoDayStart(new Date(`${data.date}T12:00:00`)),
            dayEnd: toIsoDayEnd(new Date(`${data.date}T12:00:00`)),
            allowDuplicate,
          })
    },
    onSuccess: (response) => {
      console.info('[Pennywise][entry] save request completed', {
        type: response.data.type,
        category: response.data.category,
        currency: response.data.currency,
      })
      void queryClient.invalidateQueries({ queryKey: ['transactions'] })
      void queryClient.invalidateQueries({ queryKey: ['activity'] })
      router.back()
    },
    onError: (caught, variables) => {
      console.error('[Pennywise][entry] save request failed', {
        status: caught instanceof ApiError ? caught.status : undefined,
        requestId: caught instanceof ApiError ? caught.requestId : undefined,
        errorName: caught instanceof Error ? caught.name : undefined,
        message: caught instanceof Error ? caught.message : String(caught),
      })
      if (
        !editId &&
        !variables.allowDuplicate &&
        caught instanceof ApiError &&
        caught.status === 409
      ) {
        Alert.alert('Possible duplicate entry', caught.message, [
          { text: 'Keep editing', style: 'cancel' },
          {
            text: 'Add anyway',
            onPress: () =>
              saveMutation.mutate({ ...variables, allowDuplicate: true }),
          },
        ])
        return
      }
      setSubmitError(
        caught instanceof Error
          ? caught.message
          : 'The entry could not be saved. Please try again.',
      )
    },
  })

  const onSubmit = (data: FormData) => {
    setSubmitError(null)
    saveMutation.mutate({ data, allowDuplicate: false })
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

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1, backgroundColor: colors.parchment }}
    >
      <StatusBar barStyle="dark-content" />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl }}
      >
        {!editId ? (
          <PaperCard style={{ padding: spacing.md, gap: spacing.sm }}>
            <Text
              style={{
                fontFamily: fonts.systemHand,
                fontSize: 16,
                color: colors.dustyText,
              }}
            >
              Choose how to add it
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {ENTRY_MODES.map((item) => {
                const active = mode === item.key
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setMode(item.key)}
                    style={{
                      flex: 1,
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 4,
                      borderWidth: 2,
                      borderStyle: 'dashed',
                      borderColor: active ? colors.rust : `${colors.ink}25`,
                      backgroundColor: active ? `${colors.rust}1a` : `${colors.cream}60`,
                      paddingVertical: 10,
                      paddingHorizontal: 6,
                      borderRadius: 2,
                    }}
                  >
                    <Text style={{ fontSize: 18 }}>{item.icon}</Text>
                    <Text
                      style={{
                        fontSize: 12,
                        textAlign: 'center',
                        color: active ? colors.rustText : `${colors.inkSoft}b3`,
                        fontFamily: fonts.systemBody,
                      }}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                )
              })}
            </View>
          </PaperCard>
        ) : null}

        {!editId && mode === 'voice' ? <VoiceClip onParsed={applyDraft} /> : null}
        {!editId && mode === 'receipt' ? <ReceiptClip onParsed={applyDraft} /> : null}

        {mode === 'manual' || editId ? (
        <PaperCard style={{ padding: spacing.lg, gap: spacing.md }}>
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
          {/* Type toggle */}
          <View style={{ marginBottom: spacing.xs }}>
            <Text
              style={{
                fontFamily: fonts.systemHand,
                fontSize: 16,
                color: colors.dustyText,
                marginBottom: 6,
              }}
            >
              What kind of entry?
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={() => switchType('expense')}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 2,
                  borderStyle: 'dashed',
                  borderColor: type === 'expense' ? colors.rust : `${colors.ink}25`,
                  backgroundColor: type === 'expense' ? `${colors.rust}1a` : `${colors.cream}60`,
                  paddingVertical: 10,
                  borderRadius: 2,
                }}
              >
                <Text
                  style={{
                    fontSize: 13,
                    color: type === 'expense' ? colors.rustText : `${colors.inkSoft}99`,
                    fontFamily: fonts.systemBody,
                  }}
                >
                  − Money out
                </Text>
              </Pressable>
              <Pressable
                onPress={() => switchType('income')}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 2,
                  borderStyle: 'dashed',
                  borderColor: type === 'income' ? colors.sage : `${colors.ink}25`,
                  backgroundColor: type === 'income' ? `${colors.sage}1a` : `${colors.cream}60`,
                  paddingVertical: 10,
                  borderRadius: 2,
                }}
              >
                <Text
                  style={{
                    fontSize: 13,
                    color: type === 'income' ? colors.sageText : `${colors.inkSoft}99`,
                    fontFamily: fonts.systemBody,
                  }}
                >
                  + Money in
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Amount */}
          <View style={{ gap: spacing.xs }}>
            <Text
              style={{
                fontFamily: fonts.systemHand,
                fontSize: 16,
                color: colors.dustyText,
              }}
            >
              How much?
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text
                style={{
                  fontSize: 18,
                  color: colors.inkSoft,
                  fontFamily: fonts.systemBody,
                }}
              >
                {options[selectedCurrency].symbol}
              </Text>
              <Controller
                control={control}
                name="amount"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    style={{
                      flex: 1,
                      borderBottomWidth: 1.5,
                      borderColor: `${colors.ink}75`,
                      paddingVertical: 8,
                      fontSize: 18,
                      color: colors.ink,
                      fontFamily: fonts.systemBody,
                      minHeight: 44,
                    }}
                    placeholderTextColor={`${colors.inkSoft}88`}
                  />
                )}
              />
            </View>
            {errors.amount ? (
              <Text style={{ fontFamily: fonts.systemHand, fontSize: 13, color: colors.rustText }}>
                {errors.amount.message}
              </Text>
            ) : null}
          </View>

          {/* Currency */}
          <View style={{ gap: spacing.xs }}>
            <Text
              style={{
                fontFamily: fonts.systemHand,
                fontSize: 16,
                color: colors.dustyText,
              }}
            >
              In which currency?
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {currencyCodes.map((code) => {
                const active = selectedCurrency === code
                return (
                  <Pressable
                    key={code}
                    onPress={() => {
                      setSelectedCurrency(code)
                      setValue('currency', code)
                    }}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderWidth: 1.5,
                      borderStyle: 'dashed',
                      borderColor: active ? colors.rust : `${colors.ink}25`,
                      backgroundColor: active ? `${colors.rust}1a` : colors.cream,
                      borderRadius: 2,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontFamily: fonts.systemBody,
                        color: active ? colors.rustText : colors.inkSoft,
                      }}
                    >
                      {code} ({options[code].symbol})
                    </Text>
                  </Pressable>
                )
              })}
            </View>
          </View>

          {/* Category */}
          <View style={{ gap: spacing.xs }}>
            <Text
              style={{
                fontFamily: fonts.systemHand,
                fontSize: 16,
                color: colors.dustyText,
              }}
            >
              Which category?
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {categories.map((cat) => {
                const active = selectedCategory === cat
                return (
                  <Pressable
                    key={cat}
                    onPress={() => {
                      setSelectedCategory(cat)
                      setValue('category', cat)
                    }}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderWidth: 1.5,
                      borderStyle: 'dashed',
                      borderColor: active ? colors.dusty : `${colors.ink}25`,
                      backgroundColor: active ? `${colors.dusty}20` : colors.cream,
                      borderRadius: 2,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontFamily: fonts.systemBody,
                        color: active ? colors.dustyText : colors.inkSoft,
                      }}
                    >
                      {cat}
                    </Text>
                  </Pressable>
                )
              })}
            </View>
            {errors.category ? (
              <Text style={{ fontFamily: fonts.systemHand, fontSize: 13, color: colors.rustText }}>
                {errors.category.message}
              </Text>
            ) : null}
          </View>

          {/* Date + time */}
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <View style={{ flex: 1, gap: spacing.xs }}>
              <Text
                style={{
                  fontFamily: fonts.systemHand,
                  fontSize: 16,
                  color: colors.dustyText,
                }}
              >
                Which day?
              </Text>
              <Controller
                control={control}
                name="date"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    placeholder="YYYY-MM-DD"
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
                  />
                )}
              />
              {errors.date ? (
                <Text style={{ fontFamily: fonts.systemHand, fontSize: 12, color: colors.rustText }}>
                  {errors.date.message}
                </Text>
              ) : null}
            </View>

            <View style={{ width: 110, gap: spacing.xs }}>
              <Text
                style={{
                  fontFamily: fonts.systemHand,
                  fontSize: 16,
                  color: colors.dustyText,
                }}
              >
                What time?
              </Text>
              <Controller
                control={control}
                name="time"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    placeholder="HH:MM"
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
                  />
                )}
              />
              {errors.time ? (
                <Text style={{ fontFamily: fonts.systemHand, fontSize: 12, color: colors.rustText }}>
                  {errors.time.message}
                </Text>
              ) : null}
            </View>
          </View>

          {/* Note */}
          <View style={{ gap: spacing.xs }}>
            <Text
              style={{
                fontFamily: fonts.systemHand,
                fontSize: 16,
                color: colors.dustyText,
              }}
            >
              A note for later? (optional)
            </Text>
            <Controller
              control={control}
              name="description"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  placeholder="Sunday market"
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
              )}
            />
          </View>

          {submitError ? (
            <StickyNote label="it did not work" tone="warn">
              {submitError}
            </StickyNote>
          ) : null}

          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs }}>
            <InkButton
              variant="primary"
              onPress={() => void handleSubmit(onSubmit, onInvalid)()}
              disabled={saveMutation.isPending}
              style={{ flex: 1 }}
            >
              {saveMutation.isPending
                ? 'Saving…'
                : editId
                  ? 'Save correction'
                  : 'Add to the ledger'}
            </InkButton>
            <InkButton
              onPress={() => router.back()}
              disabled={saveMutation.isPending}
            >
              Cancel
            </InkButton>
          </View>

          {type === 'income' ? (
            <View style={{ marginTop: spacing.xs }}>
              <StickyNote label="Good to know" tone="info">
                Income entries join the month&apos;s total straight away, so the balance
                updates as soon as this is pinned.
              </StickyNote>
            </View>
          ) : null}
        </PaperCard>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
