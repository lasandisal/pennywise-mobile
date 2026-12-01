/**
 * Dashboard — "the month at a glance".
 * Entry point after login. Shows balance, figure cards, recent entries,
 * and a floating "+" button to add a new entry.
 */

import { useMemo } from 'react'
import {
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'

import { useCurrency } from '@/context/CurrencyContext'
import { PaperCard, InkButton, Stamp, EmptyState } from '@/components'
import { colors, fonts, spacing } from '@/theme/native'
import type { Transaction } from '@/types'

type RecentEntry = {
  _id: string
  type: 'income' | 'expense'
  amountMinor: number
  currency: string
  category: string
  description?: string
  date: string
}

export default function DashboardScreen() {
  const router = useRouter()
  const { money, format } = useCurrency()

  // Placeholder data — wired to TanStack Query / backend in the next step
  const entries: Transaction[] = []

  const incomeMinor = entries.reduce(
    (acc, e) => (e.type === 'income' ? acc + e.amountMinor : acc),
    0,
  )
  const expenseMinor = entries.reduce(
    (acc, e) => (e.type === 'expense' ? acc + e.amountMinor : acc),
    0,
  )
  const balanceMinor = incomeMinor - expenseMinor
  const isNegative = balanceMinor < 0

  const renderItem = ({ item }: { item: RecentEntry }) => {
    const isIncome = item.type === 'income'
    return (
      <PaperCard
        tilt={(item._id.charCodeAt(0) % 3) - 1}
        style={{ padding: spacing.md, marginBottom: spacing.sm }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View>
            <Stamp tone={isIncome ? 'sage' : 'rust'}>{item.category}</Stamp>
            <Text style={{ marginTop: 4, fontSize: 13, color: colors.inkSoft }}>
              {item.description || item.type}
            </Text>
            <Text style={{ marginTop: 2, fontSize: 11, color: `${colors.inkSoft}b3` }}>
              {new Date(item.date).toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </Text>
          </View>
          <Text style={{
            fontFamily: fonts.systemBody,
            fontSize: 18,
            fontWeight: 'bold',
            color: isIncome ? colors.sageText : colors.rustText,
          }}>
            {isIncome ? '↑ ' : '↓ '}{money(item.amountMinor, item.currency)}
          </Text>
        </View>
      </PaperCard>
    )
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.parchment }}
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
    >
      <SafeAreaView>
        <StatusBar barStyle="auto" />

      {/* Header */}
      <View style={{ marginBottom: spacing.sm }}>
        <Text style={{
          fontFamily: fonts.systemHand,
          fontSize: 16,
          color: colors.dustyText,
        }}>
          The month at a glance
        </Text>
        <Text style={{
          fontFamily: fonts.systemDisplay,
          fontSize: 40,
          fontWeight: '900',
          color: isNegative ? colors.rustText : colors.sageText,
        }}>
          {format(balanceMinor)}
        </Text>
        <Text style={{
          fontSize: 13,
          color: colors.inkSoft,
        }}>
          {isNegative
            ? 'Spent more than came in this month'
            : 'Left over this month'}
          {` · ${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}`}
        </Text>
      </View>

      {/* Figure cards — 4 across like the web */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
        <FigureCard
          label="Left over"
          value={format(balanceMinor)}
          tone={isNegative ? 'rust' : 'sage'}
          tape="sage"
          tapeLabel="left over"
          icon={isNegative ? '↓' : '↑'}
          direction={isNegative ? 'Spent more than came in' : 'Kept back this month'}
          tilt={-0.5}
        />
        <FigureCard
          label="Money in"
          value={format(incomeMinor)}
          tone="sage"
          tape="mustard"
          tapeLabel="money in"
          icon="↑"
          direction="Income pinned this month"
          tilt={0.7}
        />
        <FigureCard
          label="Money out"
          value={format(expenseMinor)}
          tone="rust"
          tape="rust"
          tapeLabel="money out"
          icon="↓"
          direction="Expenses pinned this month"
          tilt={-0.8}
        />
        <FigureCard
          label="The vault"
          value={format(0)}
          tone="sage"
          tape="dusty"
          tapeLabel="the vault"
          icon="❧"
          direction="Pressed into holdings"
          tilt={0.4}
        />
      </View>

      {/* Recently pinned */}
      <View style={{ gap: spacing.sm, marginTop: spacing.lg }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{
            fontFamily: fonts.systemDisplay,
            fontSize: 20,
            fontWeight: 'bold',
            color: colors.ink,
          }}>
            Recently pinned
          </Text>
          <InkButton onPress={() => router.push('/new')}>
            Open the ledger →
          </InkButton>
        </View>

        <PaperCard style={{ padding: spacing.md, marginTop: spacing.lg }}>
          <EmptyState
            message="Nothing pinned yet. Your first page is waiting."
            caption="Tap + to add an entry and it will appear here."
          />
        </PaperCard>
      </View>

      <TouchableOpacity
        onPress={() => router.push('/new')}
        style={{
          position: 'absolute',
          bottom: 24,
          right: 24,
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
          zIndex: 100,
        }}
      >
        <Text style={{ color: colors.cream, fontSize: 28, fontWeight: '700' }}>
          +
        </Text>
      </TouchableOpacity>
      </SafeAreaView>
    </ScrollView>
  )
}

type FigureCardProps = {
  label: string
  value: string
  tone: 'rust' | 'sage' | 'mustard'
  tape: 'mustard' | 'dusty' | 'sage' | 'rust'
  tapeLabel: string
  icon: string
  direction: string
  tilt: number
}

function FigureCard({ label, value, tone, tape, tapeLabel, icon, direction, tilt }: FigureCardProps) {
  const toneColor = tone === 'rust' ? colors.rustText : tone === 'sage' ? colors.sageText : '#8a6420'

  return (
    <PaperCard
      tilt={tilt}
      tape={tape}
      tapePosition="top-right"
      tapeLabel={tapeLabel}
      style={{ flex: 1, minWidth: 140, padding: spacing.md }}
    >
      <Text style={{
        fontFamily: fonts.systemHand,
        fontSize: 14,
        color: colors.dustyText,
      }}>
        {label}
      </Text>
      <Text style={{
        fontFamily: fonts.systemBody,
        fontSize: 26,
        fontWeight: 'bold',
        color: toneColor,
        marginTop: 4,
      }}>
        {value}
      </Text>
      <View style={{ marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Text style={{ fontSize: 14, color: colors.inkSoft }}>{icon}</Text>
        <Text style={{ fontSize: 11, color: colors.inkSoft }}>
          {direction}
        </Text>
      </View>
    </PaperCard>
  )
}
