/**
 * Scrapbook of the Month — visual breakdown of the selected month's entries.
 *
 * Mirrors the web app's Visualizer ("where it went", "where it came from",
 * daily running balance, and the tally in words), driven by the shared MonthContext.
 */

import { useMemo } from 'react'
import {
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useQuery } from '@tanstack/react-query'

import { api } from '@/api/client'
import { useAuth } from '@/context/AuthContext'
import { useCurrency } from '@/context/CurrencyContext'
import { useMonth } from '@/context/MonthContext'
import { useConnectionStatus } from '@/hooks/useConnectionStatus'
import { EmptyState, MonthStepper, PaperCard, StickyNote } from '@/components'
import { colors, fonts, spacing } from '@/theme/native'
import {
  formatMonthTitle,
  monthBounds,
  toIsoDayEnd,
  toIsoDayStart,
} from '@/utils/formatDate'
import { formatMinorAs } from '@/utils/money'
import {
  dailyBalanceSeries,
  groupExpensesByCategory,
  groupIncomeByCategory,
} from '@/utils/stats'
import type { Transaction } from '@/types'

const PALETTE = [
  '#B5543A',
  '#7C8B6A',
  '#D9A441',
  '#5B7C8D',
  '#9C4A32',
  '#456276',
  '#C48B5C',
]

