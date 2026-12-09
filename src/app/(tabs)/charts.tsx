/**
 * Scrapbook of the Month — a visual reading of the selected month's entries.
 *
 * "Where it went", "where it came from", and how the running balance moved.
 * Every chart is paired with readable figures so colour is never the only cue.
 */

import { useMemo } from 'react'
import { RefreshControl, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useQuery } from '@tanstack/react-query'
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg'

import { api } from '@/api/client'
import { useAuth } from '@/context/AuthContext'
import { useCurrency } from '@/context/CurrencyContext'
import { useMonth } from '@/context/MonthContext'
import { useConnectionStatus } from '@/hooks/useConnectionStatus'
import {
  AppText,
  EmptyState,
  Icon,
  MonthStepper,
  PaperCard,
  Stamp,
  StickyNote,
  type IconName,
} from '@/components'
import { PageHeader, SectionHeader, DashedRule } from '@/components/SectionHeader'
import { PaperBar } from '@/components/PaperBar'
import { PaperTexture } from '@/components/PaperTexture'
import { chartPalette, colors, fonts, layout, spacing } from '@/theme/native'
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

/* ── Donut ────────────────────────────────────────────────────────── */

function Donut({
  slices,
  centerLabel,
  total,
}: {
  slices: { name: string; value: number }[]
  centerLabel: string
  total: string
}) {
  const size = 138
  const stroke = 15
  const radius = (size - stroke) / 2 - 5
  const cx = size / 2
  const cy = size / 2
  const circumference = 2 * Math.PI * radius
  const sum = slices.reduce((acc, slice) => acc + slice.value, 0)
  const starts = slices.map((_, index) =>
    slices
      .slice(0, index)
      .reduce(
        (acc, slice) => acc + (sum > 0 ? slice.value / sum : 0) * circumference,
        0,
      ),
  )

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke={colors.parchmentDeep}
          strokeWidth={stroke}
        />
        {slices.map((slice, index) => {
          const fraction = sum > 0 ? slice.value / sum : 0
          const length = Math.max(fraction * circumference - 2, 0)
          const dash = `${length} ${circumference - length}`
          return (
            <Circle
              key={slice.name}
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke={chartPalette[index % chartPalette.length]}
              strokeWidth={stroke}
              strokeDasharray={dash}
              strokeDashoffset={-starts[index]}
              transform={`rotate(-90 ${cx} ${cy})`}
              strokeLinecap="butt"
            />
          )
        })}
      </Svg>

      <View style={styles.donutCenter} pointerEvents="none">
        <Text numberOfLines={1} adjustsFontSizeToFit style={styles.donutTotal}>
          {total}
        </Text>
        <AppText variant="label" align="center" style={{ fontSize: 8.5 }}>
          {centerLabel}
        </AppText>
      </View>
    </View>
  )
}

/* ── Category card ────────────────────────────────────────────────── */

