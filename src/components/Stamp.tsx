/**
 * A rubber-stamp category badge.
 * Mirrors the web app's Stamp.
 */

import { StyleSheet, Text, View } from 'react-native'
import { colors, fonts, spacing } from '../theme/native'

type StampProps = {
  children: React.ReactNode
  tone: 'rust' | 'sage' | 'dusty' | 'mustard'
}

const TONE: Record<StampProps['tone'], string> = {
  rust: colors.rustText,
  sage: colors.sageText,
  dusty: colors.dustyText,
  mustard: '#8a6420',
}

const styles = StyleSheet.create({
  base: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1.5,
    borderRadius: 2,
    opacity: 0.85,
    transform: [{ rotate: '-2.5deg' }],
  },
  text: {
    fontFamily: fonts.systemBody,
    fontSize: 11,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
})

export function Stamp({ children, tone }: StampProps) {
  return (
    <View style={[styles.base, { borderColor: TONE[tone] }]}>
      <Text style={[styles.text, { color: TONE[tone] }]}>{children}</Text>
    </View>
  )
}
