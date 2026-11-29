/**
 * Activity — the ledger's history of events.
 * Mirrors the web app's ActivityPage.
 */

import { useEffect, useState, Fragment } from 'react'
import {
  ScrollView,
  View,
  Text,
  StatusBar,
  FlatList,
} from 'react-native'

import { StickyNote } from '@/components'
import { colors, fonts, spacing } from '@/theme/native'

type ActivityEvent = {
  _id: string
  type: string
  amountMinor?: number
  currency?: string
  description?: string
  occurredAt: string
}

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
  const [events, setEvents] = useState<ActivityEvent[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Placeholder: wire to api.listActivity once the backend client is connected.
  // Intentionally no effect — setLoading(false) is the initial state.

  if (loading) {
    return (
      <Fragment>
        <StatusBar barStyle="auto" />
        <View style={{ flex: 1, backgroundColor: colors.parchment, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.systemHand, fontSize: 20, color: colors.inkSoft }}>
            Reading the history…
          </Text>
        </View>
      </Fragment>
    )
  }

  return (
    <Fragment>
      <StatusBar barStyle="auto" />
      <ScrollView
      style={{ flex: 1, backgroundColor: colors.parchment }}
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
    >
      {error ? (
        <StickyNote label="activity could not be read" tone="warn">
          {error}
        </StickyNote>
      ) : null}

      {events.length === 0 ? (
        <Text style={{
          fontFamily: fonts.systemHand,
          fontSize: 20,
          color: colors.inkSoft,
          textAlign: 'center',
          marginTop: 40,
        }}>
          No activity recorded yet.
        </Text>
      ) : (
        <FlatList
          data={events}
          renderItem={({ item }) => (
            <View style={{
              borderBottomWidth: 1,
              borderColor: `${colors.ink}15`,
              borderStyle: 'dashed',
              paddingVertical: 12,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
            }}>
              <View>
                <Text style={{
                  fontFamily: fonts.systemDisplay,
                  fontSize: 16,
                  fontWeight: 'bold',
                  color: colors.ink,
                }}>
                  {LABELS[item.type] || item.type}
                </Text>
                <Text style={{
                  fontSize: 13,
                  color: colors.inkSoft,
                  marginTop: 2,
                }}>
                  {item.description || 'No description'} · {new Date(item.occurredAt).toLocaleString()}
                </Text>
              </View>
              {item.amountMinor !== undefined && item.currency && (
                <Text style={{
                  fontFamily: fonts.systemDisplay,
                  fontSize: 16,
                  fontWeight: 'bold',
                  color: colors.rustText,
                }}>
                  {(item.amountMinor / 100).toFixed(2)} {item.currency}
                </Text>
              )}
            </View>
          )}
          keyExtractor={item => item._id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: spacing.xxl }}
        />
      )}
    </ScrollView>
    </Fragment>
  )
}