function CategoryBreakdownCard({
  title,
  caption,
  icon,
  tape,
  slices,
  currency,
  emptyMessage,
  centerLabel,
  format,
}: {
  title: string
  caption: string
  icon: IconName
  tape: 'rose' | 'sage'
  slices: { name: string; value: number }[]
  currency: ReturnType<typeof useCurrency>['display']
  emptyMessage: string
  centerLabel: string
  format: (minor: number) => string
}) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0)
  const max = Math.max(0, ...slices.map((slice) => slice.value))

  return (
    <PaperCard
      layered
      tape={tape}
      tapePosition="top-right"
      tapeLabel={tape === 'rose' ? 'spending' : 'income'}
      style={{ padding: spacing.xl, gap: spacing.md }}
    >
      <View style={{ gap: 1 }}>
        <AppText variant="label" tone={tape === 'rose' ? 'burgundy' : 'sage'}>
          {tape === 'rose' ? 'Money out' : 'Money in'}
        </AppText>
        <View style={styles.breakdownTitleRow}>
          <Icon
            name={icon}
            size={15}
            color={tape === 'rose' ? colors.burgundy : colors.sageInk}
            strokeWidth={1.7}
          />
          <AppText variant="subtitle" style={{ flexShrink: 1 }}>
            {title}
          </AppText>
        </View>
        <AppText variant="handSmall" tone="muted">
          {caption}
        </AppText>
      </View>

      {slices.length === 0 ? (
        <AppText variant="hand" align="center" tone="faint" style={{ paddingVertical: spacing.lg }}>
          {emptyMessage}
        </AppText>
      ) : (
        <>
          <View style={styles.donutRow}>
            <Donut
              slices={slices}
              centerLabel={centerLabel}
              total={format(total)}
            />
            <View style={styles.legend}>
              {slices.slice(0, 5).map((slice, index) => {
                const share = total > 0 ? Math.round((slice.value / total) * 100) : 0
                return (
                  <View key={slice.name} style={styles.legendRow}>
                    <View
                      style={[
                        styles.legendSwatch,
                        { backgroundColor: chartPalette[index % chartPalette.length] },
                      ]}
                    />
                    <View style={{ flex: 1, gap: 1 }}>
                      <View style={styles.legendTitleRow}>
                        <AppText
                          variant="bodySmall"
                          numberOfLines={1}
                          style={{
                            flex: 1,
                            fontFamily: fonts.bodySemi,
                            fontSize: 12,
                            color: colors.ink,
                          }}
                        >
                          {slice.name}
                        </AppText>
                        <AppText variant="caption" style={{ fontSize: 10.5 }}>
                          {share}%
                        </AppText>
                      </View>
                      <PaperBar
                        value={max > 0 ? slice.value / max : 0}
                        tone={tape === 'rose' ? 'burgundy' : 'sage'}
                        height={5}
                      />
                    </View>
                  </View>
                )
              })}
              {slices.length > 5 ? (
                <AppText variant="caption">
                  + {slices.length - 5} more {slices.length - 5 === 1 ? 'category' : 'categories'}
                </AppText>
              ) : null}
            </View>
          </View>

          <DashedRule />

          <View style={{ gap: spacing.sm }}>
            {slices.map((slice, index) => (
              <View key={slice.name} style={styles.sliceRow}>
                <View
                  style={[
                    styles.legendSwatch,
                    { backgroundColor: chartPalette[index % chartPalette.length] },
                  ]}
                />
                <AppText
                  variant="bodySmall"
                  numberOfLines={1}
                  style={{ flex: 1, color: colors.ink }}
                >
                  {slice.name}
                </AppText>
                <Text style={styles.sliceValue}>
                  {formatMinorAs(slice.value, currency)}
                </Text>
              </View>
            ))}
          </View>
        </>
      )}
    </PaperCard>
  )
}

/* ── Running balance chart ────────────────────────────────────────── */

