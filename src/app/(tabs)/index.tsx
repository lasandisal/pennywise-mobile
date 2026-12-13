/**
 * Today's Page — the first page of the journal.
 *
 * The selected month drives the income/expense figures and recent entries; the
 * all-time net and vault value stay account-wide.
 */

import { useEffect, useMemo } from 'react'
import {
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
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
import {
  BudgetEnvelopeCard,
  EmptyState,
  InkButton,
  MonthStepper,
  PaperBar,
  PaperCard,
  Stamp,
  StickyNote,
} from '@/components'
import { useBudgets } from '@/hooks/useBudgets'
import { budgetProgressList } from '@/utils/budgetMath'
import { buildMonthlyLetter } from '@/utils/monthlyLetter'
import { PageHeader, SectionHeader } from '@/components/SectionHeader'
import { AppText } from '@/components/AppText'
import { Icon, type IconName } from '@/components/Icons'
import { PaperTexture } from '@/components/PaperTexture'
import { colors, fonts, layout, shadows, spacing } from '@/theme/native'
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
  const { convert, money, format, display } = useCurrency()
  const { cursor } = useMonth()
  const { envelopes: budgetEnvelopes } = useBudgets()

  const { from, to } = useMemo(() => {
    const bounds = monthBounds(cursor.year, cursor.month)
    return {
      from: toIsoDayStart(bounds.from),
      to: toIsoDayEnd(bounds.to),
    }
  }, [cursor.year, cursor.month])

  const { data, isLoading: isMonthLoading, isRefetching, error, refetch } = useQuery({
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
    queryFn: ({ pageParam }) => api.transactions({ page: pageParam, limit: 100 }),
    getNextPageParam: (lastPage) =>
      lastPage.pagination.page < lastPage.pagination.totalPages
        ? lastPage.pagination.page + 1
        : undefined,
    enabled: !!user,
  })

  useEffect(() => {
    if (hasNextPage && !isFetchingAllTime && !isFetchingNextPage && !isAllTimeError) {
      void fetchNextPage()
    }
  }, [fetchNextPage, hasNextPage, isAllTimeError, isFetchingAllTime, isFetchingNextPage])

  const { data: vaultData } = useQuery({
    queryKey: ['investments'],
    queryFn: () => api.investments(),
    enabled: !!user,
  })

  const entries = useMemo(() => data?.items ?? [], [data])
  const holdings = useMemo(() => vaultData?.items ?? [], [vaultData])
  const summary = useMemo(() => summariseConverted(entries, convert), [entries, convert])
  const budgetProgress = useMemo(
    () => budgetProgressList(entries, budgetEnvelopes, convert),
    [budgetEnvelopes, convert, entries],
  )
  const topBudgetProgress = useMemo(
    () =>
      [...budgetProgress]
        .sort((a, b) => b.ratio - a.ratio)
        .slice(0, 3),
    [budgetProgress],
  )
  const letterPreview = useMemo(() => {
    if (isMonthLoading) {
      return 'Opening a fresh page…'
    }

    if (!data) {
      return 'This month’s page is not saved on this phone yet.'
    }

    if (entries.length === 0) {
      return 'This month’s page is still waiting for its first line.'
    }

    const reading = buildMonthlyLetter(entries, convert)

    if (!reading.topCategory) {
      return 'No money went out this month — a quiet page worth keeping.'
    }

    return `${reading.topCategory.category} took the most: ${format(
      reading.topCategory.amountMinor,
    )} of ${format(reading.summary.expenseMinor)} spent.`
  }, [entries, convert, data, format, isMonthLoading])

  const allTimeEntries = useMemo(
    () => allTimeData?.pages.flatMap((page) => page.items) ?? [],
    [allTimeData],
  )
  const allTimeSummary = useMemo(
    () => summariseConverted(allTimeEntries, convert),
    [allTimeEntries, convert],
  )

  const hasCompleteAllTimeTotal = allTimeData !== undefined && !hasNextPage

  const vaultCurrent = useMemo(
    () =>
      holdings.reduce(
        (total, holding) => total + convert(holding.currentMinor, holding.currency),
        0,
      ),
    [holdings, convert],
  )

  const recent = useMemo(
    () => {
      const monthStart = new Date(from).getTime()
      const monthEnd = new Date(to).getTime()

      return allTimeEntries
        .filter((entry) => {
          const transactionTime = new Date(entry.date).getTime()
          return transactionTime >= monthStart && transactionTime <= monthEnd
        })
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() ||
            new Date(b.date).getTime() - new Date(a.date).getTime(),
        )
        .slice(0, 5)
    },
    [allTimeEntries, from, to],
  )

  const isNegative = summary.balanceMinor < 0
  const monthTitle = formatMonthTitle(cursor.year, cursor.month)
  const monthMax = Math.max(summary.incomeMinor, summary.expenseMinor, 1)
  const isRecentLoading = !allTimeData || (hasNextPage && !isAllTimeError)
  const recentCaption = isRecentLoading
    ? `the latest pages in ${monthTitle}`
    : isAllTimeError
      ? `could not confirm the latest entries in ${monthTitle}`
      : recent.length === 0
        ? `nothing pinned in ${monthTitle} yet`
        : `the ${recent.length === 1 ? 'newest recorded entry' : `${recent.length} newest recorded entries`} in ${monthTitle}`
  const today = new Date()
  const dateLine = today.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  return (
    <SafeAreaView
      edges={isBannerVisible ? [] : ['top']}
      style={{ flex: 1, backgroundColor: colors.parchment }}
    >
      <PaperTexture />
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          ...layout.contentWidth,
          padding: layout.screenPadding,
          paddingBottom: layout.bottomInset,
          gap: layout.cardGap,
        }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void refetch()
              void refetchAllTime()
            }}
            tintColor={colors.burgundy}
            colors={[colors.burgundy]}
          />
        }
      >
        <PageHeader
          eyebrow="Personal ledger"
          title="Today's Page"
          subtitle={dateLine}
          icon="book"
          right={<Stamp tone="coffee">private</Stamp>}
        />

        <MonthStepper subtitle="every coin recorded, month by month" />

        {/* ── All-time net hero ─────────────────────────────────── */}
        <PaperCard
          layered
          torn
          tilt={-0.25}
          tape="gold"
          tapePosition="top-right"
          tapeLabel="all time"
          style={{
            padding: spacing.xl,
            paddingTop: spacing.xxl,
            paddingBottom: spacing.xxl,
            gap: spacing.xs,
          }}
        >
          <View style={styles.heroTop}>
            <View style={styles.heroLabel}>
              <Icon name="coin" size={17} color={colors.goldInk} />
              <AppText variant="label" tone="gold">
                All-time net
              </AppText>
            </View>
            <Stamp tone={isNegative ? 'burgundy' : 'sage'}>
              {isNegative ? 'in the red' : 'in the black'}
            </Stamp>
          </View>

          <Text
            style={[
              styles.heroAmount,
              {
                color: hasCompleteAllTimeTotal
                  ? allTimeSummary.balanceMinor < 0
                    ? colors.expense
                    : colors.income
                  : colors.inkMuted,
              },
            ]}
          >
            {hasCompleteAllTimeTotal
              ? format(allTimeSummary.balanceMinor)
              : isAllTimeError
                ? 'Unavailable'
                : 'Loading…'}
          </Text>

          <AppText variant="bodySmall" style={{ maxWidth: 340 }}>
            {hasCompleteAllTimeTotal
              ? `Income minus expenses across every month (${allTimeSummary.entryCount} active ${
                  allTimeSummary.entryCount === 1 ? 'entry' : 'entries'
                }). The vault is kept separately.`
              : isAllTimeError
                ? 'Could not load every ledger page. Pull down to try again.'
                : 'Gathering every active page of the ledger…'}
          </AppText>

          <View style={styles.heroRule} />
          <View style={styles.heroFooter}>
            <AppText variant="handSmall" tone="gold">
              kept faithfully since {today.getFullYear()}
            </AppText>
            <Icon name="flower" size={16} color={colors.goldInk} />
          </View>
        </PaperCard>

        {/* ── Month figures ─────────────────────────────────────── */}
        <View style={{ gap: spacing.md }}>
          <SectionHeader
            title="This month"
            caption={`${monthTitle} · ${summary.entryCount} ${
              summary.entryCount === 1 ? 'entry' : 'entries'
            }`}
            icon="calendar"
            iconTone="gold"
            action={
              <Stamp tone={isNegative ? 'burgundy' : 'sage'}>
                {isNegative ? 'overspent' : 'on track'}
              </Stamp>
            }
          />

          <View style={styles.figureGrid}>
            <FigureTile
              label="Money in"
              value={format(summary.incomeMinor)}
              caption="Income pinned this month"
              tone="sage"
              icon="income"
            />
            <FigureTile
              label="Money out"
              value={format(summary.expenseMinor)}
              caption="Expenses pinned this month"
              tone="burgundy"
              icon="expense"
            />
            <FigureTile
              label="Left over"
              value={format(summary.balanceMinor)}
              caption={isNegative ? 'Spent more than came in' : 'Kept back this month'}
              tone={isNegative ? 'burgundy' : 'sage'}
              icon={isNegative ? 'expense' : 'coin'}
            />
            <FigureTile
              label="The vault"
              value={format(vaultCurrent)}
              caption={`${holdings.length} ${holdings.length === 1 ? 'holding' : 'holdings'} pressed in`}
              tone="coffee"
              icon="vault"
            />
          </View>

          <PaperCard style={{ padding: spacing.lg, gap: spacing.md }}>
            <View style={styles.compareRow}>
              <View style={styles.compareLabel}>
                <View style={[styles.compareDot, { backgroundColor: colors.sage }]} />
                <AppText variant="bodySmall" tone="soft">
                  In
                </AppText>
              </View>
              <AppText variant="amountSmall" tone="sage">
                {format(summary.incomeMinor)}
              </AppText>
            </View>
            <PaperBar value={summary.incomeMinor / monthMax} tone="sage" height={7} />

            <View style={[styles.compareRow, { marginTop: spacing.xs }]}>
              <View style={styles.compareLabel}>
                <View style={[styles.compareDot, { backgroundColor: colors.burgundy }]} />
                <AppText variant="bodySmall" tone="soft">
                  Out
                </AppText>
              </View>
              <AppText variant="amountSmall" tone="burgundy">
                {format(summary.expenseMinor)}
              </AppText>
            </View>
            <PaperBar value={summary.expenseMinor / monthMax} tone="burgundy" height={7} />
          </PaperCard>
        </View>

        {/* ── Budget envelopes ──────────────────────────────────── */}
        <View style={{ gap: spacing.md }}>
          <SectionHeader
            title="Envelopes"
            caption={
              budgetProgress.length === 0
                ? `${monthTitle} · give every category a monthly limit`
                : `${budgetProgress.length} ${
                    budgetProgress.length === 1 ? 'limit' : 'limits'
                  } · ${monthTitle}`
            }
            icon="envelope"
            iconTone="gold"
            action={
              <InkButton
                variant="ghost"
                icon="chevron-right"
                onPress={() => router.push('/budgets')}
              >
                {budgetProgress.length === 0 ? 'Set limits' : 'Manage'}
              </InkButton>
            }
          />

          {budgetProgress.length === 0 ? (
            <Pressable
              onPress={() => router.push('/budgets')}
              accessibilityRole="button"
              accessibilityLabel="Set monthly budget envelopes"
              style={({ pressed }) => (pressed ? { opacity: 0.72 } : null)}
            >
              <PaperCard style={{ padding: spacing.lg, gap: spacing.xs }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Icon name="envelope" size={15} color={colors.goldInk} />
                  <AppText
                    variant="bodySmall"
                    style={{ fontFamily: fonts.bodySemi, color: colors.ink }}
                  >
                    Every category can have its own paper envelope
                  </AppText>
                </View>
                <AppText variant="caption">
                  Set a monthly limit, watch it fill, and get a gentle nudge at 80%
                  and 100% — even offline.
                </AppText>
              </PaperCard>
            </Pressable>
          ) : (
            <View style={{ gap: spacing.sm }}>
              {topBudgetProgress.map((item) => (
                <BudgetEnvelopeCard
                  key={item.category}
                  category={item.category}
                  limitMinor={item.limitMinor}
                  spentMinor={item.spentMinor}
                  format={format}
                  currency={display}
                  compact
                  onPress={() => router.push('/budgets')}
                  accessibilityHint="Opens the envelope drawer"
                />
              ))}
              {budgetProgress.length > topBudgetProgress.length ? (
                <AppText variant="handSmall" tone="muted" align="center">
                  and {budgetProgress.length - topBudgetProgress.length} more in the
                  envelope drawer
                </AppText>
              ) : null}
            </View>
          )}
        </View>

        {/* ── Monthly letter ────────────────────────────────────── */}
        <Pressable
          onPress={() => router.push('/letter')}
          accessibilityRole="button"
          accessibilityLabel={`Read the monthly letter for ${monthTitle}`}
          style={({ pressed }) => (pressed ? { opacity: 0.72 } : null)}
        >
          <PaperCard
            tape="rose"
            tapePosition="top-left"
            tapeLabel="sealed"
            style={{ padding: spacing.lg, gap: spacing.sm }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                gap: spacing.md,
              }}
            >
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  borderWidth: 1,
                  borderColor: colors.rose,
                  backgroundColor: colors.roseTint,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="pen" size={16} color={colors.burgundy} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="label" tone="burgundy">
                  The monthly letter
                </AppText>
                <AppText
                  variant="hand"
                  tone="ink"
                  numberOfLines={2}
                  style={{ fontSize: 17.5, lineHeight: 22 }}
                >
                  {letterPreview}
                </AppText>
              </View>
              <Icon
                name="chevron-right"
                size={16}
                color={colors.burgundy}
              />
            </View>
            <AppText variant="caption">
              written from your own numbers · no AI, works offline
            </AppText>
          </PaperCard>
        </Pressable>

        <Pressable
          onPress={() => router.push('/vault')}
          accessibilityRole="button"
          accessibilityLabel="Open the Vault to manage holdings"
          style={({ pressed }) => [styles.vaultLink, pressed && { opacity: 0.6 }]}
        >
          <Icon name="vault" size={15} color={colors.sageInk} />
          <AppText variant="bodySmall" tone="sage" style={{ fontFamily: fonts.bodySemi }}>
            Open the Vault · manage holdings
          </AppText>
          <Icon name="chevron-right" size={14} color={colors.sageInk} />
        </Pressable>

        {error ? (
          <StickyNote label="the ledger would not open" tone="warn">
            {error instanceof Error ? error.message : 'Unable to load entries right now.'}
          </StickyNote>
        ) : null}
        {allTimeError ? (
          <StickyNote label="all-time total not refreshed" tone="warn">
            {allTimeError instanceof Error
              ? allTimeError.message
              : 'Unable to load every ledger page. Pull down to retry.'}
          </StickyNote>
        ) : null}

        {/* ── Recent entries ────────────────────────────────────── */}
        <View style={{ gap: spacing.md }}>
          <SectionHeader
            title="Latest entries"
            caption={recentCaption}
            icon="pin"
            iconTone="burgundy"
            action={
              <InkButton
                variant="ghost"
                icon="chevron-right"
                onPress={() => router.push('/transactions')}
              >
                Open ledger
              </InkButton>
            }
          />

          {isRecentLoading ? (
            <PaperCard style={{ padding: spacing.lg }}>
              <AppText variant="hand" align="center" tone="muted">
                gathering the latest entries…
              </AppText>
            </PaperCard>
          ) : isAllTimeError ? (
            <PaperCard style={{ padding: spacing.lg }}>
              <AppText variant="hand" align="center" tone="muted">
                unable to confirm the latest five. pull down to retry.
              </AppText>
            </PaperCard>
          ) : recent.length === 0 ? (
            <PaperCard style={{ padding: spacing.sm }}>
              <EmptyState
                message={`Nothing pinned in ${monthTitle}.`}
                caption="Flip to another month above, or tap + to add an entry."
              />
            </PaperCard>
          ) : (
            <PaperCard lined style={{ paddingVertical: spacing.xs, paddingHorizontal: spacing.lg }}>
              {recent.map((item, index) => {
                const isIncome = item.type === 'income'
                const when = new Date(item.date)
                return (
                  <View key={item._id}>
                    {index > 0 ? <View style={styles.rowRule} /> : null}
                    <View style={styles.entryRow}>
                      <View style={styles.dateCell}>
                        <Text style={styles.dateDay}>{when.getDate()}</Text>
                        <AppText variant="label" style={{ letterSpacing: 0.8, color: colors.inkFaint }}>
                          {when.toLocaleDateString('en-GB', { month: 'short' })}
                        </AppText>
                      </View>

                      <View style={styles.entryBody}>
                        <AppText
                          variant="bodySmall"
                          numberOfLines={1}
                          style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: colors.ink }}
                        >
                          {item.description || item.category}
                        </AppText>
                        <AppText variant="caption" numberOfLines={1}>
                          {item.category} · {formatShortDate(item.date)}
                        </AppText>
                      </View>

                      <Text
                        style={[
                          styles.entryAmount,
                          { color: isIncome ? colors.income : colors.expense },
                        ]}
                      >
                        {isIncome ? '+' : '−'} {money(item.amountMinor, item.currency)}
                      </Text>
                    </View>
                  </View>
                )
              })}
            </PaperCard>
          )}
        </View>

        <AppText variant="handSmall" tone="faint" align="center" style={{ marginTop: spacing.sm }}>
          ~ turn the page gently; the numbers will keep ~
        </AppText>
      </ScrollView>

      <Pressable
        onPress={() => router.push('/new')}
        accessibilityRole="button"
        accessibilityLabel="Pin a new entry"
        style={({ pressed }) => [styles.fab, pressed && { transform: [{ scale: 0.96 }] }]}
      >
        <View style={styles.fabRing} pointerEvents="none" />
        <Icon name="plus" size={26} color={colors.cream} strokeWidth={2} />
      </Pressable>
    </SafeAreaView>
  )
}

