/**
 * Settings — display currency and the signed-in reader's details.
 * Mirrors the web app's SettingsPage.
 */

import { useCallback, Fragment } from 'react'
import {
  ScrollView,
  View,
  Text,
  StatusBar,
  TouchableOpacity,
} from 'react-native'

import { useCurrency } from '@/context/CurrencyContext'
import { useAuth } from '@/context/AuthContext'
import { PaperCard, InkButton, StickyNote } from '@/components'
import { colors, fonts, spacing } from '@/theme/native'
import type { CurrencyCode } from '@/utils/money'

export default function SettingsScreen() {
  const { display, setDisplay, options, base, rates } = useCurrency()
  const { user, logout } = useAuth()

  const handleCurrencyPress = useCallback((code: CurrencyCode) => {
    setDisplay(code)
  }, [setDisplay])

  return (
    <Fragment>
      <StatusBar barStyle="auto" />
      <ScrollView
      style={{ flex: 1, backgroundColor: colors.parchment }}
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
    >
      {/* Currency card */}
      <PaperCard style={{ padding: spacing.lg, gap: spacing.md }}>
        <Text style={{
          fontFamily: fonts.systemDisplay,
          fontSize: 20,
          fontWeight: 'bold',
          color: colors.ink,
        }}>
          Display currency
        </Text>
        <Text style={{
          fontFamily: fonts.systemHand,
          fontSize: 16,
          color: colors.dustyText,
          marginTop: 2,
        }}>
          Choose how amounts are shown across your pages
        </Text>

        <View style={{ marginTop: spacing.md, flexWrap: 'wrap', gap: spacing.sm }}>
          {(Object.keys(options) as CurrencyCode[]).map((code) => {
            const option = options[code]
            const selected = code === display
            return (
              <TouchableOpacity
                key={code}
                onPress={() => handleCurrencyPress(code)}
                style={{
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
                    <Text style={{ fontSize: 13, color: colors.ink, fontFamily: fonts.systemBody }}>
                      {code}
                    </Text>
                    <Text style={{
                      fontSize: 11,
                      color: `${colors.inkSoft}b3`,
                      fontFamily: fonts.systemHand,
                    }}>
                      {option.name}
                    </Text>
                  </View>
                </View>
                <Text style={{
                  fontSize: 14,
                  fontFamily: fonts.systemHand,
                  color: selected ? colors.rustText : `${colors.inkSoft}99`,
                }}>
                  {selected ? '✓ In use' : 'Use this'}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>

        <View style={{ marginTop: spacing.md }}>
          <StickyNote label="How this works" tone="info">
            This changes display only. Existing entries keep their original currency
            and amount in the database. Changing USD to LKR shows the same entries
            converted to rupees — it does not rewrite or double-convert them.
          </StickyNote>
        </View>

        <View style={{ marginTop: spacing.lg, borderTopWidth: 1, borderColor: `${colors.ink}25`, borderStyle: 'dashed', paddingTop: spacing.lg, flexDirection: 'row', gap: spacing.lg }}>
          <View style={{ gap: spacing.sm }}>
            <Text style={{ fontFamily: fonts.systemHand, fontSize: 14, color: colors.dustyText }}>
              Base
            </Text>
            <Text style={{ fontSize: 13, color: colors.ink, fontFamily: fonts.systemBody }}>
              {base}
            </Text>
          </View>
          <View style={{ gap: spacing.sm }}>
            <Text style={{ fontFamily: fonts.systemHand, fontSize: 14, color: colors.dustyText }}>
              1 USD buys
            </Text>
            <Text style={{ fontSize: 13, color: colors.ink, fontFamily: fonts.systemBody }}>
              {rates[display].toLocaleString('en-US', { maximumFractionDigits: 4 })} {display}
            </Text>
          </View>
        </View>
      </PaperCard>

      {/* User card */}
      <PaperCard style={{ padding: spacing.lg, gap: spacing.md }}>
        <Text style={{
          fontFamily: fonts.systemDisplay,
          fontSize: 20,
          fontWeight: 'bold',
          color: colors.ink,
        }}>
          The one keeping this ledger
        </Text>
        <Text style={{ marginTop: 4, fontSize: 16, color: colors.ink, fontFamily: fonts.systemBody }}>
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

        <Text style={{
          marginTop: spacing.sm,
          fontSize: 11,
          color: `${colors.inkSoft}b3`,
        }}>
          Signing out clears the stored token. Your entries stay exactly where they are.
        </Text>
      </PaperCard>
    </ScrollView>
    </Fragment>
  )
}
