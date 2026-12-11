/**
 * BudgetEnvelopeCard — one category's paper envelope.
 *
 * The card is deliberately quiet: a category seal, the amount used against the
 * limit, and a ruled progress bar. It turns gold at 80% and burgundy once the
 * envelope is full. The same card is used in the drawer and, compactly, on Today.
 */

import { Pressable, View } from 'react-native'

import { colors, fonts, spacing } from '../theme/native'
import type { CurrencyCode } from '../utils/money'
import { budgetTone } from '../utils/budgetMath'
import { AppText } from './AppText'
import { CategoryIcon, Icon } from './Icons'
import { PaperBar } from './PaperBar'
import { PaperCard } from './PaperCard'
import { Stamp } from './Stamp'

type Tone = ReturnType<typeof budgetTone>

const TONE = {
  sage: { ink: colors.sageInk, tint: colors.sageTint, border: colors.sage },
  gold: { ink: colors.goldInk, tint: colors.goldTint, border: colors.gold },
  burgundy: {
    ink: colors.burgundyDeep,
    tint: colors.expenseTint,
    border: colors.rose,
  },
} as const

export function BudgetEnvelopeCard({
  category,
  limitMinor,
  spentMinor,
  format,
  currency,
  onPress,
  compact = false,
  accessibilityHint = 'Opens the monthly limit editor',
}: {
  category: string
  /** Limit in the display currency, or null when no envelope is set. */
  limitMinor: number | null
  /** Cached spending in the display currency. */
  spentMinor: number
  format: (minor: number) => string
  currency: CurrencyCode
  onPress?: () => void
  compact?: boolean
  accessibilityHint?: string
}) {
  const hasLimit = limitMinor !== null && limitMinor > 0
  const ratio = hasLimit ? spentMinor / limitMinor : 0
  const tone: Tone = hasLimit ? budgetTone(ratio) : 'sage'
  const palette = TONE[tone]
  const percent = Math.round(ratio * 100)
  const difference = hasLimit ? limitMinor - spentMinor : 0
  const accessibilityLabel = hasLimit
    ? `${category} envelope: ${percent} percent used, ${format(spentMinor)} of ${format(limitMinor)}`
    : `${category} envelope: no monthly limit set`

  const card = (
    <PaperCard
      style={{
        padding: compact ? spacing.md : spacing.lg,
        gap: compact ? spacing.sm : spacing.md,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <CategoryIcon
          category={category}
          size={compact ? 30 : 36}
          color={palette.ink}
          background={palette.tint}
        />

        <View style={{ flex: 1, gap: 1 }}>
          <AppText
            variant="bodySmall"
            numberOfLines={1}
            style={{
              fontFamily: fonts.bodySemi,
              fontSize: compact ? 13 : 14.5,
              color: colors.ink,
            }}
          >
            {category}
          </AppText>
          <AppText variant="caption" numberOfLines={1}>
            {hasLimit
              ? `${format(spentMinor)} of ${format(limitMinor)}`
              : `${format(spentMinor)} spent this month`}
          </AppText>
        </View>

        {hasLimit ? (
          <View style={{ alignItems: 'flex-end', gap: 1 }}>
            <AppText
              variant="amountSmall"
              style={{
                color: palette.ink,
                fontFamily: fonts.bodyBold,
                fontSize: compact ? 14 : 15.5,
              }}
            >
              {percent}%
            </AppText>
            <AppText variant="caption" numberOfLines={1}>
              {difference >= 0
                ? `${format(difference)} left`
                : `${format(-difference)} over`}
            </AppText>
          </View>
        ) : (
          <Stamp tone="coffee">no limit</Stamp>
        )}
      </View>

      {hasLimit ? (
        <PaperBar value={ratio} tone={tone} height={compact ? 7 : 9} />
      ) : null}

      {!compact ? (
        <>
          <View
            style={{
              borderTopWidth: 1,
              borderTopColor: colors.ruleFaint,
              borderStyle: 'dashed',
            }}
          />
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: spacing.sm,
            }}
          >
            <AppText variant="caption">
              {hasLimit ? `Monthly limit · ${currency}` : 'Open to set a monthly limit'}
            </AppText>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Icon name="pen" size={12} color={colors.burgundy} />
              <AppText
                variant="caption"
                tone="burgundy"
                style={{ fontFamily: fonts.bodySemi }}
              >
                {hasLimit ? 'Edit limit' : 'Set limit'}
              </AppText>
            </View>
          </View>
        </>
      ) : null}
    </PaperCard>
  )

  if (!onPress) return card

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => (pressed ? { opacity: 0.72 } : null)}
    >
      {card}
    </Pressable>
  )
}
