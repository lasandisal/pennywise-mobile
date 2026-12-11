import { StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { colors, fonts, spacing } from '@/theme/native'
import { Icon } from './Icons'

export function OfflineBanner({ mode }: { mode: 'offline' | 'online' }) {
  const insets = useSafeAreaInsets()
  const isOnline = mode === 'online'
  const accent = isOnline ? colors.sageInk : colors.burgundyDeep

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.bar,
        {
          paddingTop: insets.top + spacing.xs,
          backgroundColor: isOnline ? colors.sageTint : colors.goldTint,
        },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: accent }]} />
      <Icon name={isOnline ? 'check' : 'book'} size={14} color={accent} />
      <Text style={[styles.text, { color: accent }]}>
        {isOnline
          ? 'Back online — syncing your pages.'
          : 'Offline — saved pages stay open; queued ledger entries sync when you reconnect.'}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.rule,
    borderStyle: 'dashed',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    flexShrink: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: 11.5,
    lineHeight: 16,
    textAlign: 'center',
  },
})
