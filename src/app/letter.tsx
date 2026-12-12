/**
 * The Monthly Letter — a page written from the entries already on the phone.
 *
 * Everything here is local arithmetic: the top category, the largest single
 * expense, and this month’s savings compared with the previous month. No model is
 * called, so the letter reads the same offline as it does online.
 */

import { useMemo } from 'react'
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'expo-router'

import { api } from '@/api/client'
import {
  AppText,
  CollapsibleNote,
  DashedRule,
  InkButton,
  MonthStepper,
  PageHeader,
  PaperCard,
  PaperTexture,
  Stamp,
  StickyNote,
} from '@/components'
import { SectionHeader } from '@/components/SectionHeader'
import { useAuth } from '@/context/AuthContext'
import { useCurrency } from '@/context/CurrencyContext'
import { useMonth } from '@/context/MonthContext'
import { useConnectionStatus } from '@/hooks/useConnectionStatus'
import { colors, fonts, layout, spacing } from '@/theme/native'
import {
  formatDate,
  formatMonthTitle,
  formatShortDate,
  monthBounds,
  toDateInputValue,
  toIsoDayEnd,
  toIsoDayStart,
} from '@/utils/formatDate'
import { buildMonthlyLetter, shiftMonth } from '@/utils/monthlyLetter'
import { summariseConverted } from '@/utils/stats'

