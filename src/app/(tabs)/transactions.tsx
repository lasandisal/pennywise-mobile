/**
 * Ledger — every entry, with search, type/category filters, and deletion.
 * Mirrors the web app's TransactionList using FlatList and TanStack Query.
 */

import { useCallback, useMemo, useState } from 'react'
import {
  FlatList,
  Pressable,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'expo-router'

import { api } from '@/api/client'
import { useAuth } from '@/context/AuthContext'
import { useCurrency } from '@/context/CurrencyContext'
import { EmptyState, InkButton, PaperCard, Stamp, StickyNote } from '@/components'
import { colors, fonts, spacing } from '@/theme/native'
import { formatDateTime } from '@/utils/formatDate'
import { distinctCategories } from '@/utils/stats'
import type { Transaction } from '@/types'

type TypeFilter = 'all' | 'income' | 'expense'

export default function TransactionsScreen() {
  const router = useRouter()
  const { user } = useAuth()
  const { money } = useCurrency()
  const queryClient = useQueryClient()

  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [searchText, setSearchText] = useState('')
  const [pendingDelete, setPendingDelete] = useState<Transaction | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const {
    data,
    isLoading,
    isRefetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ['transactions', 'all'],
    queryFn: () => api.transactions({ limit: 100 }),
    enabled: !!user,
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteTransaction(id),
    onSuccess: () => {
      setPendingDelete(null)
      setDeleteError(null)
      void queryClient.invalidateQueries({ queryKey: ['transactions'] })
      void queryClient.invalidateQueries({ queryKey: ['activity'] })
    },
    onError: (caught) => {
      setDeleteError(
        caught instanceof Error ? caught.message : 'Could not remove that entry.',
      )
    },
  })

  const entries = useMemo(() => data?.items ?? [], [data])
  const categories = useMemo(() => distinctCategories(entries), [entries])

  const visible = useMemo(
    () =>
      entries
        .filter((entry) =>
          typeFilter === 'all' ? true : entry.type === typeFilter,
        )
        .filter((entry) =>
          categoryFilter ? entry.category === categoryFilter : true,
        )
        .filter((entry) =>
          searchText.trim() === '' ||
          entry.category.toLowerCase().includes(searchText.toLowerCase()) ||
          (entry.description ?? '').toLowerCase().includes(searchText.toLowerCase()) ||
          entry.currency.toLowerCase().includes(searchText.toLowerCase()),
        )
        .sort(
          (a, b) =>
            new Date(b.date).getTime() - new Date(a.date).getTime(),
        ),
    [entries, typeFilter, categoryFilter, searchText],
  )

  const renderItem = useCallback(
    ({ item }: { item: Transaction }) => {
      const isIncome = item.type === 'income'
      const confirming = pendingDelete?._id === item._id

      return (
        <PaperCard
          tilt={(item._id.charCodeAt(item._id.length - 1) % 3) - 1}
          style={{
            padding: spacing.md,
            marginBottom: spacing.sm,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: spacing.sm,
            }}
          >
            <View style={{ flex: 1, gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <Stamp tone={isIncome ? 'sage' : 'rust'}>{item.category}</Stamp>
                <Text
                  style={{
                    fontSize: 11,
                    color: isIncome ? colors.sageText : colors.rustText,
                    fontFamily: fonts.systemBody,
                  }}
                >
                  {isIncome ? '+ Money in' : '− Money out'}
                </Text>
              </View>
              {item.description ? (
                <Text
                  style={{
                    marginTop: 2,
                    fontSize: 13,
                    color: colors.ink,
                  }}
                >
                  {item.description}
                </Text>
              ) : null}
              <Text
                style={{
                  marginTop: 2,
                  fontSize: 11,
                  color: `${colors.inkSoft}b3`,
                }}
              >
                {formatDateTime(item.date)}
                {item.currency !== 'USD' ? ` · stored ${item.currency}` : ''}
              </Text>
            </View>
            <Text
              style={{
                fontFamily: fonts.systemBody,
                fontSize: 18,
                fontWeight: 'bold',
                color: isIncome ? colors.sageText : colors.rustText,
              }}
            >
              {isIncome ? '+' : '−'}
              {money(item.amountMinor, item.currency)}
            </Text>
          </View>

          <View
            style={{
              marginTop: 10,
              flexDirection: 'row',
              justifyContent: 'flex-end',
              borderTopWidth: 1,
              borderColor: `${colors.ink}15`,
              paddingTop: 8,
            }}
          >
            <InkButton
              variant="primary"
              onPress={() => {
                setDeleteError(null)
                setPendingDelete(item)
              }}
              disabled={!!pendingDelete}
              style={{ paddingHorizontal: 12, paddingVertical: 6 }}
            >
              Tear it out
            </InkButton>
          </View>

          {confirming ? (
            <View
              style={{
                marginTop: 8,
                padding: 10,
                backgroundColor: `${colors.rust}10`,
                borderWidth: 1.5,
                borderColor: colors.rust,
                borderStyle: 'dashed',
                borderRadius: 2,
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.systemHand,
                  fontSize: 18,
                  color: colors.rustText,
                  marginBottom: 4,
                }}
              >
                Tear this entry out?
              </Text>
              <Text style={{ fontSize: 12, color: colors.inkSoft, marginBottom: 8 }}>
                {item.category} · {money(item.amountMinor, item.currency)} — this cannot be undone.
              </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <InkButton
                  variant="primary"
                  onPress={() => deleteMutation.mutate(item._id)}
                  disabled={deleteMutation.isPending}
                  style={{ flex: 1, paddingHorizontal: 8, paddingVertical: 6 }}
                >
                  {deleteMutation.isPending ? 'Removing…' : 'Yes, tear it out'}
                </InkButton>
                <InkButton
                  onPress={() => setPendingDelete(null)}
                  disabled={deleteMutation.isPending}
                  style={{ flex: 1, paddingHorizontal: 8, paddingVertical: 6 }}
                >
                  Keep it
                </InkButton>
              </View>
            </View>
          ) : null}
        </PaperCard>
      )
    },
    [deleteMutation, money, pendingDelete],
  )

  const headerComponent = (
    <View style={{ gap: spacing.md, marginBottom: spacing.md }}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Text
          style={{
            fontFamily: fonts.systemDisplay,
            fontSize: 24,
            fontWeight: 'bold',
            color: colors.ink,
          }}
        >
          The ledger
        </Text>
        <Text
          style={{
            fontFamily: fonts.systemHand,
            fontSize: 14,
            color: colors.inkSoft,
            marginTop: 2,
          }}
        >
          Every entry · filter · edit · delete
        </Text>
        <InkButton variant="primary" onPress={() => router.push('/new')}>
          + Pin entry
        </InkButton>
      </View>

      {error ? (
        <StickyNote label="could not open the ledger" tone="warn">
          {error instanceof Error ? error.message : 'Unable to load entries.'}
        </StickyNote>
      ) : null}

      {deleteError ? (
        <StickyNote label="it did not work" tone="warn">
          {deleteError}
        </StickyNote>
      ) : null}

      <PaperCard style={{ padding: spacing.md, gap: spacing.md }}>
        <Text
          style={{
            fontFamily: fonts.systemHand,
            fontSize: 18,
            color: colors.dustyText,
          }}
        >
          Search every page
        </Text>
        <TextInput
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Category, note, or currency"
          style={{
            borderBottomWidth: 1.5,
            borderColor: `${colors.ink}75`,
            paddingVertical: 8,
            fontSize: 14,
            color: colors.ink,
            fontFamily: fonts.systemBody,
          }}
          placeholderTextColor={`${colors.inkSoft}88`}
        />

        <View style={{ flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' }}>
          {(['all', 'income', 'expense'] as TypeFilter[]).map((next) => {
            const active = typeFilter === next
            const label =
              next === 'all' ? 'All' : next === 'income' ? '+ Money in' : '− Money out'
            return (
              <Pressable
                key={next}
                onPress={() => setTypeFilter(next)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderWidth: 1.5,
                  borderStyle: 'dashed',
                  borderColor: active ? colors.rust : `${colors.ink}30`,
                  backgroundColor: active ? `${colors.rust}1a` : colors.cream,
                  borderRadius: 2,
                }}
              >
                <Text
                  style={{
                    fontFamily: fonts.systemHand,
                    fontSize: 15,
                    color: active ? colors.rustText : colors.inkSoft,
                  }}
                >
                  {label}
                </Text>
              </Pressable>
            )
          })}
        </View>

        {categories.length > 0 ? (
          <View style={{ flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' }}>
            <TouchableOpacity
              onPress={() => setCategoryFilter('')}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderWidth: 1,
                borderColor: categoryFilter === '' ? colors.dusty : `${colors.ink}25`,
                backgroundColor: categoryFilter === '' ? `${colors.dusty}20` : 'transparent',
                borderRadius: 2,
              }}
            >
              <Text style={{ fontSize: 12, color: colors.inkSoft }}>Any category</Text>
            </TouchableOpacity>
            {categories.map((cat) => {
              const active = categoryFilter === cat
              return (
                <TouchableOpacity
                  key={cat}
                  onPress={() => setCategoryFilter(active ? '' : cat)}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderWidth: 1,
                    borderColor: active ? colors.dusty : `${colors.ink}25`,
                    backgroundColor: active ? `${colors.dusty}20` : 'transparent',
                    borderRadius: 2,
                  }}
                >
                  <Text style={{ fontSize: 12, color: active ? colors.dustyText : colors.inkSoft }}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>
        ) : null}

        <Text
          style={{
            fontSize: 11,
            color: `${colors.inkSoft}b3`,
          }}
        >
          Showing {visible.length} of {entries.length}{' '}
          {entries.length === 1 ? 'entry' : 'entries'}
        </Text>
      </PaperCard>
    </View>
  )

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.parchment }}>
      <StatusBar barStyle="dark-content" />

      {isLoading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.systemHand, fontSize: 20, color: colors.inkSoft }}>
            Turning the page…
          </Text>
        </View>
      ) : (
        <FlatList
          data={visible}
          renderItem={renderItem}
          keyExtractor={(item) => item._id}
          ListHeaderComponent={headerComponent}
          ListEmptyComponent={
            <PaperCard style={{ padding: spacing.md }}>
              <EmptyState
                message={
                  entries.length === 0
                    ? 'Nothing pinned yet.'
                    : 'No entries match those filters.'
                }
                caption={
                  entries.length === 0
                    ? 'Tap "+ Pin entry" to add your first entry.'
                    : undefined
                }
              />
            </PaperCard>
          }
          refreshing={isRefetching}
          onRefresh={() => void refetch()}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            padding: spacing.lg,
            paddingBottom: spacing.xxxl,
          }}
        />
      )}
    </SafeAreaView>
  )
}
