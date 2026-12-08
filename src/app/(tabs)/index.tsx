/**
 * Today's Page — an all-time overview with month-by-month details.
 *
 * The selected month drives the income/expense cards and recent entries;
 * the all-time net and vault value stay account-wide.
 */

import { useEffect, useMemo } from 'react'
import {
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useRouter } from 'expo-router'

import { api } from '@/api/client'
import { useAuth } from '@/context/AuthContext'
import { useCurrency } from '@/context/CurrencyContext'
import { useMonth } from '@/context/MonthContext'
import { useConnectionStatus } from '@/hooks/useConnectionStatus'
import { EmptyState, MonthStepper, PaperCard, Stamp, StickyNote } from '@/components'
import { colors, fonts, spacing } from '@/theme/native'
import {
  formatMonthTitle,
  formatShortDate,
  monthBounds,
  toIsoDayEnd,
  toIsoDayStart,
} from '@/utils/formatDate'
import { summariseConverted } from '@/utils/stats'

export default function DashboardScreen() {
  const router = useRouter()
  const { user } = useAuth()
  const { isBannerVisible } = useConnectionStatus()
  const { convert, money, format } = useCurrency()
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

  const {
    data: allTimeData,
    error: allTimeError,
    fetchNextPage,
    hasNextPage,
    isError: isAllTimeError,
    isFetching: isFetchingAllTime,
    isFetchingNextPage,
    refetch: refetchAllTime,
  } = useInfiniteQuery({
    queryKey: ['transactions', 'all-time-balance'],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      api.transactions({ page: pageParam, limit: 100 }),
    getNextPageParam: (lastPage) =>
      lastPage.pagination.page < lastPage.pagination.totalPages
        ? lastPage.pagination.page + 1
        : undefined,
    enabled: !!user,
  })

  useEffect(() => {
    if (
      hasNextPage &&
      !isFetchingAllTime &&
      !isFetchingNextPage &&
      !isAllTimeError
    ) {
      void fetchNextPage()
    }
  }, [
    fetchNextPage,
    hasNextPage,
    isAllTimeError,
    isFetchingAllTime,
    isFetchingNextPage,
  ])

  const { data: vaultData } = useQuery({
    queryKey: ['investments'],
    queryFn: () => api.investments(),
    enabled: !!user,
  })

  const entries = useMemo(() => data?.items ?? [], [data])
  const holdings = useMemo(() => vaultData?.items ?? [], [vaultData])

  const summary = useMemo(
    () => summariseConverted(entries, convert),
    [entries, convert],
  )

  const allTimeEntries = useMemo(
    () => allTimeData?.pages.flatMap((page) => page.items) ?? [],
    [allTimeData],
  )

  const allTimeSummary = useMemo(
    () => summariseConverted(allTimeEntries, convert),
    [allTimeEntries, convert],
  )

  const hasCompleteAllTimeTotal =
    allTimeData !== undefined && !hasNextPage

  const vaultCurrent = useMemo(
    () =>
      holdings.reduce(
        (total, holding) => total + convert(holding.currentMinor, holding.currency),
        0,
      ),
    [holdings, convert],
  )

  const recent = useMemo(
    () =>
      [...entries]
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() ||
            new Date(b.date).getTime() - new Date(a.date).getTime(),
        )
        .slice(0, 5),
    [entries],
  )

  const isNegative = summary.balanceMinor < 0
  const monthTitle = formatMonthTitle(cursor.year, cursor.month)

  return (
    <SafeAreaView edges={isBannerVisible ? [] : ['top']} style={{ flex: 1, backgroundColor: colors.parchment }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: 96,
          gap: spacing.lg,
        }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void refetch()
              void refetchAllTime()
            }}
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
            Today&apos;s Page
          </Text>
          <MonthStepper subtitle="every coin recorded, month by month" />
        </View>

        <PaperCard
          tilt={-0.6}
          tape="mustard"
          tapePosition="top-right"
          tapeLabel="all time"
          style={{ padding: spacing.lg }}
        >
          <Text
            style={{
              fontFamily: fonts.systemHand,
              fontSize: 18,
              color: colors.dustyText,
            }}
          >
            All-time net
          </Text>

          <Text
            style={{
              fontFamily: fonts.systemBody,
              fontSize: 34,
              fontWeight: '900',
              color: hasCompleteAllTimeTotal
                ? allTimeSummary.balanceMinor < 0
                  ? colors.rustText
                  : colors.sageText
                : colors.inkSoft,
              marginTop: 4,
            }}
          >
            {hasCompleteAllTimeTotal
              ? format(allTimeSummary.balanceMinor)
              : isAllTimeError
                ? 'Unavailable'
                : 'Loading…'}
          </Text>

          <Text
            style={{
              marginTop: 4,
              fontSize: 13,
              color: colors.inkSoft,
            }}
          >
            {hasCompleteAllTimeTotal
              ? `All active entries · income minus expenses · ${allTimeSummary.entryCount} ${
                  allTimeSummary.entryCount === 1 ? 'entry' : 'entries'
                } · vault excluded${isAllTimeError ? ' · saved total not refreshed' : ''}`
              : isAllTimeError
                ? 'Could not load every ledger page. Pull down to retry.'
                : 'Loading all active ledger entries…'}
          </Text>
        </PaperCard>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
          <FigureCard
            label="Left over"
            value={format(summary.balanceMinor)}
            tone={isNegative ? 'rust' : 'sage'}
            tape="sage"
            icon={isNegative ? '−' : '+'}
            direction={isNegative ? 'Spent more than came in' : 'Kept back this month'}
            tilt={-0.5}
          />
          <FigureCard
            label="Money in"
            value={format(summary.incomeMinor)}
            tone="sage"
            tape="mustard"
            icon="+"
            direction="Income pinned this month"
            tilt={0.7}
          />
          <FigureCard
            label="Money out"
            value={format(summary.expenseMinor)}
            tone="rust"
            tape="rust"
            icon="−"
            direction="Expenses pinned this month"
            tilt={-0.8}
          />
          <FigureCard
            label="The vault"
            value={format(vaultCurrent)}
            tone="sage"
            tape="dusty"
            icon="✦"
            direction="Current value of all holdings"
            tilt={0.4}
          />
        </View>

        <TouchableOpacity
          onPress={() => router.push('/vault')}
          accessibilityRole="button"
          accessibilityLabel="Open the Vault to manage holdings"
          style={{
            alignSelf: 'flex-start',
            borderBottomWidth: 1.5,
            borderBottomColor: colors.sageText,
            paddingVertical: spacing.xs,
          }}
        >
          <Text
            style={{
              fontFamily: fonts.systemBody,
              fontSize: 14,
              color: colors.sageText,
            }}
          >
            Open the Vault · manage holdings
          </Text>
        </TouchableOpacity>

        {error ? (
          <StickyNote label="could not open the ledger" tone="warn">
            {error instanceof Error ? error.message : 'Unable to load entries right now.'}
          </StickyNote>
        ) : null}
        {allTimeError ? (
          <StickyNote label="could not refresh all-time total" tone="warn">
            {allTimeError instanceof Error
              ? allTimeError.message
              : 'Unable to load every ledger page. Pull down to retry.'}
          </StickyNote>
        ) : null}

        <View style={{ gap: spacing.sm }}>
          <Text
            style={{
              fontFamily: fonts.systemDisplay,
              fontSize: 20,
              fontWeight: 'bold',
              color: colors.ink,
            }}
          >
            Recently pinned
          </Text>

          {isLoading ? (
            <StickyNote label="turning the page…" tone="info">
              Your entries are on their way.
            </StickyNote>
          ) : recent.length === 0 ? (
            <PaperCard style={{ padding: spacing.md }}>
              <EmptyState
                message={`Nothing pinned in ${monthTitle}.`}
                caption="Flip to another month above, or tap + to add an entry."
              />
            </PaperCard>
          ) : (
            <View style={{ gap: spacing.sm }}>
              {recent.map((item) => {
                const isIncome = item.type === 'income'
                return (
                  <PaperCard
                    key={item._id}
                    tilt={(item._id.charCodeAt(0) % 3) - 1}
                    style={{ padding: spacing.md }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: spacing.sm,
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <View style={{ alignSelf: 'flex-start' }}>
                          <Stamp tone={isIncome ? 'sage' : 'rust'}>{item.category}</Stamp>
                        </View>
                        <Text
                          style={{
                            marginTop: 6,
                            fontSize: 13,
                            color: colors.inkSoft,
                          }}
                        >
                          {item.description || item.type}
                        </Text>
                        <Text
                          style={{
                            marginTop: 2,
                            fontSize: 11,
                            color: `${colors.inkSoft}b3`,
                          }}
                        >
                          {formatShortDate(item.date)}
                        </Text>
                      </View>
                      <Text
                        style={{
                          fontFamily: fonts.systemBody,
                          fontSize: 18,
                          fontWeight: 'bold',
                          color: isIncome ? colors.sageText : colors.rustText,
                        }}
                      >
                        {isIncome ? '+ ' : '− '}
                        {money(item.amountMinor, item.currency)}
                      </Text>
                    </View>
                  </PaperCard>
                )
              })}
            </View>
          )}
        </View>
      </ScrollView>

      <TouchableOpacity
        onPress={() => router.push('/new')}
        accessibilityRole="button"
        accessibilityLabel="Pin a new entry"
        style={{
          position: 'absolute',
          bottom: 20,
          right: 20,
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: colors.rust,
          alignItems: 'center',
          justifyContent: 'center',
          elevation: 6,
          shadowColor: colors.ink,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
        }}
      >
        <Text style={{ color: colors.cream, fontSize: 28, fontWeight: '700', lineHeight: 32 }}>
          +
        </Text>
      </TouchableOpacity>
    </SafeAreaView>
  )
}

