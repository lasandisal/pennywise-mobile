/**
 * Settings — preferences and the signed-in reader's details.
 */

import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from 'react-native'
import { DateTimePicker } from '@expo/ui/community/datetime-picker'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useCurrency } from '@/context/CurrencyContext'
import { useAuth } from '@/context/AuthContext'
import { useAppLock } from '@/context/AppLockContext'
import { useConnectionStatus } from '@/hooks/useConnectionStatus'
import { getPendingTransactionWriteState } from '@/offline/queryClient'
import {
  AppText,
  Colophon,
  NotePopup,
  InkButton,
  PaperCard,
  PickerField,
  Stamp,
  StickyNote,
} from '@/components'
import { PageHeader, SectionHeader, DashedRule } from '@/components/SectionHeader'
import { Icon } from '@/components/Icons'
import { PaperTexture } from '@/components/PaperTexture'
import { colors, fonts, layout, spacing } from '@/theme/native'
import type { CurrencyCode } from '@/utils/money'
import {
  DEFAULT_REMINDER_TIME,
  getEveningReminderSettings,
  setEveningReminderSettings,
  type EveningReminderSettings,
} from '@/utils/eveningReminder'
import { pinQuickAddWidget } from '@/utils/androidWidget'

function dateForReminderTime(time: string) {
  const [hours, minutes] = time.split(':').map(Number)
  const date = new Date()
  date.setHours(hours, minutes, 0, 0)
  return date
}

