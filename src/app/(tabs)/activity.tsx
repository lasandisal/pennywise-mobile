/**
 * Activity — the journal's margin notes: a chronological trail of every change.
 */

import { useMemo } from 'react'
import { FlatList, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useQuery } from '@tanstack/react-query'

import { api } from '@/api/client'
import { useAuth } from '@/context/AuthContext'
import { useConnectionStatus } from '@/hooks/useConnectionStatus'
import { AppText, EmptyState, PaperCard, Stamp, StickyNote } from '@/components'
import { PageHeader } from '@/components/SectionHeader'
import { Icon, type IconName } from '@/components/Icons'
import { PaperTexture } from '@/components/PaperTexture'
import { colors, fonts, layout, spacing } from '@/theme/native'
import { formatDateTime } from '@/utils/formatDate'
import { formatMinorAs, toCurrencyCode } from '@/utils/money'
import type { ActivityEvent } from '@/types'

const LABELS: Record<string, string> = {
  income: 'Income recorded',
  expense: 'Expense recorded',
  vault_deposit: 'Vault deposit',
  vault_withdrawal: 'Vault withdrawal',
  vault_value_update: 'Vault value updated',
  transaction_edited: 'Transaction edited',
  transaction_deleted: 'Transaction archived',
  transaction_restored: 'Transaction restored',
  holding_created: 'Holding created',
  holding_edited: 'Holding edited',
  holding_deleted: 'Holding archived',
}

/** Colour is a signal for direction, never decoration. */
const ACTIVITY_TONE: Record<ActivityEvent['type'], 'sage' | 'rust' | 'dusty'> = {
  income: 'sage',
  expense: 'rust',
  vault_deposit: 'sage',
  vault_withdrawal: 'rust',
  vault_value_update: 'dusty',
  transaction_edited: 'dusty',
  transaction_deleted: 'rust',
  transaction_restored: 'dusty',
  holding_created: 'sage',
  holding_edited: 'dusty',
  holding_deleted: 'rust',
}

const ACTIVITY_ICON: Record<ActivityEvent['type'], IconName> = {
  income: 'income',
  expense: 'expense',
  vault_deposit: 'vault',
  vault_withdrawal: 'vault',
  vault_value_update: 'chart',
  transaction_edited: 'pen',
  transaction_deleted: 'archive',
  transaction_restored: 'restore',
  holding_created: 'vault',
  holding_edited: 'pen',
  holding_deleted: 'archive',
}

const TONE_COLOR: Record<'sage' | 'rust' | 'dusty', string> = {
  sage: colors.income,
  rust: colors.expense,
  dusty: colors.coffee,
}

function dayLabel(iso: string): string {
  const date = new Date(iso)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)

  if (date.toDateString() === today.toDateString()) return 'Today'
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday'

  return date.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: date.getFullYear() === today.getFullYear() ? undefined : 'numeric',
  })
}

