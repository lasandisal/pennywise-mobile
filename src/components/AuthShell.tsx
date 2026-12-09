/**
 * AuthShell — the opening page of the ledger.
 *
 * Shared by sign in, registration, verification and password recovery so the
 * whole entry experience is one calm, consistent masthead + paper card.
 */

import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { PaperTexture } from './PaperTexture'
import { PaperCard } from './PaperCard'
import { WashiTape } from './WashiTape'
import { AppText } from './AppText'
import { Colophon } from './Colophon'
import { colors, spacing } from '../theme/native'

type AuthShellProps = {
  title: string
  subtitle: string
  children: React.ReactNode
  tape?: 'gold' | 'rose' | 'sage' | 'coffee'
}

export function AuthShell({ title, subtitle, children, tape = 'gold' }: AuthShellProps) {
  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <PaperTexture />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}
        >
          <View style={styles.column}>
            <View style={styles.masthead}>
              <View style={styles.photoFrame}>
                <Image
                  source={require('../../assets/images/icon.png')}
                  accessibilityLabel="Pennywise app icon"
                  resizeMode="contain"
                  style={styles.photo}
                />
                <WashiTape colour="rose" position="top-centre" rotate={-5} width={54} />
              </View>

              <AppText variant="label" align="center" style={{ marginTop: spacing.md }}>
                A pocket money journal
              </AppText>
              <AppText variant="display" align="center" style={styles.wordmark}>
                Pennywise
              </AppText>
              <View style={styles.ornament}>
                <View style={styles.ornamentRule} />
                <AppText variant="handSmall" tone="coffee">
                  est. 2026
                </AppText>
                <View style={styles.ornamentRule} />
              </View>

              <AppText variant="title" align="center" style={{ marginTop: spacing.xs }}>
                {title}
              </AppText>
              <AppText variant="hand" align="center" tone="muted">
                {subtitle}
              </AppText>
            </View>

            <PaperCard
              layered
              tape={tape}
              tapePosition="top-right"
              style={{ padding: spacing.xl, paddingTop: spacing.xxl, gap: spacing.lg }}
            >
              {children}
            </PaperCard>

            <View style={styles.footer}>
              <AppText variant="caption" align="center">
                Small entries, kept faithfully, add up to a story.
              </AppText>
              <View style={{ marginTop: spacing.md }}>
                <Colophon />
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.parchment,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
  },
  column: {
    width: '100%',
    maxWidth: 460,
  },
  masthead: {
    alignItems: 'center',
    marginBottom: spacing.xxl,
  },
  photoFrame: {
    padding: 7,
    paddingBottom: 18,
    backgroundColor: colors.cream,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 2,
    transform: [{ rotate: '-2deg' }],
  },
  photo: {
    width: 78,
    height: 78,
    borderRadius: 2,
  },
  wordmark: {
    fontSize: 36,
    lineHeight: 42,
    letterSpacing: 0.6,
    marginTop: 1,
  },
  ornament: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    width: 168,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  ornamentRule: {
    flex: 1,
    height: 1,
    backgroundColor: colors.ruleStrong,
    opacity: 0.5,
  },
  footer: {
    marginTop: spacing.xl,
    alignItems: 'center',
  },
})
