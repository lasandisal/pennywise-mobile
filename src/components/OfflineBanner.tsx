import { Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { colors, fonts, spacing } from '@/theme/native'

export function OfflineBanner({
  mode,
}: {
  mode: 'offline' | 'online'
}) {
  const insets = useSafeAreaInsets()
  const isOnline = mode === 'online'

  return (
    <View
      accessibilityRole="alert"
      style={{
        paddingHorizontal: spacing.md,
        paddingTop: insets.top + spacing.xs,
        paddingBottom: spacing.sm,
        backgroundColor: isOnline ? colors.online : colors.offline,
      }}
    >
      <Text
        style={{
          color: colors.cream,
          fontFamily: fonts.systemBody,
          fontSize: 13,
          textAlign: 'center',
        }}
      >
        {isOnline
          ? 'You’re back online. Syncing your data.'
          : 'You’re offline. Saved pages stay available; changes will sync when you reconnect.'}
      </Text>
    </View>
  )
}
