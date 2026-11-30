import { useMemo } from 'react'
import {
  FlatList,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'

import { useCurrency } from '../context/CurrencyContext'
import type { Transaction } from '../types'
import { formatMonthTitle } from '../utils/formatDate'
import { fromMinor } from '../utils/money'
import {
  dailyBalanceSeries,
  groupExpensesByCategory,
  groupIncomeByCategory,
} from '../utils/stats'
import { EmptyState, PaperCard } from './ui'
import { colors, fonts, spacing } from '../theme/native'

/** Chart colours come from the paper palette only. */
const PALETTE = ['#B5543A', '#7C8B6A', '#D9A441', '#5B7C8D', '#9C4A32', '#456276', '#E8D9B5']

interface VisualizerProps {
  entries: Transaction[]
  loading: boolean
  year: number
  month: number
}

interface PolaroidProps {
  title: string
  caption: string
  tape: 'mustard' | 'dusty' | 'sage' | 'rust'
  children: React.ReactNode
}

/** A chart pressed into a polaroid frame, taped at the top, captioned by hand. */
function Polaroid({ title, caption, tape, children }: PolaroidProps) {
  const tapeColor = tape === 'rust' ? colors.rust : tape === 'sage' ? colors.sage : tape === 'mustard' ? colors.mustard : colors.dusty

  return (
    <PaperCard
      tape={tape}
      tapePosition="top-centre"
      tapeLabel={title}
      style={{ padding: spacing.lg, marginBottom: spacing.xl }}
    >
      <View style={{ marginBottom: spacing.md }}>{children}</View>
      <Text style={{
        fontFamily: fonts.systemHand,
        fontSize: 16,
        color: colors.dustyText,
        textAlign: 'center',
      }}>
        {caption}
      </Text>
    </PaperCard>
  )
}

/** Simple bar rendered as a view with a width proportional to the max. */
function BarItem({ value, max, color, label, index }: { value: number; max: number; color: string; label: string; index: number }) {
  const height = max > 0 ? (value / max) * 200 : 0

  return (
    <View style={{ marginBottom: spacing.sm }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
        <Text style={{ fontSize: 11, color: colors.inkSoft, fontFamily: fonts.systemBody }}>{label}</Text>
        <Text style={{ fontSize: 11, color: colors.inkSoft, fontFamily: fonts.systemBody }}>{value.toFixed(2)}</Text>
      </View>
      <View style={{ backgroundColor: '#ece0c4', borderRadius: 2, height: 8, overflow: 'hidden' }}>
        <View style={{ backgroundColor: color, height: '100%', width: `${Math.max(height, 4)}%` }} />
      </View>
    </View>
  )
}

export function Visualizer({ entries, loading, year, month }: VisualizerProps) {
  const { convert, display } = useCurrency()

  const converted = useMemo<Transaction[]>(
    () =>
      entries.map((entry) => ({
        ...entry,
        amountMinor: convert(entry.amountMinor, entry.currency),
        currency: display,
      })),
    [entries, convert, display],
  )

  const expenseSlices = useMemo(
    () =>
      groupExpensesByCategory(converted).map((slice) => ({
        ...slice,
        value: fromMinor(slice.value),
      })),
    [converted],
  )

  const incomeSlices = useMemo(
    () =>
      groupIncomeByCategory(converted).map((slice) => ({
        ...slice,
        value: fromMinor(slice.value),
      })),
    [converted],
  )

  const balanceSeries = useMemo(
    () =>
      dailyBalanceSeries(converted).map((point) => ({
        day: point.day,
        balance: fromMinor(point.balanceMinor),
      })),
    [converted],
  )

  const monthTitle = formatMonthTitle(year, month)
  const empty = !loading && converted.length === 0

  const maxExpense = Math.max(0, ...expenseSlices.map((s) => s.value))
  const maxIncome = Math.max(0, ...incomeSlices.map((s) => s.value))
  const maxBalance = Math.max(0, ...balanceSeries.map((p) => p.balance))

  if (empty) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.parchment }}
        contentContainerStyle={{ padding: spacing.lg }}
      >
        <StatusBar barStyle="auto" />
        <PaperCard tilt={0.3} style={{ padding: spacing.md }}>
          <EmptyState
            message="Nothing pinned yet. Your first page is waiting."
            caption="Once there are entries, the charts appear here pressed into polaroids."
          />
        </PaperCard>
      </ScrollView>
    )
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.parchment }}
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
    >
      <StatusBar barStyle="auto" />

      {/* ── where it went ───────────────────────────────── */}
      <Polaroid
        title="where it went"
        caption={`Spending by category — ${monthTitle}`}
        tape="rust"
      >
        {expenseSlices.length === 0 ? (
          <Text style={{ fontFamily: fonts.systemHand, fontSize: 16, color: `${colors.inkSoft}b3`, textAlign: 'center', marginTop: 40 }}>
            No expenses pinned this month
          </Text>
        ) : (
          <FlatList
            data={expenseSlices}
            renderItem={({ item, index }) => (
              <BarItem
                value={item.value}
                max={maxExpense}
                color={PALETTE[index % PALETTE.length]}
                label={item.name}
                index={index}
              />
            )}
            keyExtractor={item => item.name}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: spacing.lg }}
          />
        )}
      </Polaroid>

      {/* ── where it came from ──────────────────────────── */}
      <Polaroid
        title="where it came from"
        caption={`Income by category — ${monthTitle}`}
        tape="sage"
      >
        {incomeSlices.length === 0 ? (
          <Text style={{ fontFamily: fonts.systemHand, fontSize: 16, color: `${colors.inkSoft}b3`, textAlign: 'center', marginTop: 40 }}>
            No income pinned this month
          </Text>
        ) : (
          <FlatList
            data={incomeSlices}
            renderItem={({ item, index }) => (
              <BarItem
                value={item.value}
                max={maxIncome}
                color={PALETTE[index % PALETTE.length]}
                label={item.name}
                index={index}
              />
            )}
            keyExtractor={item => item.name}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: spacing.lg }}
          />
        )}
      </Polaroid>

      {/* ── running balance ─────────────────────────────────── */}
      <Polaroid
        title="how the month ran"
        caption="Running balance, day by day"
        tape="mustard"
      >
        <FlatList
          data={balanceSeries}
          renderItem={({ item, index }) => (
            <BarItem
              value={Math.max(0, item.balance)}
              max={maxBalance}
              color={PALETTE[index % PALETTE.length]}
              label={`Day ${item.day}`}
              index={index}
            />
          )}
          keyExtractor={item => String(item.day)}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: spacing.lg }}
        />
      </Polaroid>

      {/* ── caption list ────────────────────────────────────── */}
      <PaperCard tilt={-0.5} tape="dusty" tapePosition="top-right" tapeLabel="the tally" style={{ padding: spacing.lg }}>
        <Text style={{
          fontFamily: fonts.systemDisplay,
          fontSize: 18,
          fontWeight: 'bold',
          color: colors.ink,
        }}>
          The tally, in words
        </Text>

        <Text style={{ marginTop: 4, fontFamily: fonts.systemHand, fontSize: 16, color: colors.dustyText }}>
          Every category with its share of the month
        </Text>

        <FlatList
          data={expenseSlices}
          renderItem={({ item, index }) => {
            const total = expenseSlices.reduce((sum, item) => sum + item.value, 0)
            const share = total > 0 ? Math.round((item.value / total) * 100) : 0
            return (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm, borderBottomWidth: 1, borderColor: `${colors.ink}15`, borderStyle: 'dashed', paddingVertical: spacing.sm }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <View style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: PALETTE[index % PALETTE.length],
                  }} />
                  <Text style={{ fontSize: 13, color: colors.ink, fontFamily: fonts.systemBody }}>
                    {item.name}
                  </Text>
                </View>
                <Text style={{ fontSize: 13, color: colors.inkSoft, fontFamily: fonts.systemBody }}>
                  {display} {item.value.toFixed(2)} ({share}%)
                </Text>
              </View>
            )
          }}
          keyExtractor={item => item.name}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: spacing.lg }}
        />
      </PaperCard>
    </ScrollView>
  )
}
