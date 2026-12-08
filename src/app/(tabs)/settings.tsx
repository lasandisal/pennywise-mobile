/**
 * Settings — display currency and the signed-in reader's details.
 * Mirrors the web app's SettingsPage.
 */

import { useCallback, useState } from 'react'
import {
  ScrollView,
  View,
  Text,
  TouchableOpacity,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useCurrency } from '@/context/CurrencyContext'
import { useAuth } from '@/context/AuthContext'
import { useConnectionStatus } from '@/hooks/useConnectionStatus'
import { PaperCard, InkButton, StickyNote } from '@/components'
import { colors, fonts, spacing } from '@/theme/native'
import type { CurrencyCode } from '@/utils/money'

export default function SettingsScreen() {
  const { display, setDisplay, options, base, rates } = useCurrency()
  const { user, logout } = useAuth()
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

  return (
    <SafeAreaView edges={isBannerVisible ? [] : ['top']} style={{ flex: 1, backgroundColor: colors.parchment }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
      >
        <PaperCard style={{ padding: spacing.lg, gap: spacing.md }}>
          <Text
            style={{
              fontFamily: fonts.systemDisplay,
              fontSize: 20,
              fontWeight: 'bold',
              color: colors.ink,
            }}
          >
            Display currency
          </Text>
          <Text
            style={{
              fontFamily: fonts.systemHand,
              fontSize: 16,
              color: colors.dustyText,
              marginTop: 2,
            }}
          >
            Choose how amounts are shown across your pages
          </Text>

          <View
            style={{
              marginTop: spacing.md,
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: spacing.sm,
            }}
          >
            {(Object.keys(options) as CurrencyCode[]).map((code) => {
              const option = options[code]
              const selected = code === display
              return (
                <TouchableOpacity
                  key={code}
                  onPress={() => void handleCurrencyPress(code)}
                  disabled={savingCurrency}
                  style={{
                    flexGrow: 1,
                    flexBasis: '46%',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderWidth: 2,
                    borderStyle: 'dashed',
                    borderColor: selected ? colors.rust : `${colors.ink}25`,
                    backgroundColor: selected ? `${colors.rust}1a` : `${colors.cream}60`,
                    padding: spacing.md,
                    borderRadius: 2,
                    minWidth: 140,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                    <Text style={{ fontSize: 18, color: colors.inkSoft }}>
                      {option.symbol}
                    </Text>
                    <View>
                      <Text
                        style={{
                          fontSize: 13,
                          color: colors.ink,
                          fontFamily: fonts.systemBody,
                        }}
                      >
                        {code}
                      </Text>
                      <Text
                        style={{
                          fontSize: 11,
                          color: `${colors.inkSoft}b3`,
                          fontFamily: fonts.systemHand,
                        }}
                      >
                        {option.name}
                      </Text>
                    </View>
                  </View>
                  <Text
                    style={{
                      fontSize: 13,
                      fontFamily: fonts.systemHand,
                      color: selected ? colors.rustText : `${colors.inkSoft}99`,
                    }}
                  >
                    {selected ? '✓ In use' : 'Use'}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>

          {currencyError ? (
            <StickyNote label="currency preference not saved" tone="warn">
              {currencyError}
            </StickyNote>
          ) : null}

          <View style={{ marginTop: spacing.md }}>
            <StickyNote label="How this works" tone="info">
              This changes display only. Existing entries keep their original currency
              and amount in the database. Changing USD to LKR shows the same entries
              converted to rupees — it does not rewrite or double-convert them.
            </StickyNote>
          </View>

          <View
            style={{
              marginTop: spacing.lg,
              borderTopWidth: 1,
              borderColor: `${colors.ink}25`,
              borderStyle: 'dashed',
              paddingTop: spacing.lg,
              flexDirection: 'row',
              gap: spacing.lg,
            }}
          >
            <View style={{ gap: spacing.sm }}>
              <Text
                style={{
                  fontFamily: fonts.systemHand,
                  fontSize: 14,
                  color: colors.dustyText,
                }}
              >
                Base
              </Text>
              <Text
                style={{
                  fontSize: 13,
                  color: colors.ink,
                  fontFamily: fonts.systemBody,
                }}
              >
                {base}
              </Text>
            </View>
            <View style={{ gap: spacing.sm }}>
              <Text
                style={{
                  fontFamily: fonts.systemHand,
                  fontSize: 14,
                  color: colors.dustyText,
                }}
              >
                1 USD buys
              </Text>
              <Text
                style={{
                  fontSize: 13,
                  color: colors.ink,
                  fontFamily: fonts.systemBody,
                }}
              >
                {rates[display].toLocaleString('en-US', { maximumFractionDigits: 4 })}{' '}
                {display}
              </Text>
            </View>
          </View>
        </PaperCard>

        <PaperCard style={{ padding: spacing.lg, gap: spacing.md }}>
          <Text
            style={{
              fontFamily: fonts.systemDisplay,
              fontSize: 20,
              fontWeight: 'bold',
              color: colors.ink,
            }}
          >
            The one keeping this ledger
          </Text>
          <Text
            style={{
              marginTop: 4,
              fontSize: 16,
              color: colors.ink,
              fontFamily: fonts.systemBody,
            }}
          >
            {user?.name}
          </Text>
          <Text style={{ marginTop: 2, fontSize: 13, color: colors.inkSoft }}>
            {user?.email}
          </Text>

          <View style={{ marginTop: spacing.lg }}>
            <InkButton variant="primary" onPress={logout}>
              Close the ledger
            </InkButton>
          </View>

          <Text
            style={{
              marginTop: spacing.sm,
              fontSize: 11,
              color: `${colors.inkSoft}b3`,
            }}
          >
            Signing out clears the stored token. Your entries stay exactly where they are.
          </Text>
        </PaperCard>
      </ScrollView>
    </SafeAreaView>
  )
}
