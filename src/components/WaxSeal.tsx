/**
 * The round press-and-go button used for the primary "pin" action.
 * Mirrors the web app's WaxSeal.
 */

import { StyleSheet, TouchableOpacity, type TouchableOpacityProps, Text } from 'react-native'
import { colors, fonts, spacing } from '../theme/native'

type WaxSealProps = TouchableOpacityProps & {
  label?: string
  title: string
}

const styles = StyleSheet.create({
  seal: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 2,
    borderColor: colors.rustText,
    backgroundColor: colors.rust,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  sealDisabled: {
    opacity: 0.55,
  },
  label: {
    color: colors.cream,
    fontFamily: fonts.systemDisplay,
    fontWeight: '700',
    fontSize: 13,
    textAlign: 'center',
  },
})

export function WaxSeal({
  children,
  label = 'Pin',
  onPress,
  disabled = false,
  title,
  style,
  ...props
}: WaxSealProps) {
  return (
    <TouchableOpacity
      style={[styles.seal, disabled && styles.sealDisabled, style]}
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={title}
      {...props}
    >
      <Text style={styles.label}>{children ?? label}</Text>
    </TouchableOpacity>
  )
}
