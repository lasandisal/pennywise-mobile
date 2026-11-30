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
import type { Investment, Sticker, Transaction } from '../types'
import { summariseConverted } from '../utils/stats'
import { formatMonthTitle, formatShortDate } from '../utils/formatDate'
import { EmptyState, InkButton, PaperCard, ScrapbookSticker, Stamp } from './ui'
import { colors, fonts, spacing } from '../theme/native'

interface DashboardProps {
  cursor: { year: number; month: number }
  entries: Transaction[]
  holdings: Investment[]
  stickers: Sticker[]
  loading: boolean
  onGoToLedger: () => void
  onGoToVault: () => void
}

const STICKER_TONE: Record<string, 'sage' | 'rust' | 'dusty' | 'mustard'> = {
  first_pin: 'dusty',
  ten_entries: 'mustard',
  seven_day_streak: 'sage',
  thirty_day_streak: 'rust',
  first_holding: 'sage',
  savings_pot: 'mustard',
}

interface FigureCardProps {
  label: string
  value: string
  tone: 'rust' | 'sage' | 'mustard'
  tape: 'mustard' | 'dusty' | 'sage' | 'rust'
  icon: string
  tilt: number
  direction: string
}

function FigureCard({ label, value, tone, tape, icon, tilt, direction }: FigureCardProps) {
  const toneColor =
    tone === 'rust' ? colors.rustText : tone === 'sage' ? colors.sageText : '#8a6420'

  return (
    <PaperCard
      tilt={tilt}
      tape={tape}
      tapePosition="top-right"
      tapeLabel={label.toLowerCase()}
      style={{ padding: spacing.md, minWidth: 150 }}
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
        <Text style={{ fontSize: 11, color: colors.inkSoft }}>{direction}</Text>
      </View>
    </PaperCard>
  )
}

export function Dashboard({
  cursor,
  entries,
  holdings,
  stickers,
  loading,
  onGoToLedger,
  onGoToVault,
}: DashboardProps) {
  const { convert, money, format } = useCurrency()

  const summary = useMemo(
    () => summariseConverted(entries, convert),
    [entries, convert],
  )

  const recent = useMemo(
    () =>
      [...entries]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 5),
    [entries],
  )

  const isNegative = summary.balanceMinor < 0

  const vaultCurrent = useMemo(
    () =>
      holdings.reduce(
        (total, holding) => total + convert(holding.currentMinor, holding.currency),
        0,
      ),
    [holdings, convert],
  )

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.parchment }}
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
    >
      <StatusBar barStyle="auto" />

      {/* ── balance ─────────────────────────────────────────── */}
      <PaperCard
        tilt={-0.6}
        tape="mustard"
        tapePosition="top-left"
        tapeLabel="balance"
        style={{ padding: spacing.lg }}
      >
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
          marginTop: 4,
        }}>
          {format(summary.balanceMinor)}
        </Text>

        <Text style={{
          marginTop: 4,
          fontSize: 13,
          color: colors.inkSoft,
        }}>
          {isNegative
            ? '↓ spent more than came in this month'
            : '↑ left over this month'}
          {' · '}
          {summary.entryCount} {summary.entryCount === 1 ? 'entry' : 'entries'} in{' '}
          {formatMonthTitle(cursor.year, cursor.month)}
        </Text>

        <View style={{
          marginTop: spacing.lg,
          borderTopWidth: 1,
          borderColor: `${colors.ink}35`,
          borderStyle: 'dashed',
          paddingTop: spacing.lg,
        }} />

        <View style={{
          marginTop: spacing.lg,
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: spacing.md,
        }}>
          <FigureCard
            label="Left over"
            value={format(summary.balanceMinor)}
            tone={isNegative ? 'rust' : 'sage'}
            tape="sage"
            icon={isNegative ? '↓' : '↑'}
            direction={isNegative ? 'spent more than came in' : 'kept back this month'}
            tilt={-0.5}
          />
          <FigureCard
            label="Money in"
            value={format(summary.incomeMinor)}
            tone="sage"
            tape="mustard"
            icon="↑"
            direction="income pinned this month"
            tilt={0.7}
          />
          <FigureCard
            label="Money out"
            value={format(summary.expenseMinor)}
            tone="rust"
            tape="rust"
            icon="↓"
            direction="expenses pinned this month"
            tilt={-0.8}
          />
          <FigureCard
            label="The vault"
            value={format(vaultCurrent)}
            tone="sage"
            tape="dusty"
            icon="❧"
            direction="pressed into holdings"
            tilt={0.4}
          />
        </View>
      </PaperCard>

      {/* ── stamps ─────────────────────────────────────────── */}
      {stickers.length > 0 ? (
        <PaperCard
          tilt={0.3}
          tape="mustard"
          tapePosition="top-right"
          tapeLabel="stamps"
          style={{ padding: spacing.lg }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: spacing.sm }}>
            <Text style={{
              fontFamily: fonts.systemDisplay,
              fontSize: 20,
              fontWeight: 'bold',
              color: colors.ink,
            }}>
              Scrapbook stamps
            </Text>
            <InkButton onPress={onGoToVault}>
              Open the vault →
            </InkButton>
          </View>

          <Text style={{
            marginTop: 4,
            fontSize: 13,
            color: colors.inkSoft,
          }}>
            Earned stamps sit bold on the page; the rest wait as faint outlines
          </Text>

          <View style={{ marginTop: spacing.lg, flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {stickers.map((sticker, index) => (
              <View
                key={sticker.id}
                style={{ transform: [{ rotate: `${(index % 5) - 2}deg` }] }}
              >
                <ScrapbookSticker
                  title={sticker.title}
                  hint={sticker.hint}
                  earned={sticker.earned}
                  tone={
                    (STICKER_TONE[sticker.id] as 'sage' | 'rust' | 'dusty' | 'mustard') ??
                    'dusty'
                  }
                />
              </View>
            ))}
          </View>
        </PaperCard>
      ) : null}

      {/* ── recent entries ──────────────────────────────────── */}
      <View style={{ marginTop: spacing.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: spacing.sm }}>
          <Text style={{
            fontFamily: fonts.systemDisplay,
            fontSize: 20,
            fontWeight: 'bold',
            color: colors.ink,
          }}>
            Recently pinned
          </Text>
          <InkButton onPress={onGoToLedger}>
            Open the ledger →
          </InkButton>
        </View>

        {loading ? (
          <View style={{ marginTop: spacing.lg, padding: spacing.xxl, alignItems: 'center' }}>
            <Text style={{
              fontFamily: fonts.systemHand,
              fontSize: 20,
              color: `${colors.inkSoft}b3`,
            }}>
              Turning the page…
            </Text>
          </View>
        ) : recent.length === 0 ? (
          <PaperCard tilt={0.4} style={{ padding: spacing.md, marginTop: spacing.lg }}>
            <EmptyState
              message="Nothing pinned yet. Your first page is waiting."
              caption="Pin an entry from the margin and it will appear here."
            />
          </PaperCard>
        ) : (
          <FlatList
            data={recent}
            renderItem={({ item }) => {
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
                        {formatShortDate(item.date)}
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
            }}
            keyExtractor={item => item._id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: spacing.xxl }}
          />
        )}
      </View>
    </ScrollView>
  )
}
