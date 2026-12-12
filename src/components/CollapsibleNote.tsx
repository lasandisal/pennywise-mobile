/**
 * CollapsibleNote — long, static help text kept folded until the reader asks for it.
 *
 * Warnings, errors, and immediate confirmations stay visible via StickyNote; this
 * component is only for the evergreen "how this works" margin notes.
 */

import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import { colors, fonts, spacing } from '../theme/native'
import { Icon } from './Icons'
import { StickyNote } from './StickyNote'

type CollapsibleNoteProps = {
  children: React.ReactNode
  label?: string
}

export function CollapsibleNote({ children, label = 'note' }: CollapsibleNoteProps) {
  const [open, setOpen] = useState(false)

  if (open) {
    return (
      <View style={{ gap: spacing.xs }}>
        <StickyNote label={label} tone="info">
          {children}
        </StickyNote>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Hide note: ${label}`}
          accessibilityState={{ expanded: true }}
          hitSlop={8}
          onPress={() => setOpen(false)}
          style={({ pressed }) => ({
            alignSelf: 'flex-end',
            paddingVertical: spacing.xxs,
            opacity: pressed ? 0.55 : 1,
          })}
        >
          <Text
            style={{
              fontFamily: fonts.hand,
              fontSize: 13,
              color: colors.coffee,
              textDecorationLine: 'underline',
            }}
          >
            fold the note away
          </Text>
        </Pressable>
      </View>
    )
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Read note: ${label}`}
      accessibilityState={{ expanded: false }}
      hitSlop={6}
      onPress={() => setOpen(true)}
      style={({ pressed }) => ({
        alignItems: 'center',
        alignSelf: 'flex-start',
        flexDirection: 'row',
        gap: spacing.xs,
        minHeight: 36,
        opacity: pressed ? 0.55 : 1,
        paddingRight: spacing.sm,
        paddingVertical: spacing.xxs,
      })}
    >
      <Icon name="note" size={14} color={colors.sageInk} strokeWidth={1.7} />
      <Text
        style={{
          fontFamily: fonts.hand,
          fontSize: 14,
          color: colors.inkSoft,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          fontFamily: fonts.body,
          fontSize: 11,
          color: colors.coffee,
          textDecorationLine: 'underline',
        }}
      >
        read note
      </Text>
      <Icon name="chevron-down" size={13} color={colors.coffee} strokeWidth={1.7} />
    </Pressable>
  )
}
