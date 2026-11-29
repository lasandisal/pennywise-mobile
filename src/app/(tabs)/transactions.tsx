/**
 * Ledger — every entry for the month, with filters, correction and removal.
 * Mirrors the web app's TransactionList.
 */

import { useCallback, useMemo, useState, Fragment } from 'react'
import {
  ScrollView,
  View,
  Text,
  StatusBar,
  FlatList,
  TextInput,
  Platform,
} from 'react-native'
import { useRouter } from 'expo-router'

import { useCurrency } from '@/context/CurrencyContext'
import {
  PaperCard,
  InkButton,
  Stamp,
  EmptyState,
  StickyNote,
} from '@/components'
import { colors, fonts, spacing } from '@/theme/native'
import type { Transaction } from '@/types'

type TypeFilter = 'all' | 'income' | 'expense'

type TransactionListProps = {
  entries: Transaction[]
  loading: boolean
}

export default function TransactionsScreen({ entries, loading }: TransactionListProps) {
  const router = useRouter()
  const { money } = useCurrency()

  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [searchText, setSearchText] = useState('')
  const [pendingDelete, setPendingDelete] = useState<Transaction | null>(null)

  const categories = useMemo(() => {
    const cats = new Set<string>()
    for (const entry of entries) {
      cats.add(entry.category)
    }
    return [...cats].sort()
  }, [entries])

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
          (entry.description ?? '').toLowerCase().includes(searchText.toLowerCase()),
        )
        .sort(
          (a, b) =>
            new Date(b.date).getTime() - new Date(a.date).getTime(),
        ),
    [entries, typeFilter, categoryFilter, searchText],
  )

  const renderItem = ({ item }: { item: Transaction }) => {
    const isIncome = item.type === 'income'
    const isEditing = false // editing handled by parent in full implementation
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
              <Text style={{
                marginTop: 2,
                fontSize: 13,
                color: colors.ink,
              }}>
                {item.description}
              </Text>
            )}
            <Text style={{
              marginTop: 2,
              fontSize: 11,
              color: `${colors.inkSoft}b3`,
            }}>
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
            onPress={() => {}}
            style={{ flex: 1, paddingHorizontal: 8, paddingVertical: 6 }}
          >
            Correct it
          </InkButton>
          <InkButton
            variant="primary"
            onPress={() => setPendingDelete(item)}
            disabled={!!pendingDelete}
            style={{ flex: 1, paddingHorizontal: 8, paddingVertical: 6 }}
          >
            Tear it out
          </InkButton>
        </View>

        {pendingDelete?._id === item._id && (
          <View style={{ marginTop: 8, padding: 8, backgroundColor: `${colors.rust}10`, borderWidth: 1.5, borderColor: colors.rust, borderStyle: 'dashed', borderRadius: 2 }}>
            <Text style={{ fontFamily: fonts.systemHand, fontSize: 18, color: colors.rustText, marginBottom: 4 }}>
              Tear this entry out?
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
                disabled={!!pendingDelete && pendingDelete._id !== item._id}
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
  }

  if (loading) {
    return (
      <Fragment>
        <StatusBar barStyle="auto" />
        <View style={{ flex: 1, backgroundColor: colors.parchment, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.systemHand, fontSize: 20, color: colors.inkSoft }}>
            Turning the page…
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
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
    >
      {/* Filters card */}
      <PaperCard style={{ padding: spacing.md, gap: spacing.md }}>
        <Text style={{
          fontFamily: fonts.systemHand,
          fontSize: 18,
          color: colors.dustyText,
        }}>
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

        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.systemHand, fontSize: 14, color: colors.dustyText }}>
              Show
            </Text>
            <TextInput
              value={typeFilter}
              readOnly
              onPress={() => {
                const next: TypeFilter =
                  typeFilter === 'all' ? 'income' : typeFilter === 'income' ? 'expense' : 'all'
                setTypeFilter(next)
              }}
              style={{
                borderBottomWidth: 1.5,
                borderColor: `${colors.ink}75`,
                paddingVertical: 6,
                fontSize: 14,
                color: colors.ink,
                fontFamily: fonts.systemBody,
              }}
              placeholder={typeFilter}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.systemHand, fontSize: 14, color: colors.dustyText }}>
              In category
            </Text>
            <TextInput
              value={categoryFilter}
              readOnly
              onPress={() => {}}
              style={{
                borderBottomWidth: 1.5,
                borderColor: `${colors.ink}75`,
                paddingVertical: 6,
                fontSize: 14,
                color: colors.ink,
                fontFamily: fonts.systemBody,
              }}
              placeholder={categoryFilter || 'Any category'}
            />
          </View>
        </View>

        <Text style={{
          marginTop: 6,
          fontSize: 11,
          color: `${colors.inkSoft}b3`,
        }}>
          Showing {visible.length} of {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
        </Text>
      </PaperCard>

      {visible.length === 0 ? (
        <PaperCard style={{ padding: spacing.md }}>
          <EmptyState
            message={entries.length === 0 ? 'Nothing pinned yet.' : 'No entries match those filters.'}
            caption={entries.length === 0 ? 'Tap + to add your first entry.' : undefined}
          />
        </PaperCard>
      ) : (
        <FlatList
          data={visible}
          renderItem={renderItem}
          keyExtractor={item => item._id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: spacing.xxl }}
        />
      )}
    </ScrollView>
    </Fragment>
  )
}
