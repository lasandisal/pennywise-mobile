/**
 * Settings — preferences and the signed-in reader's details.
 */

import { useCallback, useState } from 'react'
import { Alert, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useCurrency } from '@/context/CurrencyContext'
import { useAuth } from '@/context/AuthContext'
import { useConnectionStatus } from '@/hooks/useConnectionStatus'
import { getPendingTransactionWriteState } from '@/offline/queryClient'
import {
  AppText,
  Colophon,
  InkButton,
  PaperCard,
  Stamp,
  StickyNote,
} from '@/components'
import { PageHeader, SectionHeader, DashedRule } from '@/components/SectionHeader'
import { Icon } from '@/components/Icons'
import { PaperTexture } from '@/components/PaperTexture'
import { colors, fonts, layout, spacing } from '@/theme/native'
import type { CurrencyCode } from '@/utils/money'

export default function SettingsScreen() {
  const { display, setDisplay, options, base, rates } = useCurrency()
  const { user, logout, error: authError } = useAuth()
  const { isBannerVisible } = useConnectionStatus()
  const [currencyError, setCurrencyError] = useState<string | null>(null)
  const [savingCurrency, setSavingCurrency] = useState(false)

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

  const initial = (user?.name ?? 'P').trim().charAt(0).toUpperCase()
  const rate = rates[display].toLocaleString('en-US', { maximumFractionDigits: 4 })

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

          <StickyNote label="how this works" tone="info">
            This changes display only. Existing entries keep their original currency and
            amount. Switching {display} to another currency shows the same entries
            converted — it never rewrites or double-converts them.
          </StickyNote>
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
