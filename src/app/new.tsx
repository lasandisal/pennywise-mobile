/**
 * New entry — "pin a new entry".
 *
 * react-hook-form + Zod validation mirrors the backend's Zod rules. Amounts are
 * typed as major units (decimals) and converted to integer minor units before
 * they leave the screen — matching the web app's TransactionForm.
 */

import { useState, Fragment } from 'react'
import {
  ScrollView,
  View,
  Text,
  StatusBar,
  TextInput,
  Pressable,
} from 'react-native'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useRouter } from 'expo-router'

import { useCurrency } from '@/context/CurrencyContext'
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type TransactionType,
} from '@/types'
import { isValidAmount, toMinor, type CurrencyCode } from '@/utils/money'
import { PaperCard, InkButton, StickyNote } from '@/components'
import { colors, fonts, spacing } from '@/theme/native'

const schema = z.object({
  type: z.enum(['income', 'expense']),
  amount: z.string().refine(
    (val) => isValidAmount(val),
    'Enter an amount greater than zero.',
  ),
  currency: z.string().min(1, 'Choose a currency.'),
  category: z.string().min(1, 'Pick a valid category.'),
  description: z.string().optional(),
  date: z.string().min(1, 'Choose a valid date.'),
  time: z.string().regex(/^\d{2}:\d{2}$/, 'Choose a valid time.'),
})

type FormData = z.infer<typeof schema>

type NewEntryProps = {
  saving?: boolean
  onCancelEdit?: () => void
}