export default function MonthlyLetterScreen() {
  const router = useRouter()
  const { user } = useAuth()
  const { cursor } = useMonth()
  const { convert, format, display } = useCurrency()
  const { isBannerVisible, isOnline } = useConnectionStatus()

  const currentBounds = useMemo(() => {
    const bounds = monthBounds(cursor.year, cursor.month)
    return {
      from: toIsoDayStart(bounds.from),
      to: toIsoDayEnd(bounds.to),
    }
  }, [cursor.year, cursor.month])

  const previousCursor = useMemo(
    () => shiftMonth(cursor.year, cursor.month, -1),
    [cursor.year, cursor.month],
  )
  const nextCursor = useMemo(
    () => shiftMonth(cursor.year, cursor.month, 1),
    [cursor.year, cursor.month],
  )

  const previousBounds = useMemo(() => {
    const bounds = monthBounds(previousCursor.year, previousCursor.month)
    return {
      from: toIsoDayStart(bounds.from),
      to: toIsoDayEnd(bounds.to),
    }
  }, [previousCursor.year, previousCursor.month])

  const currentQuery = useQuery({
    queryKey: ['transactions', 'month', cursor.year, cursor.month],
    queryFn: () =>
      api.transactions({
        from: currentBounds.from,
        to: currentBounds.to,
        limit: 100,
      }),
    enabled: !!user,
  })

  const previousQuery = useQuery({
    queryKey: [
      'transactions',
      'month',
      previousCursor.year,
      previousCursor.month,
    ],
    queryFn: () =>
      api.transactions({
        from: previousBounds.from,
        to: previousBounds.to,
        limit: 100,
      }),
    enabled: !!user,
  })

  const currentEntries = useMemo(
    () => currentQuery.data?.items ?? [],
    [currentQuery.data],
  )
  const previousEntries = useMemo(
    () => previousQuery.data?.items ?? [],
    [previousQuery.data],
  )

  const letter = useMemo(
    () => buildMonthlyLetter(currentEntries, convert),
    [currentEntries, convert],
  )
  const previousSummary = useMemo(
    () => summariseConverted(previousEntries, convert),
    [previousEntries, convert],
  )

  const monthTitle = formatMonthTitle(cursor.year, cursor.month)
  const previousTitle = formatMonthTitle(
    previousCursor.year,
    previousCursor.month,
  )
  const nextMonthTitle = formatMonthTitle(nextCursor.year, nextCursor.month)
  const firstName = user?.name.trim().split(/\s+/)[0] || 'friend'
  const now = new Date()
  const today = formatDate(now)
  const blankEntryDate = toDateInputValue(
    cursor.year === now.getFullYear() && cursor.month === now.getMonth() + 1
      ? now
      : new Date(currentBounds.to),
  )

  const savings = letter.summary.balanceMinor
  const previousSavings = previousSummary.balanceMinor
  const delta = savings - previousSavings
  const entryWord = letter.summary.entryCount === 1 ? 'line' : 'lines'
  const previousHasEntries =
    Boolean(previousQuery.data) && previousEntries.length > 0
  const previousEmpty =
    Boolean(previousQuery.data) && previousEntries.length === 0
  const previousUnavailable = Boolean(previousQuery.error) && !previousQuery.data
  const previousLoading = previousQuery.isLoading && !previousQuery.data
  const previousMissing = !previousQuery.data && !previousLoading
  const usingSavedPages = Boolean(currentQuery.error) && Boolean(currentQuery.data)
  const isLoading = currentQuery.isLoading && !currentQuery.data
  const loadError = currentQuery.data ? null : currentQuery.error

  const top = letter.topCategory
  const second = letter.secondCategory
  const biggest = letter.biggestExpense
  const biggestLabel = biggest
    ? biggest.entry.description?.trim() || biggest.entry.category
    : ''
  const biggestCategoryNote =
    biggest &&
    biggest.entry.description?.trim() &&
    biggest.entry.description.trim() !== biggest.entry.category
      ? ` (${biggest.entry.category})`
      : ''
  const savingsDetail = previousHasEntries
    ? delta > 0
      ? `${format(delta)} more than ${previousTitle}`
      : delta < 0
        ? `${format(-delta)} less than ${previousTitle}`
        : `the same as ${previousTitle}`
    : previousEmpty
      ? `no entries in ${previousTitle}`
      : previousUnavailable
        ? isOnline
          ? `${previousTitle} could not be loaded`
          : `${previousTitle} is not on this phone`
        : previousLoading
          ? `still comparing with ${previousTitle}`
          : previousMissing
            ? `no ${previousTitle} page on this phone`
            : `income minus expenses in ${monthTitle}`

  return (
    <SafeAreaView
      edges={isBannerVisible ? ['left', 'right', 'bottom'] : undefined}
      style={{ flex: 1, backgroundColor: colors.parchment }}
    >
      <PaperTexture opacity={0.7} />
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={
              currentQuery.isRefetching || previousQuery.isRefetching
            }
            onRefresh={() => {
              void currentQuery.refetch()
              void previousQuery.refetch()
            }}
            tintColor={colors.burgundy}
            colors={[colors.burgundy]}
          />
        }
        contentContainerStyle={{
          ...layout.contentWidth,
          padding: layout.screenPadding,
          paddingBottom: layout.bottomInset,
          gap: layout.cardGap,
        }}
      >
        <View style={{ gap: spacing.xs }}>
          <InkButton
            variant="ghost"
            icon="chevron-left"
            onPress={() => router.back()}
            style={{ alignSelf: 'flex-start' }}
          >
            Back
          </InkButton>
          <PageHeader
            eyebrow="The monthly letter"
            title={monthTitle}
            subtitle="what your own numbers had to say"
            icon="pen"
            right={<Stamp tone="gold">{display}</Stamp>}
          />
        </View>

        <MonthStepper subtitle="read another month’s letter" />

        {!isOnline ? (
          <CollapsibleNote label="written on this phone">
            This letter is made from the pages already saved on your phone. You
            can read it without a connection, and nothing is sent anywhere.
          </CollapsibleNote>
        ) : null}

        {usingSavedPages ? (
          <CollapsibleNote label="using the saved pages">
            The latest refresh did not finish, so this letter is written from the
            entries already on this phone.
          </CollapsibleNote>
        ) : null}

        {isLoading ? (
          <PaperCard
            style={{
              padding: spacing.xxl,
              alignItems: 'center',
              gap: spacing.sm,
            }}
          >
            <AppText variant="hand" tone="ink" style={{ fontSize: 24 }}>
              dipping the pen…
            </AppText>
            <AppText variant="caption">
              reading the pages saved on this phone
            </AppText>
          </PaperCard>
        ) : loadError ? (
          <>
            <StickyNote label="the page would not open" tone="warn">
              {loadError instanceof Error
                ? loadError.message
                : `Could not read ${monthTitle} from this phone.`}
            </StickyNote>
            <InkButton
              variant="secondary"
              icon="restore"
              onPress={() => void currentQuery.refetch()}
              style={{ alignSelf: 'flex-start' }}
            >
              Try again
            </InkButton>
          </>
        ) : !currentQuery.data ? (
          <>
            <StickyNote label="the page is not here" tone="warn">
              {monthTitle} is not saved on this phone yet. Reconnect and refresh
              to fetch it, then the letter can be written.
            </StickyNote>
            <InkButton
              variant="secondary"
              icon="restore"
              onPress={() => void currentQuery.refetch()}
              style={{ alignSelf: 'flex-start' }}
            >
              Try again
            </InkButton>
          </>
        ) : currentEntries.length === 0 ? (
          <PaperCard
            layered
            torn
            tape="rose"
            tapePosition="top-left"
            tapeLabel="a blank page"
            style={{
              padding: spacing.xxl,
              paddingTop: spacing.huge,
              gap: spacing.md,
            }}
          >
            <AppText variant="label" tone="burgundy">
              A letter from {monthTitle}
            </AppText>
            <AppText variant="hand" tone="ink" style={styles.salutation}>
              Dear {firstName},
            </AppText>
            <AppText variant="hand" tone="ink" style={styles.paragraph}>
              This page is still blank. Pin an entry in {monthTitle}, and I will
              write the first line. Until then, the envelope stays open and the
              pen waits by the ink.
            </AppText>
            <InkButton
              variant="primary"
              icon="plus"
              onPress={() =>
                router.push({
                  pathname: '/new',
                  params: { date: blankEntryDate },
                })
              }
              style={{ alignSelf: 'flex-start' }}
            >
              Pin an entry
            </InkButton>
            <AppText
              variant="handSmall"
              tone="muted"
              style={{ marginTop: spacing.xs }}
            >
              Yours in ink, Pennywise
            </AppText>
          </PaperCard>
        ) : (
          <>
            <PaperCard
              layered
              torn
              tape="rose"
              tapePosition="top-left"
              tapeLabel="sealed for you"
              style={{
                padding: spacing.xxl,
                paddingTop: spacing.huge,
                gap: spacing.lg,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: spacing.md,
                }}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="label" tone="burgundy">
                    A letter from your ledger
                  </AppText>
                  <AppText variant="caption">for {monthTitle}</AppText>
                </View>
                <Stamp tone="rose">monthly letter</Stamp>
              </View>

              <View style={styles.rule} />

              <AppText variant="hand" tone="ink" style={styles.salutation}>
                Dear {firstName},
              </AppText>

              <AppText variant="hand" tone="ink" style={styles.paragraph}>
                {monthTitle} kept {letter.summary.entryCount} {entryWord} in the
                ledger.{' '}
                {letter.summary.incomeMinor > 0 ? (
                  <>
                    <Amount>{format(letter.summary.incomeMinor)}</Amount> came in,
                    and{' '}
                  </>
                ) : (
                  <>No money came in, and </>
                )}
                {letter.summary.expenseMinor > 0 ? (
                  <>
                    <Amount>{format(letter.summary.expenseMinor)}</Amount> went
                    out.
                  </>
                ) : (
                  <>not a single cent went out.</>
                )}
              </AppText>

              <AppText variant="hand" tone="ink" style={styles.paragraph}>
                {top ? (
                  <>
                    {letter.categoriesWithExpenses === 1
                      ? 'Every expense stayed in '
                      : 'Most of it gathered in '}
                    <Text style={styles.category}>{top.category}</Text>
                    {letter.categoriesWithExpenses === 1 ? ' — ' : ': '}
                    <Amount>{format(top.amountMinor)}</Amount>
                    {letter.categoriesWithExpenses === 1
                      ? ' in all.'
                      : `, about ${Math.round(
                          top.share * 100,
                        )}% of the month’s spending.`}
                    {second ? (
                      <>
                        {' '}
                        Next came{' '}
                        <Text style={styles.category}>{second.category}</Text>{' '}
                        at <Amount>{format(second.amountMinor)}</Amount>.
                      </>
                    ) : null}
                  </>
                ) : (
                  <>
                    With no expenses to gather, there is no envelope to name this
                    month.
                  </>
                )}
              </AppText>

              {biggest ? (
                <AppText variant="hand" tone="ink" style={styles.paragraph}>
                  The largest single page was{' '}
                  <Text style={styles.category}>{biggestLabel}</Text>
                  {biggestCategoryNote} —{' '}
                  <Amount>{format(biggest.amountMinor)}</Amount> on{' '}
                  {formatShortDate(biggest.entry.date)}.
                </AppText>
              ) : null}

              <AppText variant="hand" tone="ink" style={styles.paragraph}>
                {savings > 0 ? (
                  <>
                    What stayed behind:{' '}
                    <Amount>{format(savings)}</Amount>.{' '}
                  </>
                ) : savings < 0 ? (
                  <>
                    The month ended <Amount>{format(-savings)}</Amount> short —
                    money out ran ahead of money in.{' '}
                  </>
                ) : (
                  <>
                    The month balanced exactly: nothing left over, nothing
                    missing.{' '}
                  </>
                )}
                {previousHasEntries ? (
                  delta > 0 ? (
                    previousSavings >= 0 ? (
                      <>
                        That is <Amount>{format(delta)}</Amount> more than last
                        month’s <Amount>{format(previousSavings)}</Amount>.
                      </>
                    ) : (
                      <>
                        That is <Amount>{format(delta)}</Amount> better than last
                        month’s <Amount>{format(-previousSavings)}</Amount>{' '}
                        shortfall.
                      </>
                    )
                  ) : delta < 0 ? (
                    previousSavings >= 0 ? (
                      <>
                        Last month left{' '}
                        <Amount>{format(previousSavings)}</Amount>, so this is{' '}
                        <Amount>{format(-delta)}</Amount> less.
                      </>
                    ) : (
                      <>
                        Last month was already{' '}
                        <Amount>{format(-previousSavings)}</Amount> short; this
                        month is <Amount>{format(-delta)}</Amount> further behind.
                      </>
                    )
                  ) : (
                    <>That is exactly what last month left.</>
                  )
                ) : previousEmpty ? (
                  <>
                    Last month’s page was empty, so there is no comparison to
                    make.
                  </>
                ) : previousUnavailable ? (
                  <>
                    {isOnline
                      ? 'Last month’s page could not be found just now.'
                      : 'Last month’s page is not saved on this phone, so I cannot compare while offline.'}
                  </>
                ) : previousLoading ? (
                  <>I am still looking for last month’s page.</>
                ) : (
                  <>
                    Last month’s page is not saved on this phone yet, so I cannot
                    compare.
                  </>
                )}
              </AppText>

              <AppText variant="hand" tone="ink" style={styles.paragraph}>
                {letter.summary.expenseMinor === 0
                  ? 'A quiet, generous page. May the next one be just as gentle.'
                  : savings > 0
                    ? `A little stayed in the jar. Carry it gently into ${nextMonthTitle}.`
                    : savings < 0
                      ? `The jar came up short. Be kind to yourself and begin ${nextMonthTitle} with a clean page.`
                      : 'The month closed exactly even — a rare, tidy page.'}
              </AppText>

              <View style={{ alignItems: 'flex-end', marginTop: spacing.sm }}>
                <AppText variant="hand" tone="muted" style={{ fontSize: 19 }}>
                  Yours in ink,
                </AppText>
                <AppText style={styles.signature}>Pennywise</AppText>
                <AppText variant="caption" tone="faint">
                  sealed on {today}
                </AppText>
              </View>
            </PaperCard>

            <PaperCard
              tape="sage"
              tapePosition="top-right"
              tapeLabel="the figures"
              style={{ padding: spacing.xl, gap: spacing.md }}
            >
              <SectionHeader
                title="The figures, plainly"
                caption="the same month, without the handwriting"
                icon="receipt"
                iconTone="sage"
              />

              <FigureRow
                label="Money in"
                value={format(letter.summary.incomeMinor)}
              />
              <DashedRule />
              <FigureRow
                label="Money out"
                value={format(letter.summary.expenseMinor)}
              />
              <DashedRule />
              <FigureRow
                label="Top category"
                value={
                  top
                    ? `${top.category} · ${format(top.amountMinor)}`
                    : 'No expenses this month'
                }
                detail={
                  top
                    ? `${Math.round(top.share * 100)}% of the month’s spending`
                    : undefined
                }
              />
              <DashedRule />
              <FigureRow
                label="Biggest page"
                value={
                  biggest
                    ? `${biggestLabel} · ${format(biggest.amountMinor)}`
                    : 'No expenses this month'
                }
                detail={
                  biggest ? formatShortDate(biggest.entry.date) : undefined
                }
              />
              <DashedRule />
              <FigureRow
                label="Left over"
                value={format(savings)}
                detail={savingsDetail}
              />

              <AppText variant="caption" tone="faint">
                Savings here means income minus expenses for {monthTitle}. Your
                Vault is counted separately.
              </AppText>
            </PaperCard>
          </>
        )}

        <AppText
          variant="handSmall"
          tone="faint"
          align="center"
          style={{ marginTop: spacing.sm }}
        >
          {isOnline
            ? 'written on this phone from your own numbers · no AI, no connection needed'
            : 'written on this phone from your saved pages · no AI, no connection needed'}
        </AppText>
      </ScrollView>
    </SafeAreaView>
  )
}

