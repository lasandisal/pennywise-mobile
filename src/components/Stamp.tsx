/**
 * Stamp — rubber-stamp category badge.
 */

import { StyleSheet, Text, View } from 'react-native'
import { colors, fonts, spacing } from '../theme/native'

type StampProps = {
  children: React.ReactNode
  tone: 'rust' | 'sage' | 'dusty' | 'mustard'
}

export function Stamp({ children, tone }: StampProps) {
  return (
    <View style={[
      {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderWidth: 1,
        borderRadius: 1,
        borderColor: colors[tone],
        opacity: 0.85,
        transform: [{ rotate: '-2deg' }],
      },
    ]}>
      <Text style={{
        fontSize: 11,
        color: colors[tone],
        fontFamily: fonts.systemHand,
        letterSpacing: 0.5,
        textTransform: 'uppercase',
      }}>
        {children}
      </Text>
    </View>
  )
}