function RunningBalanceChart({
  series,
  currency,
  maxAbs,
}: {
  series: { day: number; balanceMinor: number }[]
  currency: ReturnType<typeof useCurrency>['display']
  maxAbs: number
}) {
  const width = 320
  const height = 132
  const padding = 10
  const points = series.slice(-14)

  if (points.length === 0) {
    return (
      <AppText variant="hand" align="center" tone="faint" style={{ paddingVertical: spacing.lg }}>
        No running balance to draw yet.
      </AppText>
    )
  }

  const xFor = (index: number) =>
    points.length === 1
      ? width / 2
      : padding + (index * (width - padding * 2)) / (points.length - 1)
  const yFor = (value: number) =>
    height / 2 - (value / Math.max(maxAbs, 1)) * (height / 2 - padding)

  const linePoints = points.map((point, index) => ({
    x: xFor(index),
    y: yFor(point.balanceMinor),
  }))

  const linePath = linePoints
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(' ')
  const areaPath = `${linePath} L${linePoints[linePoints.length - 1].x.toFixed(1)} ${height - padding} L${linePoints[0].x.toFixed(1)} ${height - padding} Z`
  const last = points[points.length - 1]
  const lastPositive = last.balanceMinor >= 0

  return (
    <View style={styles.chartWrap}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        <Rect x="0" y="0" width={width} height={height} fill={colors.creamDeep} rx="2" />
        {[0.25, 0.5, 0.75].map((fraction) => (
          <Line
            key={fraction}
            x1={padding}
            y1={padding + fraction * (height - padding * 2)}
            x2={width - padding}
            y2={padding + fraction * (height - padding * 2)}
            stroke={colors.rule}
            strokeWidth="0.8"
            strokeDasharray="3 4"
          />
        ))}
        <Line
          x1={padding}
          y1={height / 2}
          x2={width - padding}
          y2={height / 2}
          stroke={colors.ruleStrong}
          strokeWidth="1"
          strokeDasharray="5 4"
        />
        <Path d={areaPath} fill={colors.sage} fillOpacity={0.18} />
        <Path
          d={linePath}
          fill="none"
          stroke={lastPositive ? colors.sageInk : colors.burgundy}
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <Circle
          cx={linePoints[linePoints.length - 1].x}
          cy={linePoints[linePoints.length - 1].y}
          r="3.2"
          fill={lastPositive ? colors.sageInk : colors.burgundy}
          stroke={colors.cream}
          strokeWidth="1.4"
        />
      </Svg>

      <View style={styles.chartAxis}>
        <AppText variant="caption">day {points[0].day}</AppText>
        <AppText variant="handSmall" tone={lastPositive ? 'sage' : 'burgundy'}>
          {last.balanceMinor >= 0 ? '+' : '−'}
          {formatMinorAs(Math.abs(last.balanceMinor), currency)}
        </AppText>
        <AppText variant="caption">day {last.day}</AppText>
      </View>
    </View>
  )
}

/* ── Screen ───────────────────────────────────────────────────────── */