function Amount({ children }: { children: React.ReactNode }) {
  return <Text style={styles.amount}>{children}</Text>
}

function FigureRow({
  label,
  value,
  detail,
}: {
  label: string
  value: string
  detail?: string
}) {
  return (
    <View style={{ gap: 2 }}>
      <AppText variant="label">{label}</AppText>
      <AppText
        variant="bodySmall"
        style={{ fontFamily: fonts.bodySemi, color: colors.ink }}
      >
        {value}
      </AppText>
      {detail ? <AppText variant="caption">{detail}</AppText> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  paragraph: {
    fontSize: 21,
    lineHeight: 29,
    color: colors.ink,
  },
  salutation: {
    fontFamily: fonts.handBold,
    fontSize: 28,
    lineHeight: 33,
    color: colors.ink,
  },
  signature: {
    fontFamily: fonts.handBold,
    fontSize: 34,
    lineHeight: 38,
    color: colors.burgundy,
  },
  amount: {
    fontFamily: fonts.bodySemi,
    fontSize: 15.5,
    color: colors.burgundyDeep,
    fontVariant: ['tabular-nums'],
  },
  category: {
    fontFamily: fonts.handBold,
    fontSize: 22,
    color: colors.burgundy,
  },
  rule: {
    borderTopWidth: 1,
    borderTopColor: colors.rule,
    borderStyle: 'dashed',
  },
})
