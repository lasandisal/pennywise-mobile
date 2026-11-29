/**
 * A ticket-stub button. Primary actions read "Pin it" or "Add to the ledger".
 * Mirrors the web app's InkButton.
 */

import { StyleSheet, TouchableOpacity, type TouchableOpacityProps, Text } from 'react-native'
import { colors, fonts, spacing } from '../theme/native'

type InkButtonProps = TouchableOpacityProps & {
  variant?: 'primary' | 'quiet'
  title?: string
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderRadius: 3,
    paddingVertical: 8,
    paddingHorizontal: 16,
    minHeight: 40,
    gap: 6,
    elevation: 2,
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
  },
  baseDisabled: {
    opacity: 0.5,
  },
  primary: {
    backgroundColor: colors.rust,
    borderColor: colors.rustText,
  },
  primaryText: {
    color: colors.cream,
    fontFamily: fonts.systemBody,
    fontSize: 13,
    letterSpacing: 0.5,
  },
  quiet: {
    backgroundColor: colors.cream,
    borderColor: colors.ink,
  },
  quietText: {
    color: colors.ink,
    fontFamily: fonts.systemBody,
    fontSize: 13,
    letterSpacing: 0.5,
  },
  disabled: {
    opacity: 0.5,
  },
})

export function InkButton({
  children,
  onPress,
  variant = 'quiet',
  disabled = false,
  title,
  style,
  ...props
}: InkButtonProps) {
  const isPrimary = variant === 'primary'

  return (
    <TouchableOpacity
      style={[
        styles.base,
        isPrimary ? styles.primary : styles.quiet,
        disabled && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={title}
      {...props}
    >
      <Text
        style={isPrimary ? styles.primaryText : styles.quietText}
      >
        {children}
      </Text>
    </TouchableOpacity>
  )
}