export default function ChartsScreen() {
  const { user } = useAuth()
  const { isBannerVisible } = useConnectionStatus()
  const { convert, display, format } = useCurrency()
  const { cursor } = useMonth()

  const { from, to } = useMemo(() => {
    const bounds = monthBounds(cursor.year, cursor.month)
    return { from: toIsoDayStart(bounds.from), to: toIsoDayEnd(bounds.to) }
  }, [cursor.year, cursor.month])

  const { data, isLoading, isRefetching, error, refetch } = useQuery({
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

  const expenseSlices = useMemo(() => groupExpensesByCategory(converted), [converted])
  const incomeSlices = useMemo(() => groupIncomeByCategory(converted), [converted])
  const balanceSeries = useMemo(() => dailyBalanceSeries(converted), [converted])
  const maxAbsBalance = useMemo(
    () => Math.max(1, ...balanceSeries.map((point) => Math.abs(point.balanceMinor))),
    [balanceSeries],
  )

  const totals = useMemo(() => {
    let income = 0
    let expense = 0
    for (const entry of converted) {
      if (entry.type === 'income') income += entry.amountMinor
      else expense += entry.amountMinor
    }
    return { income, expense, net: income - expense }
  }, [converted])

  const maxTotal = Math.max(totals.income, totals.expense, 1)
  const monthTitle = formatMonthTitle(cursor.year, cursor.month)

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
            onRefresh={() => void refetch()}
            tintColor={colors.burgundy}
            colors={[colors.burgundy]}
          />
        }
      >
        <PageHeader
          eyebrow="Charts & tallies"
          title="Scrapbook of the Month"
          subtitle={`${monthTitle}, read in ${display}`}
          icon="chart"
          right={<Stamp tone="gold">{display}</Stamp>}
        />

        <MonthStepper subtitle="the same month as your ledger" />

        {error ? (
          <StickyNote label="charts would not open" tone="warn">
            {error instanceof Error ? error.message : 'Unable to load this month.'}
          </StickyNote>
        ) : null}

        {isLoading ? (
          <PaperCard>
            <AppText variant="hand" align="center">
              gathering this month&apos;s figures…
            </AppText>
          </PaperCard>
        ) : converted.length === 0 ? (
          <PaperCard style={{ padding: spacing.sm }}>
            <EmptyState
              message={`Nothing pinned in ${monthTitle}.`}
              caption="Flip back to another month above, or tap Today to add an entry."
            />
          </PaperCard>
        ) : (
          <View style={{ gap: layout.cardGap }}>
            <PaperCard style={{ padding: spacing.xl, gap: spacing.md }}>
              <SectionHeader
                title="The month in three lines"
                caption={monthTitle}
                icon="book"
                iconTone="gold"
              />
              <View style={styles.summaryRow}>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="label" tone="sage">
                    In
                  </AppText>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.summaryValue, { color: colors.income }]}>
                    {format(totals.income)}
                  </Text>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="label" tone="burgundy">
                    Out
                  </AppText>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.summaryValue, { color: colors.expense }]}>
                    {format(totals.expense)}
                  </Text>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="label" tone="coffee">
                    Net
                  </AppText>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={[
                      styles.summaryValue,
                      { color: totals.net < 0 ? colors.expense : colors.income },
                    ]}
                  >
                    {format(totals.net)}
                  </Text>
                </View>
              </View>

              <View style={{ gap: 6 }}>
                <PaperBar value={totals.income / maxTotal} tone="sage" height={7} />
                <PaperBar value={totals.expense / maxTotal} tone="burgundy" height={7} />
              </View>
              <AppText variant="handSmall" tone="muted" align="center">
                {totals.net < 0
                  ? 'more went out than came in this month'
                  : 'a little was kept back this month'}
              </AppText>
            </PaperCard>

            <CategoryBreakdownCard
              title="Where it went"
              caption="spending by category"
              icon="pie"
              tape="rose"
              slices={expenseSlices}
              currency={display}
              emptyMessage="No expenses pinned this month"
              centerLabel="total out"
              format={format}
            />

            <CategoryBreakdownCard
              title="Where it came from"
              caption="income by category"
              icon="coin"
              tape="sage"
              slices={incomeSlices}
              currency={display}
              emptyMessage="No income pinned this month"
              centerLabel="total in"
              format={format}
            />

            <PaperCard
              style={{ padding: spacing.xl, gap: spacing.md }}
              tape="gold"
              tapePosition="top-right"
              tapeLabel="daily"
            >
              <SectionHeader
                title="How the month ran"
                caption="running balance across the latest active days"
                icon="trend"
                iconTone="sage"
              />
              <RunningBalanceChart
                series={balanceSeries}
                currency={display}
                maxAbs={maxAbsBalance}
              />
              <AppText variant="caption" align="center">
                The dotted line is zero. Above it, the month is in the black.
              </AppText>
            </PaperCard>

            <AppText variant="handSmall" tone="faint" align="center">
              ~ a month is easier to read when it is drawn ~
            </AppText>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = {
  breakdownTitleRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 7,
  },
  donutRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: spacing.lg,
  },
  donutCenter: {
    position: 'absolute' as const,
    width: 92,
    alignItems: 'center' as const,
    gap: 1,
  },
  donutTotal: {
    fontFamily: fonts.bodyBold,
    fontSize: 16,
    lineHeight: 20,
    color: colors.ink,
    letterSpacing: -0.3,
    textAlign: 'center' as const,
  },
  legend: {
    flex: 1,
    gap: spacing.sm,
  },
  legendRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: spacing.sm,
  },
  legendSwatch: {
    width: 8,
    height: 8,
    borderRadius: 2,
  },
  legendTitleRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: spacing.xs,
    marginBottom: 2,
  },
  sliceRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: spacing.sm,
  },
  sliceValue: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: colors.inkSoft,
    fontVariant: ['tabular-nums' as const],
  },
  chartWrap: {
    gap: spacing.sm,
  },
  chartAxis: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  summaryRow: {
    flexDirection: 'row' as const,
    gap: spacing.md,
  },
  summaryValue: {
    fontFamily: fonts.bodyBold,
    fontSize: 17,
    lineHeight: 22,
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums' as const],
  },
}
