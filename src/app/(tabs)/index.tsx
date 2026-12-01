/**
 * Dashboard — "the month at a glance".
 *
 * Shows the month's balance, income, expenses, and recent entries fetched via
 * TanStack Query. Safe-area aware and responsive across phone and tablet widths.
 */

import { useMemo } from 'react'
import {
  RefreshControl,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'expo-router'

import { api } from '@/api/client'
import { useAuth } from '@/context/AuthContext'
import { useCurrency } from '@/context/CurrencyContext'
import { EmptyState, PaperCard, Stamp, StickyNote } from '@/components'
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
  const { convert, money, format } = useCurrency()

  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1

  const { from, to } = useMemo(() => {
    const bounds = monthBounds(year, month)
    return {
      from: toIsoDayStart(bounds.from),
      to: toIsoDayEnd(bounds.to),
    }
  }, [year, month])

  const {
    data,
    isLoading,
    isRefetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ['transactions', 'month', year, month],
    queryFn: () => api.transactions({ from, to, limit: 100 }),
    enabled: !!user,
  })

  // All-time balance — what you actually have right now, across every month.
  const {
    data: allTimeData,
    isLoading: allTimeLoading,
    error: allTimeError,
  } = useQuery({
    queryKey: ['transactions', 'all-time'],
    queryFn: () => api.transactions({ limit: 1000 }),
    enabled: !!user,
  })

  const entries = useMemo(() => data?.items ?? [], [data])
  const allTimeEntries = useMemo(() => allTimeData?.items ?? [], [allTimeData])

  const summary = useMemo(
    () => summariseConverted(entries, convert),
    [entries, convert],
  )

  const allTimeSummary = useMemo(
    () => summariseConverted(allTimeEntries, convert),
    [allTimeEntries, convert],
  )

  const recent = useMemo(
    () =>
      [...entries]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 5),
    [entries],
  )

  const isNegative = summary.balanceMinor < 0

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.parchment }}>
      <StatusBar barStyle="dark-content" />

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
            onRefresh={() => void refetch()}
            tintColor={colors.rust}
          />
        }
      >
        <PaperCard
          tilt={-0.6}
          tape="mustard"
          tapePosition="top-right"
          tapeLabel="balance"
          style={{ padding: spacing.lg }}
        >
          <Text
            style={{
              fontFamily: fonts.systemHand,
              fontSize: 18,
              color: colors.dustyText,
            }}
          >
            The month at a glance
          </Text>

          <Text
            style={{
              fontFamily: fonts.systemBody,
              fontSize: 34,
              fontWeight: '900',
              color: isNegative ? colors.rustText : colors.sageText,
              marginTop: 4,
            }}
          >
            {format(summary.balanceMinor)}
          </Text>

          <Text
            style={{
              marginTop: 4,
              fontSize: 13,
              color: colors.inkSoft,
            }}
          >
            {isNegative
              ? '− spent more than came in this month'
              : '+ left over this month'}
            {' · '}
            {summary.entryCount} {summary.entryCount === 1 ? 'entry' : 'entries'} in{' '}
            {formatMonthTitle(year, month)}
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
            label="Total balance"
            value={format(allTimeSummary.balanceMinor)}
            tone={allTimeSummary.balanceMinor < 0 ? 'rust' : 'sage'}
            tape="dusty"
            icon="◆"
            direction="Every month, all-time"
            tilt={0.3}
          />
        </View>

        {error ? (
          <StickyNote label="could not open the ledger" tone="warn">
            {error instanceof Error ? error.message : 'Unable to load entries right now.'}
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
                message="Nothing pinned yet. Your first page is waiting."
                caption="Tap + to add an entry and it will appear here."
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
