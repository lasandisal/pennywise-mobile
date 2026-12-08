/**
 * Activity — the ledger's history of events.
 * Mirrors the web app's ActivityPage using FlatList and TanStack Query.
 */

import { useMemo } from 'react'
import {
  FlatList,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useQuery } from '@tanstack/react-query'

import { api } from '@/api/client'
import { useAuth } from '@/context/AuthContext'
import { useConnectionStatus } from '@/hooks/useConnectionStatus'
import { EmptyState, PaperCard, StickyNote } from '@/components'
import { colors, fonts, spacing } from '@/theme/native'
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

/** Color rules follow financial best practice: rust only means money going out,
 * sage only means money coming in, and dusty/ink is neutral metadata.
 * Never colour every amount the same — colour is the signal for direction. */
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

const ACTIVITY_ICON: Record<ActivityEvent['type'], string> = {
  income: '+',
  expense: '−',
  vault_deposit: '+',
  vault_withdrawal: '−',
  vault_value_update: '',
  transaction_edited: '',
  transaction_deleted: '',
  transaction_restored: '',
  holding_created: '+',
  holding_edited: '',
  holding_deleted: '',
}

const TONE_COLOR: Record<'sage' | 'rust' | 'dusty', string> = {
  sage: colors.sageText,
  rust: colors.rustText,
  dusty: colors.dustyText,
}

export default function ActivityScreen() {
  const { user } = useAuth()
  const { isBannerVisible } = useConnectionStatus()

  const {
    data,
    isLoading,
    isRefetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ['activity'],
    queryFn: () => api.activity({ page: 1, limit: 50 }),
    enabled: !!user,
  })

  const events: ActivityEvent[] = useMemo(
    () => {
      const seenTransactionCreations = new Set<string>()
      return [...(data?.items ?? [])]
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() ||
            new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime(),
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
    },
    [data],
  )

  return (
    <SafeAreaView edges={isBannerVisible ? [] : ['top']} style={{ flex: 1, backgroundColor: colors.parchment }}>
      {isLoading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.systemHand, fontSize: 20, color: colors.inkSoft }}>
            Reading the margin notes…
          </Text>
        </View>
      ) : (
        <FlatList
          data={events}
          keyExtractor={(item) => item._id}
          refreshing={isRefetching}
          onRefresh={() => void refetch()}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            padding: spacing.lg,
            paddingBottom: spacing.xxxl,
            gap: spacing.sm,
          }}
          ListHeaderComponent={
            <View style={{ marginBottom: spacing.sm, gap: spacing.sm }}>
              <Text
                style={{
                  fontFamily: fonts.systemDisplay,
                  fontSize: 24,
                  fontWeight: 'bold',
                  color: colors.ink,
                }}
              >
                Activity log
              </Text>
              <Text
                style={{
                  fontFamily: fonts.systemHand,
                  fontSize: 16,
                  color: colors.dustyText,
                }}
              >
                A chronological trail of every change in your ledger
              </Text>
              {error ? (
                <StickyNote label="could not load activity" tone="warn">
                  {error instanceof Error ? error.message : 'Unable to load activity.'}
                </StickyNote>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            <PaperCard style={{ padding: spacing.md }}>
              <EmptyState
                message="No activity recorded yet."
                caption="Pin or update an entry and its history will appear here."
              />
            </PaperCard>
          }
          renderItem={({ item }) => (
            <PaperCard style={{ padding: spacing.md }}>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: spacing.sm,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontFamily: fonts.systemDisplay,
                      fontSize: 16,
                      fontWeight: 'bold',
                      color: colors.ink,
                    }}
                  >
                    {LABELS[item.type] || item.type}
                  </Text>
                  <Text
                    style={{
                      fontSize: 12,
                      color: colors.inkSoft,
                      marginTop: 4,
                    }}
                  >
                    {item.description || 'Ledger event'} · {formatDateTime(item.createdAt)}
                  </Text>
                </View>
                {item.amountMinor !== undefined && item.currency ? (
                  <Text
                    style={{
                      fontFamily: fonts.systemBody,
                      fontSize: 15,
                      fontWeight: 'bold',
                      color: TONE_COLOR[ACTIVITY_TONE[item.type]],
                    }}
                  >
                    {ACTIVITY_ICON[item.type]} {formatMinorAs(item.amountMinor, toCurrencyCode(item.currency))}
                  </Text>
                ) : null}
              </View>
            </PaperCard>
          )}
        />
      )}
    </SafeAreaView>
  )
}