function formatReminderTime(time: string) {
  return dateForReminderTime(time).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function SettingsScreen() {
  const { display, setDisplay, options, base, rates } = useCurrency()
  const { user, logout, error: authError } = useAuth()
  const {
    enabled: lockEnabled,
    available: lockAvailable,
    authLabel,
    checking: lockChecking,
    saving: savingLock,
    error: lockError,
    notice: lockNotice,
    setEnabled: setLockEnabled,
    lockNow,
  } = useAppLock()
  const { isBannerVisible } = useConnectionStatus()
  const [currencyError, setCurrencyError] = useState<string | null>(null)
  const [savingCurrency, setSavingCurrency] = useState(false)
  const [reminder, setReminder] = useState<EveningReminderSettings>({
    enabled: false,
    time: DEFAULT_REMINDER_TIME,
  })
  const [draftReminderTime, setDraftReminderTime] = useState(DEFAULT_REMINDER_TIME)
  const [reminderError, setReminderError] = useState<string | null>(null)
  const [reminderNotice, setReminderNotice] = useState<string | null>(null)
  const [reminderLoading, setReminderLoading] = useState(true)
  const [savingReminder, setSavingReminder] = useState(false)
  const [showReminderTimePicker, setShowReminderTimePicker] = useState(false)
  const [pinningWidget, setPinningWidget] = useState(false)
  const [widgetError, setWidgetError] = useState<string | null>(null)
  const [widgetNotice, setWidgetNotice] = useState<string | null>(null)

  const handleCurrencyPress = useCallback(
    async (code: CurrencyCode) => {
      if (code === display) return
      setCurrencyError(null)
      setSavingCurrency(true)
      try {
        await setDisplay(code)
      } catch {
        setCurrencyError('Could not save your currency choice. Please try again.')
      } finally {
        setSavingCurrency(false)
      }
    },
    [display, setDisplay],
  )

  const handlePinWidget = useCallback(async () => {
    setPinningWidget(true)
    setWidgetError(null)
    setWidgetNotice(null)
    try {
      const accepted = await pinQuickAddWidget()
      if (!accepted) {
        setWidgetError(
          'This launcher does not support adding a widget from inside Pennywise. Long-press an empty spot on the home screen, open Widgets, and choose Pennywise.',
        )
        return
      }
      setWidgetNotice(
        'The launcher prompt is open. Choose “Add” to keep the quick-add page beside your apps.',
      )
    } catch (caught) {
      console.error('Could not request the home-screen widget.', caught)
      setWidgetError(
        'Could not open the launcher prompt. Try adding the widget from your home screen’s widget picker.',
      )
    } finally {
      setPinningWidget(false)
    }
  }, [])

  const initial = (user?.name ?? 'P').trim().charAt(0).toUpperCase()
  const rate = rates[display].toLocaleString('en-US', { maximumFractionDigits: 4 })
  const localTimeZone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || 'your phone’s local time'

  useEffect(() => {
    const userId = user?.id
    if (!userId) return

    let active = true
    void getEveningReminderSettings(userId)
      .then((settings) => {
        if (!active) return
        setReminder(settings)
        setDraftReminderTime(settings.time)
      })
      .catch((caught: unknown) => {
        console.error('Could not load evening reminder settings.', caught)
        if (active) {
          setReminderError('Could not load your reminder settings. Please try again.')
        }
      })
      .finally(() => {
        if (active) setReminderLoading(false)
      })

    return () => {
      active = false
    }
  }, [user])

  const saveReminder = useCallback(
    async (next: EveningReminderSettings) => {
      const userId = user?.id
      if (!userId) return
      setSavingReminder(true)
      setReminderError(null)
      setReminderNotice(null)
      try {
        const result = await setEveningReminderSettings(userId, next)
        if (!result.saved) {
          setReminderError(
            'Notifications are turned off for Pennywise. Allow them in your phone settings, then try again.',
          )
          return
        }
        setReminder(next)
        setDraftReminderTime(next.time)
        if (result.usingDefaultAndroidChannel) {
          setReminderNotice(
            'The reminder is on, using Android’s default notification category because Pennywise could not create its own in this app preview.',
          )
        }
        setShowReminderTimePicker(false)
      } catch (caught) {
        console.error('Could not update the evening reminder.', caught)
        setReminderError(
          caught instanceof Error
            ? caught.message
            : 'Could not update the reminder. Please try again.',
        )
      } finally {
        setSavingReminder(false)
      }
    },
    [user],
  )

  const confirmSignOut = useCallback(() => {
    const pendingWrites = getPendingTransactionWriteState()
    if (pendingWrites.isSending) {
      Alert.alert(
        'A change is syncing',
        'Let the current request finish before signing out. You can try again once sync has completed.',
        [{ text: 'Understood' }],
      )
      return
    }

    if (pendingWrites.count === 0 && pendingWrites.unresolvedFailures > 0) {
      Alert.alert(
        'Review the sync notice first',
        'A previous offline change was rejected. Review and dismiss the notice at the top of the screen before signing out.',
        [{ text: 'Understood' }],
      )
      return
    }

    if (pendingWrites.count === 0) {
      void logout()
      return
    }

    Alert.alert(
      'Changes not saved to your account',
      `${pendingWrites.count} change${pendingWrites.count === 1 ? ' has' : 's have'} not reached your account. Stay signed in and they can sync when you are online, or discard them now. Discarding permanently removes these changes from this phone.`,
      [
        { text: 'Keep me signed in', style: 'cancel' },
        {
          text: 'Discard changes',
          style: 'destructive',
          onPress: () => void logout(true),
        },
      ],
    )
  }, [logout])

  return (
    <SafeAreaView
      edges={isBannerVisible ? [] : ['top']}
      style={{ flex: 1, backgroundColor: colors.parchment }}
    >
      <PaperTexture />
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
        <PageHeader
          eyebrow="The back pages"
          title="The Keeper"
          subtitle="how this journal is kept"
          icon="settings"
          right={<Stamp tone="gold">{user?.role ?? 'reader'}</Stamp>}
        />

        {/* ── Keeper card ───────────────────────────────────────── */}
        <PaperCard
          layered
          tape="rose"
          tapePosition="top-right"
          tapeLabel="owner"
          style={{ padding: spacing.xl, gap: spacing.md }}
        >
          <View style={styles.profileRow}>
            <View style={styles.monogram}>
              <Text style={styles.monogramText}>{initial}</Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="label">This ledger belongs to</AppText>
              <AppText variant="title" numberOfLines={1}>
                {user?.name ?? 'Keeper'}
              </AppText>
              <AppText variant="bodySmall" numberOfLines={1}>
                {user?.email}
              </AppText>
            </View>
            <Icon name="seal" size={34} color={colors.goldInk} strokeWidth={1.3} />
          </View>

          <DashedRule />

          <View style={styles.profileMetaRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="label" tone="sage">
                Display currency
              </AppText>
              <AppText variant="bodySmall" style={{ color: colors.ink }}>
                {display}
              </AppText>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="label" tone="coffee">
                Base currency
              </AppText>
              <AppText variant="bodySmall" style={{ color: colors.ink }}>
                {base}
              </AppText>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="label" tone="gold">
                1 USD buys
              </AppText>
              <AppText variant="bodySmall" style={{ color: colors.ink }}>
                {rate} {display}
              </AppText>
            </View>
          </View>
        </PaperCard>

        {/* ── Currency ──────────────────────────────────────────── */}
        <PaperCard
          tape="gold"
          tapePosition="top-left"
          tapeLabel="preferences"
          style={{ padding: spacing.xl, gap: spacing.md }}
        >
          <SectionHeader
            title="Display currency"
            caption="choose how amounts are shown across your pages"
            icon="coin"
            iconTone="gold"
          />

          <View style={{ gap: spacing.sm }}>
            {(Object.keys(options) as CurrencyCode[]).map((code) => {
              const option = options[code]
              const selected = code === display
              return (
                <Pressable
                  key={code}
                  onPress={() => void handleCurrencyPress(code)}
                  disabled={savingCurrency}
                  accessibilityRole="radio"
                  accessibilityState={{ selected, disabled: savingCurrency }}
                  style={({ pressed }) => [
                    styles.currencyRow,
                    selected && styles.currencyRowActive,
                    pressed && { opacity: 0.7 },
                    savingCurrency && { opacity: 0.6 },
                  ]}
                >
                  <View
                    style={[
                      styles.currencySymbol,
                      selected && { backgroundColor: colors.burgundy, borderColor: colors.burgundy },
                    ]}
                  >
                    <Text
                      style={{
                        fontFamily: fonts.displaySemi,
                        fontSize: 15,
                        color: selected ? colors.cream : colors.coffee,
                      }}
                    >
                      {option.symbol}
                    </Text>
                  </View>
                  <View style={{ flex: 1, gap: 1 }}>
                    <AppText
                      variant="bodySmall"
                      style={{
                        fontFamily: fonts.bodySemi,
                        fontSize: 13,
                        color: colors.ink,
                      }}
                    >
                      {code}
                    </AppText>
                    <AppText variant="caption">{option.name}</AppText>
                  </View>
                  {selected ? (
                    <Stamp tone="burgundy">in use</Stamp>
                  ) : (
                    <AppText variant="caption" tone="faint">
                      choose
                    </AppText>
                  )}
                </Pressable>
              )
            })}
          </View>

          {currencyError ? (
            <StickyNote label="preference not saved" tone="warn">
              {currencyError}
            </StickyNote>
          ) : null}

          <NotePopup label="how this works">
            This changes display only. Existing entries keep their original currency and
            amount. Switching {display} to another currency shows the same entries
            converted — it never rewrites or double-converts them.
          </NotePopup>
        </PaperCard>

        {/* ── Ledger lock ────────────────────────────────────────── */}
        <PaperCard
          tape="coffee"
          tapePosition="top-right"
          tapeLabel="privacy"
          style={{ padding: spacing.xl, gap: spacing.md }}
        >
          <SectionHeader
            title="Lock this ledger"
            caption="ask your phone to check it’s you when the journal opens"
            icon="lock"
            iconTone="burgundy"
          />

          <NotePopup label="kept on this phone">
            Pennywise asks your phone for Face ID, a fingerprint, or your passcode
            whenever the app opens or returns from the background. Your face,
            fingerprint, and passcode never leave your phone.
          </NotePopup>

          {Platform.OS === 'web' ? (
            <NotePopup label="mobile lock">
              The ledger lock is available in the Pennywise app on your phone.
            </NotePopup>
          ) : !lockAvailable && !lockChecking ? (
            <StickyNote label="screen lock needed" tone="warn">
              Set a phone passcode, fingerprint, or Face ID first. Pennywise can then
              seal the journal every time it opens.
            </StickyNote>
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
                <AppText variant="bodySmall" style={{ fontFamily: fonts.bodySemi }}>
                  Ask when the ledger opens
                </AppText>
                <AppText variant="caption">
                  {lockChecking
                    ? 'Checking this phone…'
                    : lockEnabled
                      ? `Using ${authLabel}`
                      : 'Off — the journal opens straight away'}
                </AppText>
              </View>
              <Switch
                value={lockEnabled && lockAvailable}
                onValueChange={(next) => void setLockEnabled(next)}
                disabled={lockChecking || savingLock || !lockAvailable}
                accessibilityLabel="Lock the ledger when the app opens"
                accessibilityState={{
                  checked: lockEnabled && lockAvailable,
                  disabled: lockChecking || savingLock || !lockAvailable,
                }}
                trackColor={{ false: colors.ruleStrong, true: colors.burgundy }}
                thumbColor={colors.cream}
              />
            </View>
          )}

          {lockAvailable && lockEnabled ? (
            <InkButton variant="secondary" icon="lock" onPress={lockNow}>
              Lock the ledger now
            </InkButton>
          ) : null}

          {lockNotice ? (
            <StickyNote label="lock updated" tone="info">
              {lockNotice}
            </StickyNote>
          ) : null}
          {lockError ? (
            <StickyNote label="lock not changed" tone="warn">
              {lockError}
            </StickyNote>
          ) : null}
        </PaperCard>

        {/* ── Home-screen widget (Android) ───────────────────────── */}
        {Platform.OS === 'android' ? (
          <PaperCard
            tape="gold"
            tapePosition="top-right"
            tapeLabel="on the home screen"
            style={{ padding: spacing.xl, gap: spacing.md }}
          >
            <SectionHeader
              title="Quick-add widget"
              caption="pin a fresh entry beside your apps"
              icon="pin"
              iconTone="gold"
            />

            <AppText variant="bodySmall">
              Add Pennywise’s small vintage page to your home screen. One tap opens a
              new entry, even after the app has been closed.
            </AppText>

            <InkButton
              variant="secondary"
              icon="plus"
              onPress={() => void handlePinWidget()}
              disabled={pinningWidget}
            >
              {pinningWidget ? 'Opening the launcher…' : 'Add the quick-add widget'}
            </InkButton>

            {widgetNotice ? (
              <StickyNote label="widget ready" tone="info">
                {widgetNotice}
              </StickyNote>
            ) : null}
            {widgetError ? (
              <StickyNote label="widget not added" tone="warn">
                {widgetError}
              </StickyNote>
            ) : null}
          </PaperCard>
        ) : null}

        {/* ── Evening reminder ──────────────────────────────────── */}
        <PaperCard
          tape="sage"
          tapePosition="top-left"
          tapeLabel="a gentle nudge"
          style={{ padding: spacing.xl, gap: spacing.md }}
        >
          <SectionHeader
            title="Evening check-in"
            caption="a quiet reminder to save today’s spending"
            icon="clock"
            iconTone="sage"
          />

          <NotePopup label="only if you want it">
            Pennywise can send one daily reminder at your chosen time. We ask for
            notification permission only when you turn this on, and use it only for this
            reminder. Tapping it opens the entry form; anything you type, say, or scan
            stays a draft until you review and save it.
          </NotePopup>

          {Platform.OS === 'web' ? (
            <NotePopup label="mobile reminder">
              Daily reminders are available in the Pennywise app on your phone.
            </NotePopup>
          ) : (
            <>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: spacing.md,
                }}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="bodySmall" style={{ fontFamily: fonts.bodySemi }}>
                    Remind me every evening
                  </AppText>
                  <AppText variant="caption">
                    {reminder.enabled
                      ? `At ${formatReminderTime(reminder.time)} · ${localTimeZone}`
                      : 'Off until you turn it on'}
                  </AppText>
                </View>
                <Switch
                  value={reminder.enabled}
                  onValueChange={(enabled) =>
                    void saveReminder({
                      enabled,
                      time: draftReminderTime,
                    })
                  }
                  disabled={reminderLoading || savingReminder}
                  accessibilityLabel="Evening check-in reminder"
                  accessibilityState={{
                    checked: reminder.enabled,
                    disabled: reminderLoading || savingReminder,
                  }}
                  trackColor={{ false: colors.ruleStrong, true: colors.sage }}
                  thumbColor={reminder.enabled ? colors.sageInk : colors.cream}
                />
              </View>

              <PickerField
                label="Reminder time"
                value={formatReminderTime(draftReminderTime)}
                accessibilityLabel={`Choose reminder time, currently ${formatReminderTime(draftReminderTime)}`}
                onPress={() => setShowReminderTimePicker(true)}
              />
              {showReminderTimePicker ? (
                <View style={{ gap: spacing.sm }}>
                  <DateTimePicker
                    value={dateForReminderTime(draftReminderTime)}
                    mode="time"
                    presentation={Platform.OS === 'android' ? 'dialog' : 'inline'}
                    accentColor={colors.sageInk}
                    onValueChange={(_, selectedDate) => {
                      if (selectedDate) {
                        const hours = String(selectedDate.getHours()).padStart(2, '0')
                        const minutes = String(selectedDate.getMinutes()).padStart(2, '0')
                        setDraftReminderTime(`${hours}:${minutes}`)
                      }
                      if (Platform.OS === 'android') {
                        setShowReminderTimePicker(false)
                      }
                    }}
                    onDismiss={() => setShowReminderTimePicker(false)}
                  />
                  {Platform.OS === 'ios' ? (
                    <InkButton
                      onPress={() => setShowReminderTimePicker(false)}
                      style={{ alignSelf: 'flex-end' }}
                    >
                      Done
                    </InkButton>
                  ) : null}
                </View>
              ) : null}

              {draftReminderTime !== reminder.time ? (
                <InkButton
                  variant="primary"
                  onPress={() =>
                    void saveReminder({ ...reminder, time: draftReminderTime })
                  }
                  disabled={savingReminder}
                >
                  {savingReminder ? 'Saving time…' : 'Save reminder time'}
                </InkButton>
              ) : null}
            </>
          )}

          {reminderNotice ? (
            <StickyNote label="reminder enabled" tone="info">
              {reminderNotice}
            </StickyNote>
          ) : null}
          {reminderError ? (
            <StickyNote label="reminder not updated" tone="warn">
              {reminderError}
            </StickyNote>
          ) : null}
        </PaperCard>

        {/* ── Sign out ──────────────────────────────────────────── */}
        <PaperCard style={{ padding: spacing.xl, gap: spacing.md }}>
          <SectionHeader
            title="Close the ledger"
            caption="leave your pages exactly as they are"
            icon="seal"
            iconTone="burgundy"
          />
          <AppText variant="bodySmall">
            Signing out removes saved copies from this phone. Entries already saved to
            your account will still be there.
          </AppText>
          {authError ? (
            <StickyNote label="sign out not completed" tone="warn">
              {authError}
            </StickyNote>
          ) : null}
          <InkButton variant="danger" icon="logout" onPress={confirmSignOut}>
            Sign out
          </InkButton>
        </PaperCard>

        <View style={{ marginTop: spacing.xs }}>
          <Colophon showTagline />
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = {
  profileRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: spacing.lg,
  },
  monogram: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.roseTint,
    borderWidth: 1,
    borderColor: colors.rose,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  monogramText: {
    fontFamily: fonts.display,
    fontSize: 26,
    lineHeight: 31,
    color: colors.burgundy,
  },
  profileMetaRow: {
    flexDirection: 'row' as const,
    gap: spacing.md,
  },
  currencyRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 3,
    backgroundColor: colors.parchment,
  },
  currencyRowActive: {
    borderColor: colors.burgundy,
    backgroundColor: colors.expenseTint,
  },
  currencySymbol: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 1,
    borderColor: colors.gold,
    backgroundColor: colors.goldTint,
  },
}
