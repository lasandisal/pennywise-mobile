/**
 * Activity — the ledger's history of events.
 * Mirrors the web app's ActivityPage using FlatList and TanStack Query.
 */

import { useMemo } from 'react'
import {
  FlatList,
  StatusBar,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useQuery } from '@tanstack/react-query'

import { api } from '@/api/client'
import { useAuth } from '@/context/AuthContext'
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
  holding_created: 'Holding created',
  holding_edited: 'Holding edited',
  holding_deleted: 'Holding archived',
}

export default function ActivityScreen() {
  const { user } = useAuth()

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

  const events: ActivityEvent[] = useMemo(() => data?.items ?? [], [data])

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.parchment }}>
      <StatusBar barStyle="dark-content" />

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
                    {item.description || 'Ledger event'} · {formatDateTime(item.occurredAt)}
                  </Text>
                </View>
                {item.amountMinor !== undefined && item.currency ? (
                  <Text
                    style={{
                      fontFamily: fonts.systemBody,
                      fontSize: 15,
                      fontWeight: 'bold',
                      color: colors.rustText,
                    }}
                  >
                    {formatMinorAs(item.amountMinor, toCurrencyCode(item.currency))}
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
