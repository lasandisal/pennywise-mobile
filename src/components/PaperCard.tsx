/**
 * PaperCard — a sheet of cream paper laid on the desk at a slight angle.
 * Mirrors the web app's `.paper-card` styling.
 */

import { StyleSheet, View } from 'react-native'
import { colors, spacing } from '../theme/native'

type PaperCardProps = {
  children: React.ReactNode
  tilt?: number
  tape?: 'rust' | 'sage' | 'dusty' | 'mustard'
  tapePosition?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'top-centre'
  tapeLabel?: string
  style?: any
}

export function PaperCard({ children, tilt = 0, tape, tapePosition, tapeLabel, style, ...props }: PaperCardProps) {
  return (
    <View
      style={[
        {
          backgroundColor: colors.cream,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 2,
          padding: spacing.md,
          transform: [{ rotate: `${tilt}deg` }],
          elevation: 3,
          shadowColor: colors.ink,
          shadowOffset: { width: 2, height: 3 },
          shadowOpacity: 0.12,
          shadowRadius: 12,
        },
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  )
}
