/**
 * StickyNote — pale mustard sticky note.
 */

import { StyleSheet, Text, View } from 'react-native'
import { colors, fonts, spacing } from '../theme/native'

type StickyNoteProps = {
  children: React.ReactNode
  label?: string
  tone?: 'warn' | 'info'
}

export function StickyNote({ children, label = 'note', tone = 'info' }: StickyNoteProps) {
  return (
    <View style={{
      backgroundColor: '#f6e3b4',
      borderWidth: 1,
      borderColor: colors.rustText,
      borderRadius: 2,
      padding: spacing.md,
      shadowColor: colors.ink,
      shadowOffset: { width: 2, height: 3 },
      shadowOpacity: 0.12,
      shadowRadius: 12,
      transform: [{ rotate: '-2deg' }],
    }}>
      <Text style={{
        fontSize: 11,
        color: tone === 'warn' ? colors.rustText : colors.dustyText,
        fontFamily: fonts.systemHand,
        marginBottom: spacing.sm,
      }}>
        {label}
      </Text>
      <Text style={{ fontSize: 13, color: colors.inkSoft }}>
        {children}
      </Text>
    </View>
  )
}
