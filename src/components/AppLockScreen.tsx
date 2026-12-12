/**
 * AppLockScreen — the vintage seal that covers the journal while it is locked.
 *
 * The screen is deliberately opaque and full-bleed: nothing from the ledger
 * peeks around it. It sits above the navigator, so a notification or deep link
 * can still navigate underneath, but the reader only sees the seal until the
 * phone confirms who they are.
 */

import { useEffect } from 'react'
import {
  ActivityIndicator,
  BackHandler,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaView } from 'react-native-safe-area-context'

import { AppText } from './AppText'
import { Icon } from './Icons'
import { InkButton } from './InkButton'
import { PaperCard } from './PaperCard'
import { CoffeeRing, PaperTexture } from './PaperTexture'
import { Stamp } from './Stamp'
import { StickyNote } from './StickyNote'
import { useAuth } from '@/context/AuthContext'
import { useAppLock } from '@/context/AppLockContext'
import { colors, layout, spacing } from '@/theme/native'

export function AppLockScreen() {
  const { sessionOrigin } = useAuth()
  const {
    locked,
    checking,
    authenticating,
    error,
    authLabel,
    unlock,
  } = useAppLock()

  const visible =
    Platform.OS !== 'web' &&
    (locked || (checking && sessionOrigin === 'restored'))

  useEffect(() => {
    if (!visible || Platform.OS === 'web') return

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => true,
    )

    return () => subscription.remove()
  }, [visible])

  if (!visible) return null

  return (
    <Modal
      visible
      animationType="none"
      presentationStyle="fullScreen"
      onRequestClose={() => undefined}
      hardwareAccelerated
    >
      <View
        style={styles.overlay}
        accessibilityViewIsModal
        importantForAccessibility="yes"
      >
        <StatusBar style="dark" />
        <PaperTexture opacity={0.9} />
        <SafeAreaView edges={['top', 'right', 'bottom', 'left']} style={styles.safe}>
          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <PaperCard
              layered
              torn
              tape="rose"
              tapePosition="top-left"
              tapeLabel="private"
              style={styles.card}
            >
              <View style={styles.sealWrap}>
                <CoffeeRing size={102} opacity={0.2} />
                <View style={styles.waxSeal}>
                  <Icon name="seal" size={38} color={colors.cream} strokeWidth={1.3} />
                </View>
              </View>

              <Stamp tone="burgundy" style={{ alignSelf: 'center' }}>
                sealed
              </Stamp>

              <AppText
                variant="display"
                align="center"
                style={{ fontSize: 27, lineHeight: 33 }}
              >
                The ledger is closed.
              </AppText>

              <AppText variant="hand" align="center" style={styles.whisper}>
                Only the keeper may turn this page.
              </AppText>

              {checking && !locked ? (
                <View style={styles.checking}>
                  <ActivityIndicator size="small" color={colors.burgundy} />
                  <AppText variant="caption" align="center">
                    finding the key…
                  </AppText>
                </View>
              ) : (
                <>
                  <AppText variant="bodySmall" align="center">
                    Unlock with {authLabel}.
                  </AppText>

                  <InkButton
                    variant="primary"
                    icon="key"
                    onPress={() => void unlock()}
                    disabled={authenticating}
                    style={styles.unlockButton}
                  >
                    {authenticating ? 'Checking the seal…' : 'Unlock the ledger'}
                  </InkButton>
                </>
              )}

              {error ? (
                <StickyNote label="still closed" tone="warn">
                  {error}
                </StickyNote>
              ) : null}

              <AppText variant="handSmall" align="center" tone="faint">
                your pages are waiting exactly where you left them
              </AppText>
            </PaperCard>

            <AppText
              variant="caption"
              align="center"
              tone="faint"
              style={styles.privacyNote}
            >
              Your face, fingerprint, and passcode never leave your phone.
            </AppText>
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    zIndex: 100,
    elevation: 100,
    backgroundColor: colors.parchment,
  },
  safe: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: layout.screenPadding,
    gap: spacing.md,
  },
  card: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    padding: spacing.xxl,
    paddingTop: spacing.xxxl,
    gap: spacing.md,
    alignItems: 'center',
  },
  sealWrap: {
    width: 102,
    height: 102,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waxSeal: {
    position: 'absolute',
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: colors.burgundy,
    borderWidth: 3,
    borderColor: colors.burgundyDeep,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.shadowPaperLift,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 4,
  },
  whisper: {
    fontSize: 23,
    lineHeight: 29,
  },
  checking: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  unlockButton: {
    alignSelf: 'stretch',
    marginTop: spacing.xs,
  },
  privacyNote: {
    marginTop: spacing.sm,
  },
})