export default function NewEntryScreen({ saving, onCancelEdit }: NewEntryProps = {}) {
  const router = useRouter()
  const { options, display } = useCurrency()

  const [type, setType] = useState<TransactionType>('expense')
  const [submitError, setSubmitError] = useState<string | null>(null)

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: 'expense',
      amount: '',
      currency: display,
      category: EXPENSE_CATEGORIES[0],
      description: '',
      date: new Date().toISOString().slice(0, 10),
      time: new Date().toTimeString().slice(0, 5),
    },
  })

  const currentCurrency = watch('currency') as CurrencyCode

  const onSubmit = async (data: FormData) => {
    setSubmitError(null)
    try {
      const response = await fetch(
        `${process.env.EXPO_PUBLIC_API_URL || 'https://pennywise-api.vercel.app'}/api/transactions`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: data.type,
            amountMinor: toMinor(Number(data.amount)),
            currency: data.currency,
            category: data.category,
            description: data.description?.trim() || undefined,
            date: new Date(`${data.date}T${data.time}`).toISOString(),
          }),
        },
      )

      if (!response.ok) {
        throw new Error('The entry could not be saved. Please try again.')
      }

      void router.back()
    } catch {
      setSubmitError('The entry could not be saved. Please try again.')
    }
  }

  const switchType = (next: TransactionType) => {
    setType(next)
    setValue('category', next === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0])
  }

  return (
    <Fragment>
      <StatusBar barStyle="auto" />
      <ScrollView
      style={{ flex: 1, backgroundColor: colors.parchment }}
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
    >
      <View style={{ gap: spacing.sm }}>
        <Text style={{
          fontFamily: fonts.systemDisplay,
          fontSize: 20,
          fontWeight: 'bold',
          color: colors.ink,
        }}>
          Pin a new entry
        </Text>
      </View>

      <PaperCard style={{ padding: spacing.lg, gap: spacing.md }}>
        {/* Type toggle */}
        <View style={{ marginBottom: spacing.sm }}>
          <Text style={{
            fontFamily: fonts.systemHand,
            fontSize: 16,
            color: colors.dustyText,
            marginBottom: 6,
          }}>
            What kind of entry?
          </Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Pressable
              onPress={() => switchType('expense')}
              style={{
                flex: 1,
                flexDirection: 'row',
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
              <Text style={{
                fontSize: 13,
                color: type === 'expense' ? colors.rustText : `${colors.inkSoft}99`,
                fontFamily: fonts.systemBody,
              }}>
                ↓ Money out
              </Text>
            </Pressable>
            <Pressable
              onPress={() => switchType('income')}
              style={{
                flex: 1,
                flexDirection: 'row',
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
              <Text style={{
                fontSize: 13,
                color: type === 'income' ? colors.sageText : `${colors.inkSoft}99`,
                fontFamily: fonts.systemBody,
              }}>
                ↑ Money in
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Amount + currency */}
        <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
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
                {options[currentCurrency].symbol}
              </Text>
              <TextInput
                {...register('amount')}
                keyboardType="numeric"
                placeholder="0.00"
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
              {errors.amount && (
                <Text style={{
                  fontFamily: fonts.systemHand,
                  fontSize: 12,
                  color: colors.rustText,
                  marginTop: 2,
                }}>
                  {errors.amount.message}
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
            <Pressable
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
              <Text style={{
                fontSize: 14,
                color: colors.ink,
                fontFamily: fonts.systemBody,
              }}>
                {currentCurrency}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Category */}
        <View style={{ gap: spacing.sm, marginBottom: spacing.md }}>
          <Text style={{
            fontFamily: fonts.systemHand,
            fontSize: 16,
            color: colors.dustyText,
          }}>
            Which category?
          </Text>
          <Pressable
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
            <Text style={{
              fontSize: 14,
              color: colors.ink,
              fontFamily: fonts.systemBody,
            }}>
              {type === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]}
            </Text>
          </Pressable>
          {errors.category && (
            <Text style={{
              fontFamily: fonts.systemHand,
              fontSize: 12,
              color: colors.rustText,
              marginTop: 2,
            }}>
              {errors.category.message}
            </Text>
          )}
        </View>

        {/* Date + time */}
        <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
          <View style={{ flex: 1, gap: spacing.sm }}>
            <Text style={{
              fontFamily: fonts.systemHand,
              fontSize: 16,
              color: colors.dustyText,
            }}>
              Which day?
            </Text>
            <Pressable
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
              <Text style={{
                fontSize: 14,
                color: colors.ink,
                fontFamily: fonts.systemBody,
              }}>
                {new Date().toISOString().slice(0, 10)}
              </Text>
            </Pressable>
            {errors.date && (
              <Text style={{
                fontFamily: fonts.systemHand,
                fontSize: 12,
                color: colors.rustText,
                marginTop: 2,
              }}>
                {errors.date.message}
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
            <Pressable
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
              <Text style={{
                fontSize: 14,
                color: colors.ink,
                fontFamily: fonts.systemBody,
              }}>
                {new Date().toTimeString().slice(0, 5)}
              </Text>
            </Pressable>
            {errors.time && (
              <Text style={{
                fontFamily: fonts.systemHand,
                fontSize: 12,
                color: colors.rustText,
                marginTop: 2,
              }}>
                {errors.time.message}
              </Text>
            )}
          </View>
        </View>

        {/* Note */}
        <View style={{ gap: spacing.sm, marginBottom: spacing.md }}>
          <Text style={{
            fontFamily: fonts.systemHand,
            fontSize: 16,
            color: colors.dustyText,
          }}>
            A note for later? (optional)
          </Text>
          <TextInput
            {...register('description')}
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
        </View>

        {submitError && (
          <StickyNote label="it did not work" tone="warn">
            {submitError}
          </StickyNote>
        )}

        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
          <InkButton
            variant="primary"
            onPress={() => void handleSubmit(onSubmit)(undefined as any)}
            disabled={saving}
          >
            {saving ? 'Pinning…' : 'Add to the ledger'}
          </InkButton>
          {onCancelEdit && (
            <InkButton onPress={onCancelEdit} disabled={saving}>
              Leave it as it was
            </InkButton>
          )}
        </View>

        {type === 'income' && (
          <View style={{ marginTop: spacing.md }}>
            <StickyNote label="Good to know" tone="info">
              Income entries join the month&apos;s total straight away, so the balance
              updates as soon as this is pinned.
            </StickyNote>
          </View>
        )}
      </PaperCard>
    </ScrollView>
    </Fragment>
  )
}
