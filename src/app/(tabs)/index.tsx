/**
 * Dashboard — "the month at a glance".
 *
 * Shows the balance, income, expense, vault total, and recent entries. Uses
 * react-hook-form-free read-only display with TanStack Query ready to be wired
 * to the backend once the API client is connected.
 */

import { useMemo, Fragment } from 'react'
import {
  ScrollView,
  View,
  Text,
  StatusBar,
  FlatList,
  TouchableOpacity,
  type ListRenderItem,
} from 'react-native'
import { useRouter } from 'expo-router'

import { useCurrency } from '@/context/CurrencyContext'
import { PaperCard, InkButton, Stamp, EmptyState, StickyNote } from '@/components'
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

type DashboardProps = {
  entries: Transaction[]
  loading: boolean
}

export default function DashboardScreen({ entries, loading }: DashboardProps) {
  const router = useRouter()
  const { money, format } = useCurrency()

  const recent = useMemo(
    () =>
      [...entries]
        .sort(
          (a, b) =>
            new Date(b.date).getTime() - new Date(a.date).getTime(),
        )
        .slice(0, 5),
    [entries],
  )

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

  const renderItem: ListRenderItem<RecentEntry> = ({ item }) => {
    const isIncome = item.type === 'income'
    return (
      <PaperCard
        tilt={(item._id.charCodeAt(0) % 3) - 1}
        style={{ padding: spacing.md, marginBottom: spacing.sm }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View>
            <Stamp tone={isIncome ? 'sage' : 'rust'}>{item.category}</Stamp>
            <Text style={{
              marginTop: 4,
              fontSize: 13,
              color: colors.inkSoft,
            }}>
              {item.description || item.type}
            </Text>
            <Text style={{
              marginTop: 2,
              fontSize: 11,
              color: `${colors.inkSoft}b3`,
            }}>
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
    <Fragment>
      <StatusBar barStyle="auto" />
      <ScrollView
      style={{ flex: 1, backgroundColor: colors.parchment }}
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
    >
      <View style={{ gap: spacing.sm }}>
        <Text style={{
          fontFamily: fonts.systemHand,
          fontSize: 18,
          color: colors.dustyText,
        }}>
          The month at a glance
        </Text>
        <Text style={{
          fontFamily: fonts.systemBody,
          fontSize: 34,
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

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
        <FigureCard
          label="Left over"
          value={format(balanceMinor)}
          tone={isNegative ? 'rust' : 'sage'}
          tape="sage"
          icon={isNegative ? '↓' : '↑'}
          direction={isNegative ? 'Spent more than came in' : 'Kept back this month'}
          tilt={-0.5}
        />
        <FigureCard
          label="Money in"
          value={format(incomeMinor)}
          tone="sage"
          tape="mustard"
          icon="↑"
          direction="Income pinned this month"
          tilt={0.7}
        />
        <FigureCard
          label="Money out"
          value={format(expenseMinor)}
          tone="rust"
          tape="rust"
          icon="↓"
          direction="Expenses pinned this month"
          tilt={-0.8}
        />
      </View>

      <View style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{
            fontFamily: fonts.systemDisplay,
            fontSize: 20,
            fontWeight: 'bold',
            color: colors.ink,
          }}>
            Recently pinned
          </Text>
          <InkButton onPress={() => router.push('/transactions')}>
            Open the ledger →
          </InkButton>
        </View>

        {loading ? (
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
          <FlatList
            data={recent}
            renderItem={renderItem}
            keyExtractor={item => item._id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: spacing.lg }}
            ListEmptyComponent={undefined}
          />
        )}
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
    </ScrollView>
    </Fragment>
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
  const toneColor = tone === 'rust' ? colors.rustText : tone === 'sage' ? colors.sageText : '#8a6420'

  return (
    <PaperCard
      tilt={tilt}
      tape={tape}
      tapePosition="top-right"
      tapeLabel={label.toLowerCase()}
      style={{ flex: 1, minWidth: 150, padding: spacing.md }}
    >
      <Text style={{
        fontFamily: fonts.systemHand,
        fontSize: 16,
        color: colors.dustyText,
      }}>
        {label}
      </Text>
      <Text style={{
        fontFamily: fonts.systemBody,
        fontSize: 24,
        fontWeight: 'bold',
        color: toneColor,
        marginTop: 4,
      }}>
        {value}
      </Text>
      <View style={{ marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Text style={{ fontSize: 14, color: colors.inkSoft }}>{icon}</Text>
        <Text style={{
          fontSize: 11,
          color: colors.inkSoft,
        }}>
          {direction}
        </Text>
      </View>
    </PaperCard>
  )
}
