/**
 * Ledger — every entry for the selected month (or all time), with filters, edit
 * and removal. Mirrors the web app's TransactionList using FlatList + TanStack Query.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  FlatList,
  Pressable,
  ScrollView,
  Text,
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
import type {
  QueuedDeleteVariables,
  QueuedRestoreVariables,
} from '@/offline/transactions'
import { useAuth } from '@/context/AuthContext'
import { useCurrency } from '@/context/CurrencyContext'
import { useMonth } from '@/context/MonthContext'
import {
  AppText,
  CategoryIcon,
  Chip,
  EmptyState,
  InkButton,
  MonthStepper,
  PaperCard,
  PaperTabs,
  Stamp,
  StickyNote,
  TextField,
} from '@/components'
import { PageHeader } from '@/components/SectionHeader'
import { Icon } from '@/components/Icons'
import { PaperTexture } from '@/components/PaperTexture'
import { colors, fonts, layout, spacing } from '@/theme/native'
import {
  formatMonthTitle,
  formatShortDateTime,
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
  const { convert, money, format } = useCurrency()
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
    queryFn: () =>
      allTime ? api.transactions({ limit: 100 }) : api.transactions({ from, to, limit: 100 }),
    enabled: !!user && !showArchived,
  })
  const archivedTransactions = useInfiniteQuery({
    queryKey: ['transactions', 'archived'],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => api.transactions({ archived: true, page: pageParam, limit: 100 }),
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
  const error = showArchived ? archivedTransactions.error : activeTransactions.error
  const refetch = showArchived ? archivedTransactions.refetch : activeTransactions.refetch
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

  const showUndo = useCallback((entry: Transaction) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
    setUndoEntry(entry)
    undoTimerRef.current = setTimeout(() => {
      setUndoEntry((current) => (current?._id === entry._id ? null : current))
      undoTimerRef.current = null
    }, 8000)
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
        isOnline ? null : 'Entry restored locally. It will sync when you reconnect.',
      )
      runRestore(
        {
          id: entry._id,
          clientId: entry.clientId,
          previous: entry,
          fromUndo,
          queued: !isOnline,
        },
        {
          onSuccess: (_response, variables) => {
            if (variables.fromUndo) setUndoEntry(null)
            setActionError(null)
            setRestoreNotice('Entry restored to your active Ledger and totals.')
          },
          onError: (caught) => {
            setActionError(
              caught instanceof Error ? caught.message : 'Could not restore that entry.',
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

  useEffect(() => {
    if (!restoreNotice) return
    const timeout = setTimeout(() => setRestoreNotice(null), 3000)
    return () => clearTimeout(timeout)
  }, [restoreNotice])

  const categories = useMemo(() => {
    const baseCategories =
      typeFilter === 'income'
        ? INCOME_CATEGORIES
        : typeFilter === 'expense'
          ? EXPENSE_CATEGORIES
          : [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES]
    const entryCategories = entries
      .filter((entry) => (typeFilter === 'all' ? true : entry.type === typeFilter))
      .map((entry) => entry.category)

    return [...new Set([...baseCategories, ...entryCategories])].sort((a, b) =>
      a.localeCompare(b),
    )
  }, [entries, typeFilter])

  const hasActiveFilters =
    searchText.trim() !== '' || typeFilter !== 'all' || categoryFilter !== ''

  const clearFilters = useCallback(() => {
    setSearchText('')
    setTypeFilter('all')
    setCategoryFilter('')
  }, [])

  const visible = useMemo(
    () =>
      entries
        .filter((entry) => (typeFilter === 'all' ? true : entry.type === typeFilter))
        .filter((entry) => (categoryFilter ? entry.category === categoryFilter : true))
        .filter(
          (entry) =>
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

  const visibleTotals = useMemo(() => {
    const totals = visible.reduce(
      (acc, entry) => {
        const value = convert(entry.amountMinor, entry.currency)
        if (entry.type === 'income') acc.income += value
        else acc.expense += value
        return acc
      },
      { income: 0, expense: 0 },
    )
    return { ...totals, net: totals.income - totals.expense }
  }, [visible, convert])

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
          keys.includes(item._id) || (!!item.clientId && keys.includes(item.clientId)),
      )
      const actionPending = itemDeletePending || itemPending

      return (
        <PaperCard
          style={{
            padding: spacing.lg,
            marginBottom: spacing.md,
            gap: spacing.sm,
          }}
        >
          <View style={styles.entryTop}>
            <CategoryIcon
              category={item.category}
              size={36}
              color={isIncome ? colors.sageInk : colors.burgundy}
              background={isIncome ? colors.sageTint : colors.roseTint}
            />

            <View style={styles.entryBody}>
              <View style={styles.entryTitleRow}>
                <AppText
                  variant="bodySmall"
                  numberOfLines={1}
                  style={{
                    fontFamily: fonts.bodySemi,
                    fontSize: 13.5,
                    color: colors.ink,
                    flexShrink: 1,
                  }}
                >
                  {item.category}
                </AppText>
                {item._id.startsWith('local:') || itemPending ? (
                  <Stamp tone="gold">waiting to sync</Stamp>
                ) : (
                  <AppText variant="label" tone={isIncome ? 'sage' : 'burgundy'} style={{ fontSize: 8.5 }}>
                    {isIncome ? 'money in' : 'money out'}
                  </AppText>
                )}
              </View>

              {item.description ? (
                <AppText variant="bodySmall" numberOfLines={2} style={{ fontSize: 12.5 }}>
                  {item.description}
                </AppText>
              ) : null}

              <AppText variant="caption" numberOfLines={2}>
                {formatShortDateTime(item.date)}
                {showArchived && item.archivedAt
                  ? ` · archived ${formatShortDateTime(item.archivedAt)}`
                  : item.currency !== 'USD'
                    ? ` · stored ${item.currency}`
                    : ''}
              </AppText>
            </View>

            <Text
              style={[
                styles.amount,
                { color: isIncome ? colors.income : colors.expense },
              ]}
            >
              {isIncome ? '+' : '−'}
              {money(item.amountMinor, item.currency)}
            </Text>
          </View>

          {showArchived ? (
            <View style={styles.actionBlock}>
              <AppText variant="caption" style={{ marginBottom: spacing.sm }}>
                Restoring puts this entry back in your active Ledger and totals.
              </AppText>
              <InkButton
                variant="primary"
                icon="restore"
                onPress={() => restoreEntry(item, false)}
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
            <View style={styles.rowActions}>
              <SmallAction
                icon="pen"
                label="Correct"
                onPress={() => openEdit(item)}
                disabled={!!pendingDelete || actionPending}
              />
              <View style={styles.actionDot} />
              <SmallAction
                icon="archive"
                label="Archive"
                tone="burgundy"
                onPress={() => {
                  setActionError(null)
                  setPendingDelete(item)
                }}
                disabled={!!pendingDelete || actionPending}
              />
            </View>
          )}

          {confirming ? (
            <View style={styles.confirmBox}>
              <AppText variant="handSmall" tone="burgundy">
                Archive this entry?
              </AppText>
              <AppText variant="caption" style={{ marginBottom: spacing.sm }}>
                {item.category} · {money(item.amountMinor, item.currency)} — it will leave
                your active Ledger and totals. You can restore it later from Archived.
              </AppText>
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <InkButton
                  variant="danger"
                  onPress={() => {
                    const variables = {
                      id: item._id,
                      clientId: item.clientId,
                      previous: item,
                      queued: !isOnline,
                    }
                    setPendingDelete(null)
                    setActionError(null)
                    setRestoreNotice(null)
                    const archivedOffline = !isOnline
                    if (archivedOffline) showUndo(item)
                    archiveMutation.mutate(variables, {
                      onSuccess: (_data, completedVariables) => {
                        setPendingDelete(null)
                        setActionError(null)
                        setRestoreNotice(null)
                        if (!archivedOffline) showUndo(completedVariables.previous)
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
                  style={{ flex: 1 }}
                >
                  {itemDeletePending
                    ? isOnline
                      ? 'Archiving…'
                      : 'Waiting to sync…'
                    : 'Archive entry'}
                </InkButton>
                <InkButton
                  variant="secondary"
                  onPress={() => setPendingDelete(null)}
                  disabled={itemDeletePending}
                  style={{ flex: 1 }}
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
    <View style={{ gap: spacing.lg, marginBottom: spacing.md }}>
      <PageHeader
        eyebrow={showArchived ? 'The archive' : allTime ? 'Every page' : monthTitle}
        title={showArchived ? 'Archived Entries' : 'The Ledger'}
        icon="book"
        subtitle={
          showArchived
            ? 'torn-out pages, kept in case they matter again'
            : 'a tidy account of everything pinned'
        }
        right={
          !showArchived ? (
            <InkButton variant="primary" icon="plus" onPress={() => router.push('/new')}>
              Pin entry
            </InkButton>
          ) : undefined
        }
      />

      <PaperTabs
        value={showArchived ? 'archived' : 'active'}
        onChange={(next) => {
          setShowArchived(next === 'archived')
          setPendingDelete(null)
          setActionError(null)
          setRestoreNotice(null)
        }}
        options={[
          { value: 'active', label: 'Active ledger', icon: 'book' },
          { value: 'archived', label: 'Archived', icon: 'archive' },
        ]}
      />

      {!showArchived ? (
        <>
          {!allTime ? <MonthStepper subtitle={`entries in ${monthTitle}`} /> : null}
          <PaperTabs
            value={allTime ? 'all' : 'month'}
            onChange={(next) => setAllTime(next === 'all')}
            options={[
              { value: 'month', label: 'Selected month', icon: 'calendar' },
              { value: 'all', label: 'All months', icon: 'book' },
            ]}
          />
        </>
      ) : null}

      {error ? (
        <StickyNote label="the ledger would not open" tone="warn">
          {error instanceof Error ? error.message : 'Unable to load entries.'}
        </StickyNote>
      ) : null}
      {actionError ? (
        <StickyNote label="entry action failed" tone="warn">
          {actionError}
        </StickyNote>
      ) : null}
      {restoreNotice ? (
        <StickyNote label="entry restored">{restoreNotice}</StickyNote>
      ) : null}

      {visible.length > 0 ? (
        <PaperCard style={{ paddingVertical: spacing.md, paddingHorizontal: 0 }}>
          <View style={styles.totalsRow}>
            <TotalCell
              label="In"
              value={format(visibleTotals.income)}
              tone="sage"
            />
            <View style={styles.totalsDivider} />
            <TotalCell
              label="Out"
              value={format(visibleTotals.expense)}
              tone="burgundy"
            />
            <View style={styles.totalsDivider} />
            <TotalCell
              label="Net"
              value={format(visibleTotals.net)}
              tone={visibleTotals.net < 0 ? 'burgundy' : 'sage'}
            />
          </View>
          <AppText
            variant="caption"
            align="center"
            style={{ marginTop: spacing.sm }}
          >
            across {visible.length} shown {visible.length === 1 ? 'entry' : 'entries'}
          </AppText>
        </PaperCard>
      ) : null}

      <PaperCard style={{ padding: spacing.lg, gap: spacing.sm }}>
        <TextField
          label="Search every page"
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Category, note or currency"
          icon="search"
          autoCapitalize="none"
          returnKeyType="search"
        />

        <View style={{ gap: spacing.xs }}>
          <AppText variant="label">Direction</AppText>
          <View style={styles.chipRow}>
            {(['all', 'income', 'expense'] as TypeFilter[]).map((next) => (
              <Chip
                key={next}
                label={
                  next === 'all' ? 'Everything' : next === 'income' ? 'Money in' : 'Money out'
                }
                active={typeFilter === next}
                tone={next === 'expense' ? 'burgundy' : next === 'income' ? 'sage' : 'coffee'}
                onPress={() => {
                  setTypeFilter(next)
                  if (next === 'income' && !INCOME_CATEGORIES.includes(categoryFilter as (typeof INCOME_CATEGORIES)[number])) {
                    setCategoryFilter('')
                  } else if (next === 'expense' && !EXPENSE_CATEGORIES.includes(categoryFilter as (typeof EXPENSE_CATEGORIES)[number])) {
                    setCategoryFilter('')
                  }
                }}
              />
            ))}
          </View>
        </View>

        {categories.length > 0 ? (
          <View style={{ gap: spacing.xs }}>
            <AppText variant="label">Category</AppText>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.categoryStrip}
            >
              <Chip
                label="Any"
                active={categoryFilter === ''}
                tone="coffee"
                onPress={() => setCategoryFilter('')}
              />
              {categories.map((cat) => (
                <Chip
                  key={cat}
                  label={cat}
                  active={categoryFilter === cat}
                  tone="coffee"
                  onPress={() => setCategoryFilter(categoryFilter === cat ? '' : cat)}
                />
              ))}
            </ScrollView>
          </View>
        ) : null}

        <View style={styles.filterFooter}>
          {hasActiveFilters ? (
            <Pressable
              onPress={clearFilters}
              accessibilityRole="button"
              hitSlop={6}
            >
              <AppText variant="handSmall" tone="burgundy" style={{ textDecorationLine: 'underline' }}>
                clear filters
              </AppText>
            </Pressable>
          ) : (
            <View />
          )}
          <AppText variant="caption" align="right">
            Showing {visible.length} of {entries.length}{' '}
            {entries.length === 1 ? 'entry' : 'entries'}
          </AppText>
        </View>
      </PaperCard>
    </View>
  )

  return (
    <SafeAreaView
      edges={isBannerVisible ? ['bottom'] : ['top', 'bottom']}
      style={{ flex: 1, backgroundColor: colors.parchment }}
    >
      <PaperTexture />

      {isLoading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <PaperCard style={{ paddingHorizontal: spacing.xxl, paddingVertical: spacing.xl }}>
            <AppText variant="hand" align="center">
              turning the page…
            </AppText>
          </PaperCard>
        </View>
      ) : (
        <FlatList
          data={visible}
          renderItem={renderItem}
          keyExtractor={(item) => item._id}
          ListHeaderComponent={headerComponent}
          ListEmptyComponent={
            <PaperCard style={{ padding: spacing.sm }}>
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
                      : 'Flip to another month above, or tap "Pin entry".'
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
            ...layout.contentWidth,
            padding: layout.screenPadding,
            paddingBottom: layout.bottomInset,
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
          <PaperCard layered style={{ padding: spacing.md }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: spacing.md,
              }}
            >
              <AppText variant="bodySmall" style={{ flex: 1 }}>
                Entry archived. Undo stays open for 8 seconds.
              </AppText>
              <InkButton variant="primary" onPress={() => restoreEntry(undoEntry, true)}>
                Undo
              </InkButton>
            </View>
          </PaperCard>
        </View>
      ) : null}
    </SafeAreaView>
  )
}

/* ── Small pieces ─────────────────────────────────────────────────── */

