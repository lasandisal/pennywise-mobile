/**
 * StickyNote — a small note left in the margin.
 *
 * Used only for transient messages (offline, errors, confirmations), never for
 * primary content, so it can afford a warmer paper tint and a handwritten label.
 */

import { Text, View } from 'react-native'
import { colors, fonts, radius, spacing } from '../theme/native'
import { WashiTape } from './WashiTape'

type StickyNoteProps = {
  children: React.ReactNode
  label?: string
  tone?: 'warn' | 'info'
}

export function StickyNote({ children, label = 'note', tone = 'info' }: StickyNoteProps) {
  const warn = tone === 'warn'
  const accent = warn ? colors.burgundy : colors.sageInk
  const paper = warn ? colors.goldTint : colors.sageTint

  return (
    <View
      accessibilityRole={warn ? 'alert' : undefined}
      style={{
        backgroundColor: paper,
        borderWidth: 1,
        borderColor: warn ? colors.rose : colors.sage,
        borderLeftWidth: 4,
        borderLeftColor: accent,
        borderRadius: radius.sm,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
        position: 'relative',
      }}
    >
      <WashiTape colour={warn ? 'rose' : 'sage'} position="top-right" width={52} rotate={3} />
      <Text
        style={{
          fontFamily: fonts.handBold,
          fontSize: 15,
          lineHeight: 17,
          color: accent,
          marginBottom: 2,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          fontFamily: fonts.body,
          fontSize: 12.5,
          lineHeight: 18,
          color: colors.inkSoft,
        }}
      >
        {children}
      </Text>
    </View>
  )
}
