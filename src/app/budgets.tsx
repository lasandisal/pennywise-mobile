/**
 * The Envelope Drawer — monthly budget limits per category.
 *
 * Limits live on this phone and progress is built from the same cached month query
 * as Today. That means the envelopes keep working offline, and the threshold alerts
 * can be evaluated without a network round-trip.
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'expo-router'

import { api } from '@/api/client'
import {
  AppText,
  BudgetEnvelopeCard,
  CollapsibleNote,
  DashedRule,
  InkButton,
  MonthStepper,
  PageHeader,
  PaperBar,
  PaperCard,
  PaperTexture,
  Stamp,
  StickyNote,
  TextField,
} from '@/components'
import { SectionHeader } from '@/components/SectionHeader'
import { useAuth } from '@/context/AuthContext'
import { useCurrency } from '@/context/CurrencyContext'
import { useMonth } from '@/context/MonthContext'
import { useBudgets } from '@/hooks/useBudgets'
import { useConnectionStatus } from '@/hooks/useConnectionStatus'
import { colors, layout, spacing } from '@/theme/native'
import { EXPENSE_CATEGORIES, type Transaction } from '@/types'
import {
  getBudgetAlertPermission,
  getBudgetAlertSettings,
  primeBudgetAlertBaseline,
  setBudgetAlertSettings,
  type BudgetAlertSettings,
} from '@/utils/budgetAlerts'
import { budgetProgressList, expenseTotalsByCategory } from '@/utils/budgetMath'
import type { BudgetEnvelope } from '@/utils/budgets'
import {
  formatMonthTitle,
  monthBounds,
  toIsoDayEnd,
  toIsoDayStart,
} from '@/utils/formatDate'
import {
  CURRENCIES,
  fromMinor,
  isValidAmount,
  toMinor,
} from '@/utils/money'

export default function BudgetsScreen() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const { cursor, isCurrentMonth } = useMonth()
  const { convert, format, display } = useCurrency()
  const { isOnline, isBannerVisible } = useConnectionStatus()
  const {
    envelopes,
    isLoading: budgetsLoading,
    error: budgetsError,
    saveEnvelopes,
  } = useBudgets()

  const [editing, setEditing] = useState<string | null>(null)
  const [draftLimit, setDraftLimit] = useState('')
  const [draftError, setDraftError] = useState<string | null>(null)
  const [savingLimit, setSavingLimit] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [alertSettings, setAlertSettings] = useState<BudgetAlertSettings>({
    enabled: true,
  })
  const [permissionGranted, setPermissionGranted] = useState(false)
  const [alertsReady, setAlertsReady] = useState(false)
  const [savingAlerts, setSavingAlerts] = useState(false)
  const [alertError, setAlertError] = useState<string | null>(null)
  const [alertNotice, setAlertNotice] = useState<string | null>(null)

  const bounds = useMemo(() => {
    const month = monthBounds(cursor.year, cursor.month)
    return {
      from: toIsoDayStart(month.from),
      to: toIsoDayEnd(month.to),
    }
  }, [cursor.year, cursor.month])

  const { data, isLoading, error } = useQuery({
    queryKey: ['transactions', 'month', cursor.year, cursor.month],
    queryFn: () => api.transactions({ from: bounds.from, to: bounds.to, limit: 100 }),
    enabled: !!user,
  })

  const entries = useMemo(() => data?.items ?? [], [data])
  const monthTitle = formatMonthTitle(cursor.year, cursor.month)
  const spentByCategory = useMemo(
    () => expenseTotalsByCategory(entries, convert),
    [entries, convert],
  )
  const progress = useMemo(
    () => budgetProgressList(entries, envelopes, convert),
    [entries, envelopes, convert],
  )
  const progressByCategory = useMemo(
    () => new Map(progress.map((item) => [item.category, item])),
    [progress],
  )

  const totalLimit = progress.reduce((total, item) => total + item.limitMinor, 0)
  const totalSpent = progress.reduce((total, item) => total + item.spentMinor, 0)
  const totalLeft = totalLimit - totalSpent
  const overallRatio = totalLimit > 0 ? totalSpent / totalLimit : 0
  const overallPercent = Math.round(overallRatio * 100)
  const overallTone =
    overallRatio >= 1 ? 'burgundy' : overallRatio >= 0.8 ? 'gold' : 'sage'

  const editingProgress = editing ? progressByCategory.get(editing) : undefined
  const editingSpent = editing ? (spentByCategory.get(editing) ?? 0) : 0
  const parsedDraft = isValidAmount(draftLimit)
    ? toMinor(Number(draftLimit))
    : null
  const draftBelowSpent =
    parsedDraft !== null && editing !== null && parsedDraft < editingSpent
  const alertsOn = alertSettings.enabled && permissionGranted
  const alertsCaption = alertsOn
    ? 'On · one nudge at 80%, one at 100%'
    : alertSettings.enabled
      ? 'Notifications are blocked for Pennywise on this phone'
      : 'Off until you turn it on'

  useEffect(() => {
    if (!user) return

    let active = true

    void Promise.all([
      getBudgetAlertSettings(user.id),
      Platform.OS === 'web' ? Promise.resolve(false) : getBudgetAlertPermission(),
    ])
      .then(([settings, granted]) => {
        if (!active) return
        setAlertSettings(settings)
        setPermissionGranted(granted)
      })
      .catch((caught: unknown) => {
        console.error('Could not load the envelope alert preference.', caught)
        if (active) {
          setAlertError('Could not read the envelope alert preference.')
        }
      })
      .finally(() => {
        if (active) setAlertsReady(true)
      })

    return () => {
      active = false
    }
  }, [user])

  const openEditor = useCallback(
    (category: string) => {
      const envelope = envelopes.find((item) => item.category === category)
      const existing = envelope
        ? convert(envelope.limitMinor, envelope.currency)
        : null

      setDraftLimit(existing !== null ? fromMinor(existing).toFixed(2) : '')
      setDraftError(null)
      setFeedback(null)
      setEditing(category)
    },
    [convert, envelopes],
  )

  const closeEditor = useCallback(() => {
    if (savingLimit) return
    setEditing(null)
    setDraftError(null)
  }, [savingLimit])

  const changeAlerts = useCallback(
    async (nextEnabled: boolean) => {
      if (!user || Platform.OS === 'web') return

      setSavingAlerts(true)
      setAlertError(null)
      setAlertNotice(null)

      try {
        const result = await setBudgetAlertSettings(user.id, nextEnabled)
        const granted = await getBudgetAlertPermission()
        setPermissionGranted(granted)

        if (nextEnabled && !result.saved) {
          setAlertSettings({ enabled: true })
          setAlertError(
            'Notifications are turned off for Pennywise. Allow them in your phone settings, then try again.',
          )
          return
        }

        setAlertSettings({ enabled: nextEnabled })
        if (nextEnabled && result.usingDefaultAndroidChannel) {
          setAlertNotice(
            'Envelope alerts are on, using Android’s default notification category because Pennywise could not create its own in this app preview.',
          )
        }
      } catch (caught) {
        console.error('Could not update envelope alerts.', caught)
        setAlertError(
          caught instanceof Error
            ? caught.message
            : 'Could not update envelope alerts. Please try again.',
        )
      } finally {
        setSavingAlerts(false)
      }
    },
    [user],
  )

  const baselineEntriesForCurrentMonth = useCallback(() => {
    if (isCurrentMonth) return entries

    const now = new Date()
    const cached = queryClient.getQueryData<{ items: Transaction[] }>([
      'transactions',
      'month',
      now.getFullYear(),
      now.getMonth() + 1,
    ])

    return cached?.items
  }, [entries, isCurrentMonth, queryClient])

  const saveLimit = useCallback(async () => {
    if (!user || !editing) return

    if (!isValidAmount(draftLimit)) {
      setDraftError('Enter a limit greater than zero, like 250.00.')
      return
    }

    const limitMinor = toMinor(Number(draftLimit))
    const next: BudgetEnvelope[] = [
      ...envelopes.filter((item) => item.category !== editing),
      { category: editing, limitMinor, currency: display },
    ]

    setSavingLimit(true)
    setDraftError(null)

    try {
      const now = new Date()
      const baselineEntries = baselineEntriesForCurrentMonth()

      if (baselineEntries) {
        await primeBudgetAlertBaseline({
          userId: user.id,
          year: now.getFullYear(),
          month: now.getMonth() + 1,
          entries: baselineEntries,
          envelopes: next,
          convert,
        })
      }

      await saveEnvelopes(next)
      setFeedback(
        `The ${editing} envelope now holds ${format(limitMinor)} a month.`,
      )
      setEditing(null)

      if (
        Platform.OS !== 'web' &&
        alertSettings.enabled &&
        !permissionGranted
      ) {
        void changeAlerts(true)
      }
    } catch (caught) {
      console.error('Could not save the budget envelope.', caught)
      setDraftError(
        caught instanceof Error
          ? caught.message
          : 'Could not save this envelope. Please try again.',
      )
    } finally {
      setSavingLimit(false)
    }
  }, [
    alertSettings.enabled,
    baselineEntriesForCurrentMonth,
    changeAlerts,
    convert,
    display,
    draftLimit,
    editing,
    envelopes,
    format,
    permissionGranted,
    saveEnvelopes,
    user,
  ])

  const removeLimit = useCallback(async () => {
    if (!user || !editing) return

    setSavingLimit(true)
    setDraftError(null)

    try {
      await saveEnvelopes(envelopes.filter((item) => item.category !== editing))
      setFeedback(`The ${editing} envelope is open again — no monthly limit.`)
      setEditing(null)
    } catch (caught) {
      console.error('Could not remove the budget envelope.', caught)
      setDraftError(
        caught instanceof Error
          ? caught.message
          : 'Could not remove this envelope. Please try again.',
      )
    } finally {
      setSavingLimit(false)
    }
  }, [editing, envelopes, saveEnvelopes, user])

  return (
    <SafeAreaView
      edges={isBannerVisible ? ['left', 'right', 'bottom'] : undefined}
      style={{ flex: 1, backgroundColor: colors.parchment }}
    >
      <PaperTexture opacity={0.7} />
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          ...layout.contentWidth,
          padding: layout.screenPadding,
          paddingBottom: layout.bottomInset,
          gap: layout.cardGap,
        }}
      >
        <View style={{ gap: spacing.xs }}>
          <InkButton
            variant="ghost"
            icon="chevron-left"
            onPress={() => router.back()}
            style={{ alignSelf: 'flex-start' }}
          >
            Back
          </InkButton>
          <PageHeader
            eyebrow="Budget envelopes"
            title="The Envelopes"
            subtitle="a monthly limit tucked into every category"
            icon="envelope"
            right={<Stamp tone="gold">{display}</Stamp>}
          />
        </View>

        <MonthStepper subtitle="spent against each paper limit" />

        <CollapsibleNote label="how the envelopes work">
          Give a category a monthly limit and it becomes a paper envelope. Spending
          in {monthTitle} fills it up. Your limits repeat every month until you change
          them, and Pennywise can nudge you at 80% and 100%.
        </CollapsibleNote>

        {!isOnline ? (
          <CollapsibleNote label="still filling offline">
            Progress is read from entries already saved on this phone, so the
            envelopes keep working without a connection. Limit changes are saved
            on this phone too.
          </CollapsibleNote>
        ) : null}

        {feedback ? (
          <StickyNote label="saved" tone="info">
            {feedback}
          </StickyNote>
        ) : null}

        {budgetsError ? (
          <StickyNote label="the envelope drawer would not open" tone="warn">
            {budgetsError instanceof Error
              ? budgetsError.message
              : 'Could not read the envelopes saved on this phone.'}
          </StickyNote>
        ) : null}

        {error ? (
          <StickyNote label="the ledger would not open" tone="warn">
            {error instanceof Error
              ? error.message
              : 'Could not read the cached entries for this month.'}
          </StickyNote>
        ) : null}

        {progress.length > 0 ? (
          <PaperCard
            layered
            tape="gold"
            tapePosition="top-right"
            tapeLabel="this month"
            style={{ padding: spacing.xl, gap: spacing.md }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: spacing.md,
              }}
            >
              <View style={{ flex: 1, gap: spacing.xxs }}>
                <AppText variant="label" tone="gold">
                  Across every envelope
                </AppText>
                <AppText variant="amountMedium">{format(totalSpent)}</AppText>
                <AppText variant="bodySmall">
                  of {format(totalLimit)} set aside for {monthTitle}
                </AppText>
              </View>
              <Stamp
                tone={
                  overallTone === 'burgundy'
                    ? 'burgundy'
                    : overallTone === 'gold'
                      ? 'gold'
                      : 'sage'
                }
              >
                {overallPercent}%
              </Stamp>
            </View>
            <PaperBar value={overallRatio} tone={overallTone} height={9} />
            <AppText
              variant="handSmall"
              tone={totalLeft >= 0 ? 'muted' : 'burgundy'}
            >
              {totalLeft >= 0
                ? `${format(totalLeft)} still tucked away`
                : `${format(-totalLeft)} past the paper limits`}
            </AppText>
          </PaperCard>
        ) : null}

        {isLoading && !data ? (
          <StickyNote label="counting the pages" tone="info">
            Reading this month’s saved entries…
          </StickyNote>
        ) : null}

        <View style={{ gap: spacing.md }}>
          <SectionHeader
            title="The envelopes"
            caption={
              budgetsLoading
                ? 'reading the drawer…'
                : `${progress.length} limited · ${
                    EXPENSE_CATEGORIES.length - progress.length
                  } open`
            }
            icon="envelope"
            iconTone="gold"
          />

          <View style={{ gap: spacing.sm }}>
            {EXPENSE_CATEGORIES.map((category) => {
              const item = progressByCategory.get(category)
              const spent = spentByCategory.get(category) ?? 0

              return (
                <BudgetEnvelopeCard
                  key={category}
                  category={category}
                  limitMinor={item?.limitMinor ?? null}
                  spentMinor={spent}
                  format={format}
                  currency={display}
                  onPress={() => openEditor(category)}
                />
              )
            })}
          </View>
        </View>

        <PaperCard
          tape="sage"
          tapePosition="top-right"
          tapeLabel="nudges"
          style={{ padding: spacing.xl, gap: spacing.md }}
        >
          <SectionHeader
            title="Envelope alerts"
            caption="a gentle nudge at 80% and 100%"
            icon="clock"
            iconTone="sage"
          />

          <CollapsibleNote label="on this phone only">
            Alerts are local notifications. They are checked from entries already
            saved on this phone, so an envelope can warn you even when you are
            offline. Each threshold speaks once per month.
          </CollapsibleNote>

          {Platform.OS === 'web' ? (
            <CollapsibleNote label="mobile envelope alerts">
              Envelope alerts are available in the Pennywise app on your phone.
            </CollapsibleNote>
          ) : (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: spacing.md,
              }}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="bodySmall" style={{ color: colors.ink }}>
                  Alert me at 80% and 100%
                </AppText>
                <AppText variant="caption">{alertsCaption}</AppText>
              </View>
              <Switch
                value={alertsOn}
                onValueChange={(enabled) => void changeAlerts(enabled)}
                disabled={!alertsReady || savingAlerts}
                accessibilityLabel="Envelope threshold alerts"
                accessibilityState={{
                  checked: alertsOn,
                  disabled: !alertsReady || savingAlerts,
                }}
                trackColor={{ false: colors.ruleStrong, true: colors.sage }}
                thumbColor={alertsOn ? colors.sageInk : colors.cream}
              />
            </View>
          )}

          {alertError ? (
            <StickyNote label="notifications are off" tone="warn">
              {alertError}
            </StickyNote>
          ) : null}

          {alertNotice ? (
            <StickyNote label="notification category" tone="info">
              {alertNotice}
            </StickyNote>
          ) : null}
        </PaperCard>

        <AppText
          variant="handSmall"
          tone="faint"
          align="center"
          style={{ marginTop: spacing.sm }}
        >
          ~ every envelope is only paper; the limit can be changed ~
        </AppText>
      </ScrollView>

      <Modal
        visible={editing !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeEditor}
      >
        {editing ? (
          <View style={styles.backdrop}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={closeEditor}
              accessibilityRole="button"
              accessibilityLabel="Close the envelope editor"
            />
            <View style={styles.modalWrap}>
              <PaperCard
                layered
                tape="gold"
                tapePosition="top-centre"
                tapeLabel="fold the envelope"
                style={{
                  padding: spacing.xl,
                  paddingTop: spacing.xxl,
                  gap: spacing.md,
                }}
              >
                <View style={{ gap: 2 }}>
                  <AppText variant="label">Monthly envelope</AppText>
                  <AppText variant="title">{editing ?? ''}</AppText>
                </View>
  
                <DashedRule />
  
                <View style={{ gap: 2 }}>
                  <AppText variant="bodySmall">
                    Spent so far in {monthTitle}
                  </AppText>
                  <AppText variant="amountSmall">{format(editingSpent)}</AppText>
                  {editingProgress ? (
                    <AppText variant="caption">
                      {format(editingProgress.spentMinor)} of{' '}
                      {format(editingProgress.limitMinor)} ·{' '}
                      {editingProgress.percent}%
                    </AppText>
                  ) : (
                    <AppText variant="caption">
                      No monthly limit is set for this category yet.
                    </AppText>
                  )}
                </View>
  
                <TextField
                  label={`Monthly limit (${display})`}
                  prefix={CURRENCIES[display].symbol}
                  value={draftLimit}
                  onChangeText={(value) => {
                    setDraftLimit(value)
                    setDraftError(null)
                  }}
                  keyboardType="decimal-pad"
                  placeholder="250.00"
                  autoFocus
                  emphasis="amount"
                  error={draftError ?? undefined}
                  hint={
                    draftBelowSpent
                      ? `That is below the ${format(editingSpent)} already spent in ${monthTitle}.`
                      : 'The limit repeats every month until you change it.'
                  }
                />
  
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.sm,
                    flexWrap: 'wrap',
                  }}
                >
                  <InkButton
                    variant="primary"
                    icon="check"
                    onPress={() => void saveLimit()}
                    disabled={savingLimit}
                  >
                    {savingLimit ? 'Saving…' : 'Save limit'}
                  </InkButton>
                  {editingProgress ? (
                    <InkButton
                      variant="danger"
                      onPress={() => void removeLimit()}
                      disabled={savingLimit}
                    >
                      Remove limit
                    </InkButton>
                  ) : null}
                </View>
  
                <Pressable
                  onPress={closeEditor}
                  accessibilityRole="button"
                  hitSlop={8}
                  style={{ alignSelf: 'flex-end' }}
                >
                  <AppText variant="handSmall" tone="muted">
                    close
                  </AppText>
                </Pressable>
              </PaperCard>
            </View>
          </View>
        ) : null}
      </Modal>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.overlay,
  },
  modalWrap: {
    width: '100%',
    maxWidth: 420,
  },
})