type FigureCardProps = {
  label: string
  value: string
  tone: 'rust' | 'sage' | 'mustard'
  tape: 'mustard' | 'dusty' | 'sage' | 'rust'
  icon: string
  direction: string
  tilt: number
}

function FigureCard({
  label,
  value,
  tone,
  tape,
  icon,
  direction,
  tilt,
}: FigureCardProps) {
  const toneColor =
    tone === 'rust' ? colors.rustText : tone === 'sage' ? colors.sageText : '#8a6420'

  return (
    <PaperCard
      tilt={tilt}
      tape={tape}
      tapePosition="top-right"
      tapeLabel={label.toLowerCase()}
      style={{ flexGrow: 1, flexBasis: '45%', minWidth: 150, padding: spacing.md }}
    >
      <Text
        style={{
          fontFamily: fonts.systemHand,
          fontSize: 16,
          color: colors.dustyText,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          fontFamily: fonts.systemBody,
          fontSize: 22,
          fontWeight: 'bold',
          color: toneColor,
          marginTop: 4,
        }}
      >
        {value}
      </Text>
      <View style={{ marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Text style={{ fontSize: 14, color: colors.inkSoft }}>{icon}</Text>
        <Text style={{ fontSize: 11, color: colors.inkSoft, flexShrink: 1 }}>
          {direction}
        </Text>
      </View>
    </PaperCard>
  )
}
