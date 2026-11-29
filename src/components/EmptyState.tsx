/**
 * "Nothing pinned yet. Your first page is waiting."
 * Mirrors the web app's EmptyState.
 */

import { StyleSheet, View, Text } from 'react-native'
import { colors, fonts, spacing } from '../theme/native'

type EmptyStateProps = {
  message: string
  caption?: string
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 48,
    width: '100%',
  },
  icon: {
    fontFamily: fonts.systemHand,
    fontSize: 64,
    color: `${colors.rust}80`,
  },
  message: {
    fontFamily: fonts.systemHand,
    fontSize: 24,
    color: colors.inkSoft,
    textAlign: 'center',
  },
  caption: {
    fontSize: 13,
    color: `${colors.inkSoft}cc`,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 18,
  },
})

export function EmptyState({ message, caption }: EmptyStateProps) {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.icon}>✎</Text>
      <Text style={styles.message}>{message}</Text>
      {caption ? <Text style={styles.caption}>{caption}</Text> : null}
    </View>
  )
}