function TotalCell({
  label,
  value,
  tone,
}: {
  label: string
  value: string
  tone: 'sage' | 'burgundy'
}) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
      <AppText variant="label" tone={tone}>
        {label}
      </AppText>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{
          fontFamily: fonts.bodyBold,
          fontSize: 14.5,
          color: tone === 'sage' ? colors.income : colors.expense,
          fontVariant: ['tabular-nums'],
        }}
      >
        {value}
      </Text>
    </View>
  )
}

function SmallAction({
  icon,
  label,
  onPress,
  disabled,
  tone = 'coffee',
}: {
  icon: 'pen' | 'archive'
  label: string
  onPress: () => void
  disabled?: boolean
  tone?: 'coffee' | 'burgundy'
}) {
  const color = tone === 'burgundy' ? colors.burgundy : colors.coffee
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingVertical: 4,
        paddingHorizontal: 2,
        opacity: disabled ? 0.4 : pressed ? 0.6 : 1,
      })}
    >
      <Icon name={icon} size={13} color={color} />
      <AppText
        variant="bodySmall"
        style={{ fontFamily: fonts.bodySemi, fontSize: 11.5, color }}
      >
        {label}
      </AppText>
    </Pressable>
  )
}

const styles = {
  entryTop: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
    gap: spacing.md,
  },
  entryBody: {
    flex: 1,
    gap: 2,
  },
  entryTitleRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: spacing.sm,
    flexWrap: 'wrap' as const,
  },
  amount: {
    fontFamily: fonts.bodyBold,
    fontSize: 14.5,
    lineHeight: 20,
    letterSpacing: -0.2,
    fontVariant: ['tabular-nums' as const],
  },
  rowActions: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'flex-end' as const,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderStyle: 'dashed' as const,
    borderTopColor: colors.rule,
    paddingTop: spacing.sm,
    marginTop: spacing.xxs,
  },
  actionDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: colors.inkFaint,
  },
  actionBlock: {
    borderTopWidth: 1,
    borderStyle: 'dashed' as const,
    borderTopColor: colors.rule,
    paddingTop: spacing.sm,
  },
  confirmBox: {
    padding: spacing.md,
    backgroundColor: colors.expenseTint,
    borderWidth: 1,
    borderColor: colors.rose,
    borderLeftWidth: 4,
    borderLeftColor: colors.burgundy,
    borderRadius: 2,
  },
  totalsRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingHorizontal: spacing.sm,
  },
  totalsDivider: {
    width: 1,
    alignSelf: 'stretch' as const,
    backgroundColor: colors.rule,
    marginHorizontal: spacing.sm,
  },
  chipRow: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: spacing.xs,
  },
  categoryStrip: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: spacing.xs,
    paddingRight: spacing.xs,
  },
  filterFooter: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    marginTop: spacing.xxs,
  },
}