export default function ActivityScreen() {
  const { user } = useAuth()
  const { isBannerVisible } = useConnectionStatus()

  const { data, isLoading, isRefetching, error, refetch } = useQuery({
    queryKey: ['activity'],
    queryFn: () => api.activity({ page: 1, limit: 50 }),
    enabled: !!user,
  })

  const groups = useMemo(() => {
    const seenTransactionCreations = new Set<string>()
    const events = [...(data?.items ?? [])]
      // The API orders events by when they happened in the ledger (occurredAt),
      // which is the entry's date for a backdated entry and the action time for
      // edits/archives. Keep that order so the day headings stay chronological.
      .sort(
        (a, b) =>
          new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime() ||
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
      .filter((event) => {
        if (
          (event.type !== 'income' && event.type !== 'expense') ||
          !event.transactionId
        ) {
          return true
        }
        if (seenTransactionCreations.has(event.transactionId)) return false
        seenTransactionCreations.add(event.transactionId)
        return true
      })

    const map = new Map<string, ActivityEvent[]>()
    for (const event of events) {
      const key = dayLabel(event.occurredAt)
      const list = map.get(key) ?? []
      list.push(event)
      map.set(key, list)
    }
    return Array.from(map, ([label, items]) => ({ label, items }))
  }, [data])

  return (
    <SafeAreaView
      edges={isBannerVisible ? [] : ['top']}
      style={{ flex: 1, backgroundColor: colors.parchment }}
    >
      <PaperTexture />

      {isLoading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <PaperCard>
            <AppText variant="hand" align="center">
              reading the margin notes…
            </AppText>
          </PaperCard>
        </View>
      ) : (
        <FlatList
          data={groups}
          keyExtractor={(group) => group.label}
          refreshing={isRefetching}
          onRefresh={() => void refetch()}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            ...layout.contentWidth,
            padding: layout.screenPadding,
            paddingBottom: layout.bottomInset,
            gap: layout.cardGap,
          }}
          ListHeaderComponent={
            <View style={{ gap: spacing.lg, marginBottom: spacing.xs }}>
              <PageHeader
                eyebrow="The daybook"
                title="Margin Notes"
                icon="note"
                subtitle="a chronological trail of every change"
                right={<Stamp tone="coffee">history</Stamp>}
              />

              {error ? (
                <StickyNote label="activity would not open" tone="warn">
                  {error instanceof Error ? error.message : 'Unable to load activity.'}
                </StickyNote>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            <PaperCard style={{ padding: spacing.sm }}>
              <EmptyState
                message="No activity recorded yet."
                caption="Pin or update an entry and its history will appear here."
              />
            </PaperCard>
          }
          renderItem={({ item: group }) => (
            <PaperCard style={{ padding: spacing.lg, gap: spacing.sm }}>
              <View style={styles.dayHeading}>
                <AppText variant="label" tone="coffee">
                  {group.label}
                </AppText>
                <View style={styles.headingRule} />
                <AppText variant="caption">
                  {group.items.length} {group.items.length === 1 ? 'note' : 'notes'}
                </AppText>
              </View>

              {group.items.map((event, index) => {
                const tone = ACTIVITY_TONE[event.type]
                const toneColor = TONE_COLOR[tone]
                return (
                  <View key={event._id} style={styles.eventRow}>
                    <View style={styles.rail}>
                      {index < group.items.length - 1 ? <View style={styles.railLine} /> : null}
                      <View style={[styles.railDot, { borderColor: toneColor }]}>
                        <Icon
                          name={ACTIVITY_ICON[event.type]}
                          size={11}
                          color={toneColor}
                          strokeWidth={1.8}
                        />
                      </View>
                    </View>

                    <View style={styles.eventBody}>
                      <View style={styles.eventTitleRow}>
                        <AppText
                          variant="bodySmall"
                          numberOfLines={1}
                          style={{
                            flex: 1,
                            fontFamily: fonts.bodySemi,
                            fontSize: 12.5,
                            color: colors.ink,
                          }}
                        >
                          {LABELS[event.type] || event.type}
                        </AppText>
                        {event.amountMinor !== undefined && event.currency ? (
                          <Text style={[styles.eventAmount, { color: toneColor }]}>
                            {event.type === 'expense' || event.type === 'vault_withdrawal'
                              ? '−'
                              : event.type === 'income' || event.type === 'vault_deposit'
                                ? '+'
                                : ''}
                            {formatMinorAs(
                              event.amountMinor,
                              toCurrencyCode(event.currency),
                            )}
                          </Text>
                        ) : null}
                      </View>
                      <AppText variant="caption" numberOfLines={2}>
                        {event.description || 'Ledger event'}
                      </AppText>
                      <AppText variant="caption" tone="faint" style={{ fontSize: 10.5 }}>
                        {formatDateTime(event.occurredAt)}
                      </AppText>
                    </View>
                  </View>
                )
              })}
            </PaperCard>
          )}
          ListFooterComponent={
            groups.length > 0 ? (
              <AppText variant="handSmall" tone="faint" align="center">
                ~ every small change, noted in the margin ~
              </AppText>
            ) : undefined
          }
        />
      )}
    </SafeAreaView>
  )
}

const styles = {
  dayHeading: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: spacing.sm,
    marginBottom: spacing.xxs,
  },
  headingRule: {
    flex: 1,
    height: 1,
    borderBottomWidth: 1,
    borderStyle: 'dashed' as const,
    borderBottomColor: colors.rule,
  },
  eventRow: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
    gap: spacing.md,
  },
  rail: {
    width: 24,
    alignItems: 'center' as const,
    alignSelf: 'stretch' as const,
  },
  railLine: {
    position: 'absolute' as const,
    top: 24,
    bottom: -6,
    width: 1,
    borderLeftWidth: 1,
    borderStyle: 'dashed' as const,
    borderLeftColor: colors.ruleStrong,
    opacity: 0.5,
  },
  railDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    backgroundColor: colors.cream,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginTop: 4,
  },
  eventBody: {
    flex: 1,
    gap: 1,
    paddingBottom: spacing.md,
  },
  eventTitleRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: spacing.sm,
  },
  eventAmount: {
    fontFamily: fonts.bodySemi,
    fontSize: 12.5,
    fontVariant: ['tabular-nums' as const],
  },
}
