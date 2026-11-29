/**
 * A pale mustard sticky note with a handwritten label.
 * Mirrors the web app's StickyNote.
 */

import { StyleSheet, View, Text } from 'react-native'
import { colors, fonts } from '../theme/native'

type StickyNoteProps = {
  children: React.ReactNode
  label?: string
  tone?: 'warn' | 'info'
}

const styles = StyleSheet.create({
  note: {
    backgroundColor: '#f6e3b4',
    borderWidth: 1.5,
    borderColor: colors.rustText,
    borderStyle: 'dashed',
    borderRadius: 2,
    padding: 12,
    elevation: 3,
    shadowColor: colors.ink,
    shadowOffset: { width: 2, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    transform: [{ rotate: '-0.6deg' }],
  },
  label: {
    fontFamily: fonts.systemHand,
    fontSize: 14,
    lineHeight: 1,
    marginBottom: 6,
  },
  labelWarn: {
    color: colors.rustText,
  },
  labelInfo: {
    color: colors.dustyText,
  },
  body: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.inkSoft,
  },
})

export function StickyNote({ children, label = 'note', tone = 'info' }: StickyNoteProps) {
  return (
    <View style={styles.note}>
      <Text style={[styles.label, tone === 'warn' ? styles.labelWarn : styles.labelInfo]}>
        {label}
      </Text>
      <Text style={styles.body}>{children}</Text>
    </View>
  )
}