/* ── Pieces ───────────────────────────────────────────────────────── */

function FigureTile({
  label,
  value,
  caption,
  tone,
  icon,
}: {
  label: string
  value: string
  caption: string
  tone: 'sage' | 'burgundy' | 'coffee' | 'gold'
  icon: IconName
}) {
  const tones = {
    sage: { ink: colors.sageInk, tint: colors.sageTint, border: colors.sage },
    burgundy: { ink: colors.expense, tint: colors.expenseTint, border: colors.rose },
    coffee: { ink: colors.coffee, tint: colors.coffeeTint, border: colors.gold },
    gold: { ink: colors.goldInk, tint: colors.goldTint, border: colors.gold },
  }[tone]

  return (
    <PaperCard
      containerStyle={{ flexBasis: '46%', flexGrow: 1 }}
      style={{ padding: spacing.md, gap: 3 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View
          style={{
            width: 26,
            height: 26,
            borderRadius: 13,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: tones.tint,
            borderWidth: 1,
            borderColor: tones.border,
          }}
        >
          <Icon name={icon} size={14} color={tones.ink} />
        </View>
        <AppText variant="label" style={{ color: tones.ink, flexShrink: 1 }}>
          {label}
        </AppText>
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.figureValue, { color: tones.ink }]}>
        {value}
      </Text>
      <AppText variant="caption" numberOfLines={2} style={{ fontSize: 10.5, lineHeight: 14 }}>
        {caption}
      </AppText>
    </PaperCard>
  )
}

