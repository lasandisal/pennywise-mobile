import { Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { colors, fonts, spacing } from '@/theme/native'

export function OfflineBanner() {
  const insets = useSafeAreaInsets()

  return (
    <View
      accessibilityRole="alert"
      style={{
        paddingHorizontal: spacing.md,
        paddingTop: insets.top + spacing.xs,
        paddingBottom: spacing.sm,
        backgroundColor: colors.offline,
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
        You’re offline. Saved pages stay available; changes will sync when you reconnect.
      </Text>
    </View>
  )
}
