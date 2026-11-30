import { Image, StatusBar, Text, View } from 'react-native'
import { colors, fonts, spacing } from '../../theme/native'

interface LogoBannerProps {
  className?: string
  priority?: boolean
}

/**
 * The Pennywise mark — a simple header with the app name.
 * Falls back to text when the logo asset isn't available.
 */
export function LogoBanner({ className = '', priority = false }: LogoBannerProps) {
  return (
    <View style={{
      borderBottomWidth: 2,
      borderColor: `${colors.ink}40`,
      borderStyle: 'dashed',
      overflow: 'hidden',
      paddingVertical: spacing.lg,
      alignItems: 'center',
    }}>
      <Text style={{
        fontFamily: fonts.systemDisplay,
        fontSize: 28,
        fontWeight: '900',
        color: colors.ink,
      }}>
        Pennywise
      </Text>
      <Text style={{
        fontFamily: fonts.systemHand,
        fontSize: 14,
        color: colors.dustyText,
        marginTop: 4,
      }}>
        A pocket ledger, kept like a diary
      </Text>
    </View>
  )
}
