/**
 * Ledger — every entry for the selected month (or all time), with filters, edit, and removal.
 * Mirrors the web app's TransactionList using FlatList and TanStack Query.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  FlatList,
  Pressable,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import {
  useInfiniteQuery,
  useMutation,
  useMutationState,
  useQuery,
} from '@tanstack/react-query'
import { useRouter } from 'expo-router'

import { api } from '@/api/client'
import { useOnline } from '@/hooks/useOnline'
import { useConnectionStatus } from '@/hooks/useConnectionStatus'
import {
  type QueuedDeleteVariables,
  type QueuedRestoreVariables,
} from '@/offline/transactions'
import { useAuth } from '@/context/AuthContext'
import { useCurrency } from '@/context/CurrencyContext'
import { useMonth } from '@/context/MonthContext'
import {
  EmptyState,
  InkButton,
  MonthStepper,
  PaperCard,
  Stamp,
  StickyNote,
} from '@/components'
import { colors, fonts, spacing } from '@/theme/native'
import {
  formatDateTime,
  formatMonthTitle,
  monthBounds,
  toDateInputValue,
  toIsoDayEnd,
  toIsoDayStart,
  toTimeInputValue,
} from '@/utils/formatDate'
import { fromMinor } from '@/utils/money'
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type Transaction,
} from '@/types'

type TypeFilter = 'all' | 'income' | 'expense'

export default function TransactionsScreen() {
  const router = useRouter()
  const { user } = useAuth()
  const isOnline = useOnline()
  const { isBannerVisible } = useConnectionStatus()
  const { money } = useCurrency()
  const { cursor } = useMonth()

  const [allTime, setAllTime] = useState(false)
  const [showArchived, setShowArchived] = useState(false)
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [searchText, setSearchText] = useState('')
  const [pendingDelete, setPendingDelete] = useState<Transaction | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [restoreNotice, setRestoreNotice] = useState<string | null>(null)
  const [undoEntry, setUndoEntry] = useState<Transaction | null>(null)
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const { from, to } = useMemo(() => {
    const bounds = monthBounds(cursor.year, cursor.month)
    return {
      from: toIsoDayStart(bounds.from),
      to: toIsoDayEnd(bounds.to),
    }
  }, [cursor.year, cursor.month])

  const activeTransactions = useQuery({
    queryKey: allTime
      ? ['transactions', 'all']
      : ['transactions', 'month', cursor.year, cursor.month],
    queryFn: () => allTime
      ? api.transactions({ limit: 100 })
      : api.transactions({ from, to, limit: 100 }),
    enabled: !!user && !showArchived,
  })
  const archivedTransactions = useInfiniteQuery({
    queryKey: ['transactions', 'archived'],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      api.transactions({ archived: true, page: pageParam, limit: 100 }),
    getNextPageParam: (lastPage) =>
      lastPage.pagination.page < lastPage.pagination.totalPages
        ? lastPage.pagination.page + 1
        : undefined,
    enabled: !!user && showArchived,
  })
  const isLoading = showArchived
    ? archivedTransactions.isLoading
    : activeTransactions.isLoading
  const isRefetching = showArchived
    ? archivedTransactions.isRefetching
    : activeTransactions.isRefetching
  const error = showArchived
    ? archivedTransactions.error
    : activeTransactions.error
  const refetch = showArchived
    ? archivedTransactions.refetch
    : activeTransactions.refetch
  const entries = useMemo(
    () =>
      showArchived
        ? archivedTransactions.data?.pages.flatMap((page) => page.items) ?? []
        : activeTransactions.data?.items ?? [],
    [activeTransactions.data, archivedTransactions.data, showArchived],
  )

  const archiveMutation = useMutation<void, Error, QueuedDeleteVariables>({
    mutationKey: ['transactions', 'delete'],
  })

  const pendingEntryKeys = useMutationState<string[]>({
    filters: { mutationKey: ['transactions'], status: 'pending' },
    select: (mutation) => {
      const variables = mutation.state.variables
      if (!variables || typeof variables !== 'object') return []
      const keys: string[] = []
      if ('id' in variables && typeof variables.id === 'string') {
        keys.push(variables.id)
      }
      if ('clientId' in variables && typeof variables.clientId === 'string') {
        keys.push(variables.clientId)
      }
      return keys
    },
  })
  const pendingDeletes = useMutationState<QueuedDeleteVariables>({
    filters: { mutationKey: ['transactions', 'delete'], status: 'pending' },
    select: (mutation) => mutation.state.variables as QueuedDeleteVariables,
  })

  const restoreMutation = useMutation<
    { data: Transaction },
    Error,
    QueuedRestoreVariables
  >({
    mutationKey: ['transactions', 'restore'],
  })
  const runRestore = restoreMutation.mutate

  const showUndo = useCallback((entry: Transaction, startTimer: boolean) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
    setUndoEntry(entry)
    undoTimerRef.current = startTimer
      ? setTimeout(() => {
          setUndoEntry((current) =>
            current?._id === entry._id ? null : current,
          )
          undoTimerRef.current = null
        }, 8000)
      : null
  }, [])

  const restoreEntry = useCallback(
    (entry: Transaction, fromUndo: boolean) => {
      if (fromUndo) {
        if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
        undoTimerRef.current = null
        setUndoEntry(null)
      }
      setActionError(null)
      setRestoreNotice(
        isOnline
          ? null
          : 'Entry restored locally. It will sync when you reconnect.',
      )
      runRestore(
        {
          id: entry._id,
          clientId: entry.clientId,
          previous: entry,
          fromUndo,
        },
        {
          onSuccess: (_response, variables) => {
            if (variables.fromUndo) setUndoEntry(null)
            setActionError(null)
            setRestoreNotice('Entry restored to your active Ledger and totals.')
          },
          onError: (caught) => {
            setActionError(
              caught instanceof Error
                ? caught.message
                : 'Could not restore that entry.',
            )
          },
        },
      )
    },
    [isOnline, runRestore],
  )

  useEffect(
    () => () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
    },
    [],
  )

  const categories = useMemo(
    () =>
      [
        ...new Set([
          ...EXPENSE_CATEGORIES,
          ...INCOME_CATEGORIES,
          ...entries.map((entry) => entry.category),
        ]),
      ].sort((a, b) => a.localeCompare(b)),
    [entries],
  )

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
            new Date(b.date).getTime() - new Date(a.date).getTime() ||
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        ),
    [entries, typeFilter, categoryFilter, searchText],
  )

  const openEdit = useCallback(
    (entry: Transaction) => {
      const parsedDate = new Date(entry.date)
      router.push({
        pathname: '/new',
        params: {
          id: entry._id,
          clientId: entry.clientId,
          type: entry.type,
          amount: String(fromMinor(entry.amountMinor)),
          currency: entry.currency,
          category: entry.category,
          description: entry.description ?? '',
          date: toDateInputValue(parsedDate),
          time: toTimeInputValue(parsedDate),
        },
      })
    },
    [router],
  )

  const renderItem = useCallback(
    ({ item }: { item: Transaction }) => {
      const isIncome = item.type === 'income'
      const confirming = !showArchived && pendingDelete?._id === item._id
      const itemDeletePending = pendingDeletes.some(
        (variables) =>
          variables.id === item._id ||
          (!!item.clientId && variables.clientId === item.clientId),
      )
      const itemPending = pendingEntryKeys.some(
        (keys) =>
          keys.includes(item._id) ||
          (!!item.clientId && keys.includes(item.clientId)),
      )
      const actionPending = itemDeletePending || itemPending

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
                {(item._id.startsWith('local:') || itemPending) ? (
                  <Text
                    accessibilityLabel="Waiting to sync"
                    style={{
                      paddingHorizontal: 6,
                      paddingVertical: 2,
                      borderRadius: 2,
                      overflow: 'hidden',
                      backgroundColor: `${colors.mustard}35`,
                      color: colors.ink,
                      fontSize: 10,
                      fontFamily: fonts.systemBody,
                    }}
                  >
                    Waiting to sync
                  </Text>
                ) : null}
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
              {showArchived && item.archivedAt ? (
                <Text style={{ fontSize: 11, color: colors.rustText }}>
                  Archived {formatDateTime(item.archivedAt)}
                </Text>
              ) : null}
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

          {showArchived ? (
            <View
              style={{
                marginTop: 10,
                gap: spacing.sm,
                borderTopWidth: 1,
                borderColor: `${colors.ink}15`,
                paddingTop: 8,
              }}
            >
              <Text style={{ fontSize: 12, color: colors.inkSoft }}>
                Restoring puts this entry back in your active Ledger and totals.
              </Text>
              <InkButton
                variant="primary"
                onPress={() =>
                  restoreEntry(item, false)
                }
                disabled={actionPending}
              >
                {itemPending
                  ? isOnline
                    ? 'Restoring…'
                    : 'Waiting to sync…'
                  : 'Restore entry'}
              </InkButton>
            </View>
          ) : (
            <View
              style={{
                marginTop: 10,
                flexDirection: 'row',
                gap: 8,
                borderTopWidth: 1,
                borderColor: `${colors.ink}15`,
                paddingTop: 8,
              }}
            >
              <InkButton
                onPress={() => openEdit(item)}
                disabled={!!pendingDelete || actionPending}
                style={{ flex: 1, paddingHorizontal: 10, paddingVertical: 6 }}
              >
                Correct it
              </InkButton>
              <InkButton
                variant="primary"
                onPress={() => {
                  setActionError(null)
                  setPendingDelete(item)
                }}
                disabled={!!pendingDelete || actionPending}
                style={{ flex: 1, paddingHorizontal: 10, paddingVertical: 6 }}
              >
                Archive entry
              </InkButton>
            </View>
          )}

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
                Archive this entry?
              </Text>
              <Text style={{ fontSize: 12, color: colors.inkSoft, marginBottom: 8 }}>
                {item.category} · {money(item.amountMinor, item.currency)} — it will leave your active Ledger and totals. You can restore it later from Archived.
              </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <InkButton
                  variant="primary"
                  onPress={() => {
                    const variables = {
                      id: item._id,
                      clientId: item.clientId,
                      previous: item,
                    }
                    setPendingDelete(null)
                    setActionError(null)
                    setRestoreNotice(null)
                    if (!isOnline) showUndo(item, false)
                    archiveMutation.mutate(variables, {
                      onSuccess: (_data, completedVariables) => {
                        setPendingDelete(null)
                        setActionError(null)
                        setRestoreNotice(null)
                        showUndo(completedVariables.previous, true)
                      },
                      onError: (caught) => {
                        setUndoEntry((current) =>
                          current?._id === item._id ? null : current,
                        )
                        setActionError(
                          caught instanceof Error
                            ? caught.message
                            : 'Could not archive that entry.',
                        )
                      },
                    })
                  }}
                  disabled={itemDeletePending}
                  style={{ flex: 1, paddingHorizontal: 8, paddingVertical: 6 }}
                >
                  {itemDeletePending
                    ? isOnline
                      ? 'Archiving…'
                      : 'Waiting to sync…'
                    : 'Archive entry'}
                </InkButton>
                <InkButton
                  onPress={() => setPendingDelete(null)}
                  disabled={itemDeletePending}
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
    [
      archiveMutation,
      isOnline,
      money,
      openEdit,
      pendingEntryKeys,
      pendingDeletes,
      pendingDelete,
      restoreEntry,
      showUndo,
      showArchived,
    ],
  )

  const monthTitle = formatMonthTitle(cursor.year, cursor.month)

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
          {showArchived ? 'Archived entries' : 'The Ledger'}
        </Text>
        {!showArchived ? (
          <InkButton variant="primary" onPress={() => router.push('/new')}>
            + Pin entry
          </InkButton>
        ) : (
          <View style={{ width: 92 }} />
        )}
      </View>

      <View style={{ flexDirection: 'row', gap: spacing.xs }}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: !showArchived }}
          onPress={() => {
            setShowArchived(false)
            setPendingDelete(null)
            setActionError(null)
            setRestoreNotice(null)
          }}
          style={{
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderWidth: 1.5,
            borderStyle: 'dashed',
            borderColor: !showArchived ? colors.rust : `${colors.ink}30`,
            backgroundColor: !showArchived ? `${colors.rust}1a` : colors.cream,
            borderRadius: 2,
          }}
        >
          <Text
            style={{
              fontFamily: fonts.systemHand,
              fontSize: 15,
              color: !showArchived ? colors.rustText : colors.inkSoft,
            }}
          >
            Active Ledger
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: showArchived }}
          onPress={() => {
            setShowArchived(true)
            setPendingDelete(null)
            setActionError(null)
            setRestoreNotice(null)
          }}
          style={{
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderWidth: 1.5,
            borderStyle: 'dashed',
            borderColor: showArchived ? colors.rust : `${colors.ink}30`,
            backgroundColor: showArchived ? `${colors.rust}1a` : colors.cream,
            borderRadius: 2,
          }}
        >
          <Text
            style={{
              fontFamily: fonts.systemHand,
              fontSize: 15,
              color: showArchived ? colors.rustText : colors.inkSoft,
            }}
          >
            Archived · Restore
          </Text>
        </Pressable>
      </View>

      {!showArchived && !allTime ? (
        <MonthStepper subtitle={`entries in ${monthTitle}`} />
      ) : null}

      {!showArchived ? (
      <View style={{ flexDirection: 'row', gap: spacing.xs }}>
        <Pressable
          onPress={() => setAllTime(false)}
          style={{
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderWidth: 1.5,
            borderStyle: 'dashed',
            borderColor: !allTime ? colors.rust : `${colors.ink}30`,
            backgroundColor: !allTime ? `${colors.rust}1a` : colors.cream,
            borderRadius: 2,
          }}
        >
          <Text
            style={{
              fontFamily: fonts.systemHand,
              fontSize: 15,
              color: !allTime ? colors.rustText : colors.inkSoft,
            }}
          >
            Selected month
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setAllTime(true)}
          style={{
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderWidth: 1.5,
            borderStyle: 'dashed',
            borderColor: allTime ? colors.rust : `${colors.ink}30`,
            backgroundColor: allTime ? `${colors.rust}1a` : colors.cream,
            borderRadius: 2,
          }}
        >
          <Text
            style={{
              fontFamily: fonts.systemHand,
              fontSize: 15,
              color: allTime ? colors.rustText : colors.inkSoft,
            }}
          >
            All months
          </Text>
        </Pressable>
      </View>
      ) : null}

      {error ? (
        <StickyNote label="could not open the ledger" tone="warn">
          {error instanceof Error ? error.message : 'Unable to load entries.'}
        </StickyNote>
      ) : null}

      {actionError ? (
        <StickyNote label="entry action failed" tone="warn">
          {actionError}
        </StickyNote>
      ) : null}

      {restoreNotice ? (
        <StickyNote label="entry restored">
          {restoreNotice}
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
    <SafeAreaView edges={isBannerVisible ? ['bottom'] : ['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.parchment }}>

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
                    ? showArchived
                      ? 'No archived entries.'
                      : allTime
                        ? 'Nothing pinned yet.'
                        : `Nothing pinned in ${monthTitle}.`
                    : 'No entries match those filters.'
                }
                caption={
                  entries.length === 0
                    ? showArchived
                      ? 'Entries you archive will appear here, ready to restore if needed.'
                      : 'Flip to another month above or tap "+ Pin entry".'
                    : undefined
                }
              />
            </PaperCard>
          }
          ListFooterComponent={
            showArchived && archivedTransactions.hasNextPage ? (
              <View style={{ alignItems: 'center', paddingTop: spacing.md }}>
                <InkButton
                  onPress={() => void archivedTransactions.fetchNextPage()}
                  disabled={archivedTransactions.isFetchingNextPage}
                >
                  {archivedTransactions.isFetchingNextPage
                    ? 'Loading older entries…'
                    : 'Load older archived entries'}
                </InkButton>
              </View>
            ) : undefined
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
      {undoEntry ? (
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            left: spacing.lg,
            right: spacing.lg,
            bottom: spacing.md,
          }}
        >
          <PaperCard style={{ padding: spacing.md }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: spacing.md,
              }}
            >
              <Text style={{ flex: 1, fontSize: 13, color: colors.ink }}>
                {!isOnline && archiveMutation.isPending
                  ? 'Entry archived locally. You can undo it now or let it sync later.'
                  : 'Entry archived. You can undo this for a few seconds.'}
              </Text>
              <InkButton
                variant="primary"
                onPress={() => restoreEntry(undoEntry, true)}
                disabled={
                  restoreMutation.isPending ||
                  (archiveMutation.isPending && isOnline)
                }
              >
                {restoreMutation.isPending
                  ? isOnline
                    ? 'Undoing…'
                    : 'Waiting to sync…'
                  : 'Undo'}
              </InkButton>
            </View>
          </PaperCard>
        </View>
      ) : null}
    </SafeAreaView>
  )
}
