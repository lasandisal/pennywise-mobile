import { Text, View } from 'react-native'

import { colors, fonts, spacing } from '@/theme/native'

export function OfflineBanner() {
  return (
    <View
      accessibilityRole="alert"
      style={{
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        backgroundColor: colors.rust,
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
