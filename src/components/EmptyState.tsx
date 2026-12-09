/**
 * EmptyState — a quiet page waiting to be filled.
 */

import { StyleSheet, Text, View } from 'react-native'
import { colors, fonts, spacing } from '../theme/native'
import { CoffeeRing } from './PaperTexture'
import { Icon } from './Icons'

type EmptyStateProps = {
  message: string
  caption?: string
}

export function EmptyState({ message, caption }: EmptyStateProps) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.mark}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <CoffeeRing size={84} opacity={0.18} />
        </View>
        <Icon name="pen" size={26} color={colors.burgundy} strokeWidth={1.4} />
      </View>
      <Text style={styles.message}>{message}</Text>
      {caption ? <Text style={styles.caption}>{caption}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xxxl,
    width: '100%',
  },
  mark: {
    width: 84,
    height: 84,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  message: {
    fontFamily: fonts.handBold,
    fontSize: 21,
    lineHeight: 24,
    color: colors.inkSoft,
    textAlign: 'center',
  },
  caption: {
    fontFamily: fonts.body,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.inkMuted,
    textAlign: 'center',
    maxWidth: 280,
  },
})