const styles = {
  heroTop: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  heroLabel: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
  },
  heroAmount: {
    fontFamily: fonts.bodyBold,
    fontSize: 33,
    lineHeight: 38,
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums' as const],
  },
  heroRule: {
    height: 1,
    borderBottomWidth: 1,
    borderStyle: 'dashed' as const,
    borderBottomColor: colors.ruleStrong,
    opacity: 0.55,
    marginVertical: spacing.sm,
  },
  heroFooter: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  figureGrid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: spacing.md,
  },
  figureValue: {
    fontFamily: fonts.bodyBold,
    fontSize: 19,
    lineHeight: 24,
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums' as const],
    marginTop: 2,
  },
  compareRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    marginBottom: 5,
  },
  compareLabel: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 7,
  },
  compareDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  vaultLink: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    alignSelf: 'flex-start' as const,
    gap: 6,
    paddingVertical: spacing.xs,
  },
  rowRule: {
    height: 1,
    borderBottomWidth: 1,
    borderStyle: 'dashed' as const,
    borderBottomColor: colors.rule,
  },
  entryRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: spacing.md,
    paddingVertical: 11,
  },
  dateCell: {
    width: 36,
    alignItems: 'center' as const,
  },
  dateDay: {
    fontFamily: fonts.displaySemi,
    fontSize: 18,
    lineHeight: 21,
    color: colors.mahogany,
  },
  entryBody: {
    flex: 1,
    gap: 1,
  },
  entryAmount: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    letterSpacing: -0.2,
    fontVariant: ['tabular-nums' as const],
  },
  fab: {
    position: 'absolute' as const,
    bottom: 20,
    right: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.burgundy,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 1,
    borderColor: colors.burgundyDeep,
    ...shadows.lift,
  },
  fabRing: {
    position: 'absolute' as const,
    top: 4,
    left: 4,
    right: 4,
    bottom: 4,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(255, 249, 239, 0.42)',
    borderStyle: 'dashed' as const,
  },
}