function CategoryBreakdownCard({
  title,
  caption,
  tape,
  slices,
  displayCurrency,
  emptyMessage,
}: {
  title: string
  caption: string
  tape: 'rust' | 'sage'
  slices: { name: string; value: number }[]
  displayCurrency: ReturnType<typeof useCurrency>['display']
  emptyMessage: string
}) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0)
  const max = Math.max(0, ...slices.map((slice) => slice.value))

  return (
    <PaperCard
      tilt={tape === 'rust' ? -0.4 : 0.4}
      tape={tape}
      tapePosition="top-right"
      tapeLabel={title}
      style={{ padding: spacing.lg, gap: spacing.md }}
    >
      <Text
        style={{
          fontFamily: fonts.systemDisplay,
          fontSize: 18,
          fontWeight: 'bold',
          color: colors.ink,
        }}
      >
        {title}
      </Text>

      {slices.length === 0 ? (
        <Text
          style={{
            fontFamily: fonts.systemHand,
            fontSize: 16,
            color: `${colors.inkSoft}b3`,
            textAlign: 'center',
            paddingVertical: spacing.lg,
          }}
        >
          {emptyMessage}
        </Text>
      ) : (
        <View style={{ gap: spacing.md }}>
          {/* Proportional colour strip */}
          <View
            style={{
              flexDirection: 'row',
              height: 16,
              borderRadius: 3,
              overflow: 'hidden',
              backgroundColor: colors.parchmentDeep,
              gap: 2,
            }}
          >
            {slices.map((slice, index) => {
              const flexWeight = total > 0 ? Math.max(slice.value, total * 0.03) : 1
              return (
                <View
                  key={slice.name}
                  style={{
                    flex: flexWeight,
                    backgroundColor: PALETTE[index % PALETTE.length],
                  }}
                />
              )
            })}
          </View>

          {/* Per-category bars */}
          <View style={{ gap: spacing.sm }}>
            {slices.map((slice, index) => {
              const widthPct = max > 0 ? Math.max(4, Math.round((slice.value / max) * 100)) : 0
              const sharePct = total > 0 ? Math.round((slice.value / total) * 100) : 0
              const barColor = PALETTE[index % PALETTE.length]
              return (
                <View key={slice.name} style={{ gap: 4 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <View
                        style={{
                          width: 9,
                          height: 9,
                          borderRadius: 4.5,
                          backgroundColor: barColor,
                        }}
                      />
                      <Text style={{ fontSize: 13, color: colors.ink, fontFamily: fonts.systemBody }}>
                        {slice.name}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 12, color: colors.inkSoft, fontFamily: fonts.systemBody }}>
                      {formatMinorAs(slice.value, displayCurrency)} ({sharePct}%)
                    </Text>
                  </View>
                  <View
                    style={{
                      height: 8,
                      borderRadius: 2,
                      backgroundColor: colors.parchmentDeep,
                      overflow: 'hidden',
                    }}
                  >
                    <View
                      style={{
                        height: '100%',
                        width: `${widthPct}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </View>
                </View>
              )
            })}
          </View>
        </View>
      )}

      <Text
        style={{
          fontFamily: fonts.systemHand,
          fontSize: 15,
          color: colors.dustyText,
          textAlign: 'center',
        }}
      >
        {caption}
      </Text>
    </PaperCard>
  )
}

export default function ChartsScreen() {
  const { user } = useAuth()
  const { isBannerVisible } = useConnectionStatus()
  const { convert, display } = useCurrency()
  const { cursor } = useMonth()

  const { from, to } = useMemo(() => {
    const bounds = monthBounds(cursor.year, cursor.month)
    return {
      from: toIsoDayStart(bounds.from),
      to: toIsoDayEnd(bounds.to),
    }
  }, [cursor.year, cursor.month])

  const {
    data,
    isLoading,
    isRefetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ['transactions', 'month', cursor.year, cursor.month],
    queryFn: () => api.transactions({ from, to, limit: 100 }),
    enabled: !!user,
  })

  const converted = useMemo<Transaction[]>(() => {
    const entries = data?.items ?? []
    return entries.map((entry) => ({
      ...entry,
      amountMinor: convert(entry.amountMinor, entry.currency),
      currency: display,
    }))
  }, [data, convert, display])

  const expenseSlices = useMemo(
    () => groupExpensesByCategory(converted),
    [converted],
  )
  const incomeSlices = useMemo(
    () => groupIncomeByCategory(converted),
    [converted],
  )
  const balanceSeries = useMemo(
    () => dailyBalanceSeries(converted),
    [converted],
  )

  const maxAbsBalance = useMemo(
    () => Math.max(1, ...balanceSeries.map((point) => Math.abs(point.balanceMinor))),
    [balanceSeries],
  )

  const monthTitle = formatMonthTitle(cursor.year, cursor.month)

  return (
    <SafeAreaView edges={isBannerVisible ? [] : ['top']} style={{ flex: 1, backgroundColor: colors.parchment }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing.xxxl,
          gap: spacing.lg,
        }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={colors.rust}
          />
        }
      >
        <View style={{ gap: spacing.xs }}>
          <Text
            style={{
              fontFamily: fonts.systemDisplay,
              fontSize: 24,
              fontWeight: 'bold',
              color: colors.ink,
            }}
          >
            Scrapbook of the Month
          </Text>
          <MonthStepper subtitle={`${monthTitle} · read in ${display}`} />
        </View>

        {error ? (
          <StickyNote label="could not load charts" tone="warn">
            {error instanceof Error ? error.message : 'Unable to load this month.'}
          </StickyNote>
        ) : null}

        {isLoading ? (
          <StickyNote label="turning the page…" tone="info">
            Gathering this month&apos;s figures.
          </StickyNote>
        ) : converted.length === 0 ? (
          <PaperCard tilt={0.3} style={{ padding: spacing.md }}>
            <EmptyState
              message={`Nothing pinned in ${monthTitle}.`}
              caption="Flip back to another month above or tap Today to add an entry."
            />
          </PaperCard>
        ) : (
          <View style={{ gap: spacing.lg }}>
            <CategoryBreakdownCard
              title="Where it went"
              caption={`Spending by category — ${monthTitle}`}
              tape="rust"
              slices={expenseSlices}
              displayCurrency={display}
              emptyMessage="No expenses pinned this month"
            />

            <CategoryBreakdownCard
              title="Where it came from"
              caption={`Income by category — ${monthTitle}`}
              tape="sage"
              slices={incomeSlices}
              displayCurrency={display}
              emptyMessage="No income pinned this month"
            />

            <PaperCard
              tilt={-0.3}
              tape="mustard"
              tapePosition="top-right"
              tapeLabel="daily"
              style={{ padding: spacing.lg, gap: spacing.sm }}
            >
              <Text
                style={{
                  fontFamily: fonts.systemDisplay,
                  fontSize: 18,
                  fontWeight: 'bold',
                  color: colors.ink,
                }}
              >
                How the month ran
              </Text>

              <View style={{ gap: 6, marginTop: spacing.xs }}>
                {balanceSeries.slice(-10).map((point) => {
                  const positive = point.balanceMinor >= 0
                  const pct = Math.max(
                    4,
                    Math.round((Math.abs(point.balanceMinor) / maxAbsBalance) * 100),
                  )
                  return (
                    <View key={point.day} style={{ gap: 2 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <Text style={{ fontSize: 11, color: colors.inkSoft, fontFamily: fonts.systemBody }}>
                          Day {point.day}
                        </Text>
                        <Text
                          style={{
                            fontSize: 11,
                            color: positive ? colors.sageText : colors.rustText,
                            fontFamily: fonts.systemBody,
                          }}
                        >
                          {positive ? '+' : '−'}
                          {formatMinorAs(Math.abs(point.balanceMinor), display)}
                        </Text>
                      </View>
                      <View
                        style={{
                          height: 6,
                          borderRadius: 2,
                          backgroundColor: colors.parchmentDeep,
                          overflow: 'hidden',
                        }}
                      >
                        <View
                          style={{
                            height: '100%',
                            width: `${pct}%`,
                            backgroundColor: positive ? colors.sage : colors.rust,
                          }}
                        />
                      </View>
                    </View>
                  )
                })}
              </View>

              <Text
                style={{
                  marginTop: spacing.xs,
                  fontFamily: fonts.systemHand,
                  fontSize: 15,
                  color: colors.dustyText,
                  textAlign: 'center',
                }}
              >
                Running balance across the latest active days
              </Text>
            </PaperCard>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
