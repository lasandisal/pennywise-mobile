/**
 * InkButton — ticket-stub styled button for primary actions.
 */

import { StyleSheet, TouchableOpacity, Text } from 'react-native'
import { colors, fonts, spacing } from '../theme/native'

type InkButtonProps = {
  children: React.ReactNode
  onPress?: () => void
  variant?: 'primary' | 'quiet'
  disabled?: boolean
  style?: any
}

export function InkButton({
  children,
  onPress,
  variant = 'quiet',
  disabled = false,
  style,
  ...props
}: InkButtonProps) {
  const isPrimary = variant === 'primary'

  return (
    <TouchableOpacity
      style={[
        {
          backgroundColor: isPrimary ? colors.rust : colors.cream,
          borderWidth: 1,
          borderColor: isPrimary ? colors.rustText : colors.ink,
          borderRadius: 2,
          padding: spacing.md,
          alignItems: 'center',
          opacity: disabled ? 0.5 : 1,
          elevation: disabled ? 0 : 2,
        },
        style,
      ]}
      onPress={onPress}
      disabled={disabled}
      {...props}
    >
      <Text style={{ color: isPrimary ? colors.cream : colors.ink, fontSize: 14 }}>
        {children}
      </Text>
    </TouchableOpacity>
  )
}
