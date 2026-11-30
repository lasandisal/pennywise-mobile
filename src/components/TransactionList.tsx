import { useMemo, useState } from 'react'
import {
  FlatList,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'

import { useCurrency } from '../context/CurrencyContext'
import {
  DELETE_CONFIRM,
  EMPTY_STATE,
  type Transaction,
  type TransactionType,
  type Pagination,
} from '../types'
import { formatDateTime } from '../utils/formatDate'
import { distinctCategories } from '../utils/stats'
import { EmptyState, InkButton, PaperCard, Stamp } from './ui'
import { colors, fonts, spacing } from '../theme/native'

type TypeFilter = TransactionType | 'all'

interface TransactionListProps {
  entries: Transaction[]
  loading: boolean
  saving: boolean
  editingId: string | null
  onEdit: (entry: Transaction) => void
  onCancelEdit: () => void
  onDelete: (entry: Transaction) => void
  onSearch: (query: string, page: number, limit: number, filters?: {
    type?: TransactionType
    category?: string
  }) => Promise<{
    items: Transaction[]
    pagination: Pagination
  }>
}

export function TransactionList({
  entries,
  loading,
  saving,
  editingId,
  onEdit,
  onCancelEdit,
  onDelete,
  onSearch,
}: TransactionListProps) {
  const { money } = useCurrency()
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [categoryFilter] = useState('')
  const [page, setPage] = useState(1)
  const [searchText, setSearchText] = useState('')
  const [searchResults, setSearchResults] = useState<Transaction[]>([])
  const [searchPagination, setSearchPagination] = useState<Pagination | null>(null)
  const [searchLoading, setSearchLoading] = useState(false)
  const [allTime, setAllTime] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<Transaction | null>(null)
  const pageSize = 10
  const searching = searchText.trim().length > 0

  const categories = useMemo(() => distinctCategories(entries), [entries])

  const visible = useMemo(
    () =>
      entries
        .filter((entry) => (typeFilter === 'all' ? true : entry.type === typeFilter))
        .filter((entry) =>
          categoryFilter ? entry.category === categoryFilter : true,
        )
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [entries, typeFilter, categoryFilter],
  )
  const pageCount = Math.max(1, Math.ceil(visible.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const pageEntries = visible.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  )
  const showingAllTime = allTime || searching

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.parchment, alignItems: 'center', justifyContent: 'center' }}>
        <StatusBar barStyle="auto" />
        <Text style={{ fontFamily: fonts.systemHand, fontSize: 20, color: `${colors.inkSoft}b3` }}>
          Turning the page…
        </Text>
      </View>
    )
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.parchment }}
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
    >
      <StatusBar barStyle="auto" />

      {/* ── filters ─────────────────────────────────────────── */}
      <PaperCard tilt={-0.3} tape="dusty" tapePosition="top-left" tapeLabel="filters" style={{ padding: spacing.lg }}>
        <View style={{ marginTop: spacing.lg }}>
          <Text style={{
            fontFamily: fonts.systemHand,
            fontSize: 16,
            color: colors.dustyText,
          }}>
            Search every page
          </Text>
          <TextInput
            id="ledger-search"
            value={searchText}
            onChangeText={(text) => {
              setSearchText(text)
              setPage(1)
            }}
            placeholder="Category, note, or currency"
            style={{
              borderBottomWidth: 1.5,
              borderColor: `${colors.ink}75`,
              paddingVertical: 8,
              fontSize: 14,
              color: colors.ink,
              fontFamily: fonts.systemBody,
              minHeight: 44,
            }}
            placeholderTextColor={`${colors.inkSoft}88`}
          />
        </View>

        <View style={{ marginTop: spacing.lg, flexDirection: 'row', gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.systemHand, fontSize: 14, color: colors.dustyText }}>
              Show
            </Text>
            <TouchableOpacity
              onPress={() => {
                const next: TypeFilter =
                  typeFilter === 'all' ? 'income' : typeFilter === 'income' ? 'expense' : 'all'
                setTypeFilter(next)
              }}
              style={{
                borderBottomWidth: 1.5,
                borderColor: `${colors.ink}75`,
                paddingVertical: 6,
                minHeight: 40,
              }}
            >
              <Text style={{ fontSize: 14, color: colors.ink, fontFamily: fonts.systemBody }}>
                {typeFilter === 'all' ? 'Everything' : typeFilter === 'income' ? 'Money in' : 'Money out'}
              </Text>
            </TouchableOpacity>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.systemHand, fontSize: 14, color: colors.dustyText }}>
              In category
            </Text>
            <TouchableOpacity
              onPress={() => {}}
              style={{
                borderBottomWidth: 1.5,
                borderColor: `${colors.ink}75`,
                paddingVertical: 6,
                minHeight: 40,
              }}
            >
              <Text style={{ fontSize: 14, color: colors.ink, fontFamily: fonts.systemBody }}>
                {categoryFilter || 'Any category'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ marginTop: spacing.lg }}>
          <TouchableOpacity
            onPress={() => {
              setAllTime((value) => !value)
              setPage(1)
            }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderWidth: 2,
              borderStyle: 'dashed',
              borderColor: allTime ? colors.rust : `${colors.ink}25`,
              backgroundColor: allTime ? `${colors.rust}1a` : `${colors.cream}60`,
              padding: spacing.md,
              borderRadius: 2,
            }}
          >
            <Text style={{ fontSize: 13, color: colors.inkSoft }}>
              {allTime ? 'All time' : 'Selected month'}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={{
          marginTop: spacing.lg,
          fontSize: 11,
          color: `${colors.inkSoft}b3`,
        }}>
          {showingAllTime
            ? `Found ${searchResults.length} entries across all years`
            : `Showing ${pageEntries.length} of ${visible.length} ${visible.length === 1 ? 'entry' : 'entries'}`}
        </Text>
      </PaperCard>

      {/* ── the rows ───────────────────────────────────────── */}
      {searchLoading ? (
        <View style={{ marginTop: spacing.lg, padding: spacing.xxl, alignItems: 'center' }}>
          <Text style={{ fontFamily: fonts.systemHand, fontSize: 20, color: `${colors.inkSoft}b3` }}>
            Searching every page…
          </Text>
        </View>
      ) : (showingAllTime ? searchResults.length === 0 : visible.length === 0) ? (
        <PaperCard tilt={0.4} style={{ padding: spacing.md, marginTop: spacing.lg }}>
          <EmptyState
            message={
              showingAllTime
                ? 'No entries match that search.'
                : entries.length === 0
                ? EMPTY_STATE
                : 'No entries match those filters.'
            }
            caption={
              entries.length === 0
                ? 'Pin one from the margin and it will be pressed into the page.'
                : undefined
            }
          />
        </PaperCard>
      ) : (
        <FlatList
          data={showingAllTime ? searchResults : pageEntries}
          renderItem={({ item }) => {
            const isEditing = editingId === item._id
            const isIncome = item.type === 'income'
            return (
              <PaperCard
                tilt={(item._id.charCodeAt(item._id.length - 1) % 3) - 1}
                style={{
                  padding: spacing.md,
                  marginBottom: spacing.sm,
                  borderWidth: isEditing ? 2 : 1,
                  borderColor: isEditing ? colors.rust : colors.border,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ gap: 4 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Stamp tone={isIncome ? 'sage' : 'rust'}>{item.category}</Stamp>
                      <Text style={{
                        fontSize: 11,
                        color: isIncome ? colors.sageText : colors.rustText,
                        fontFamily: fonts.systemBody,
                      }}>
                        {isIncome ? '↑ Money in' : '↓ Money out'}
                      </Text>
                    </View>
                    {item.description && (
                      <Text style={{ marginTop: 2, fontSize: 13, color: colors.ink }}>
                        {item.description}
                      </Text>
                    )}
                    <Text style={{ marginTop: 2, fontSize: 11, color: `${colors.inkSoft}b3` }}>
                      {new Date(item.date).toLocaleString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                      {item.currency !== 'USD' ? ` · stored ${item.currency}` : ''}
                    </Text>
                  </View>
                  <Text style={{
                    fontFamily: fonts.systemBody,
                    fontSize: 20,
                    fontWeight: 'bold',
                    color: isIncome ? colors.sageText : colors.rustText,
                  }}>
                    {isIncome ? '+' : '−'}{money(item.amountMinor, item.currency)}
                  </Text>
                </View>

                <View style={{ marginTop: 10, flexDirection: 'row', gap: 6, borderTopWidth: 1, borderColor: `${colors.ink}15`, paddingTop: 8 }}>
                  <InkButton
                    onPress={() => onEdit(item)}
                    disabled={saving}
                    style={{ flex: 1, paddingHorizontal: 8, paddingVertical: 6 }}
                  >
                    Correct it
                  </InkButton>
                  <InkButton
                    variant="primary"
                    onPress={() => setPendingDelete(item)}
                    disabled={saving || !!pendingDelete}
                    style={{ flex: 1, paddingHorizontal: 8, paddingVertical: 6 }}
                  >
                    Tear it out
                  </InkButton>
                  {isEditing ? (
                    <InkButton
                      onPress={onCancelEdit}
                      disabled={saving}
                      style={{ flex: 1, paddingHorizontal: 8, paddingVertical: 6 }}
                    >
                      Cancel
                    </InkButton>
                  ) : null}
                </View>

                {pendingDelete?._id === item._id && (
                  <View style={{ marginTop: 8, padding: 8, backgroundColor: `${colors.rust}10`, borderWidth: 1.5, borderColor: colors.rust, borderStyle: 'dashed', borderRadius: 2 }}>
                    <Text style={{ fontFamily: fonts.systemHand, fontSize: 18, color: colors.rustText, marginBottom: 4 }}>
                      {DELETE_CONFIRM}
                    </Text>
                    <Text style={{ fontSize: 11, color: colors.inkSoft, marginBottom: 8 }}>
                      {item.category} · {money(item.amountMinor, item.currency)} — this cannot be undone.
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      <InkButton
                        variant="primary"
                        onPress={() => {
                          setPendingDelete(null)
                        }}
                        disabled={saving}
                        style={{ flex: 1, paddingHorizontal: 8, paddingVertical: 6 }}
                      >
                        Yes, tear it out
                      </InkButton>
                      <InkButton
                        onPress={() => setPendingDelete(null)}
                        style={{ flex: 1, paddingHorizontal: 8, paddingVertical: 6 }}
                      >
                        Keep it
                      </InkButton>
                    </View>
                  </View>
                )}
              </PaperCard>
            )
          }}
          keyExtractor={item => item._id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: spacing.xxl }}
        />
      )}

      {/* ── pagination ──────────────────────────────────────── */}
      {((showingAllTime ? (searchPagination?.totalPages ?? 1) : pageCount) > 1) && (
        <View style={{ marginTop: spacing.lg, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: spacing.lg, borderTopWidth: 1, borderColor: `${colors.ink}25`, borderStyle: 'dashed' }}>
          <Text style={{ fontSize: 11, color: `${colors.inkSoft}b3` }}>
            Page {page} of {showingAllTime ? searchPagination?.totalPages : pageCount}
          </Text>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            <InkButton
              onPress={() => setPage((current) => Math.max(1, current - 1))}
              disabled={saving || page === 1}
              style={{ paddingHorizontal: 10, paddingVertical: 6 }}
            >
              ← Newer
            </InkButton>
            <InkButton
              onPress={() => setPage((current) => Math.min(showingAllTime ? searchPagination?.totalPages ?? 1 : pageCount, current + 1))}
              disabled={saving || page === (showingAllTime ? searchPagination?.totalPages : pageCount)}
              style={{ paddingHorizontal: 10, paddingVertical: 6 }}
            >
              Older →
            </InkButton>
          </View>
        </View>
      )}
    </ScrollView>
  )
}
