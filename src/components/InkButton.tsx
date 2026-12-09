/**
 * InkButton — a vintage label you can press.
 *
 * Primary actions are cut from burgundy paper; secondary actions are cream
 * labels with a dashed keyline; ghost actions read as handwritten margin links.
 * A 46pt minimum height keeps every control comfortably tappable.
 */

import { Text, TouchableOpacity, View, type StyleProp, type ViewStyle } from 'react-native'
import { colors, fonts, radius, shadows, spacing } from '../theme/native'
import { Icon, type IconName } from './Icons'

type Variant = 'primary' | 'secondary' | 'quiet' | 'ghost' | 'danger'

type InkButtonProps = {
  children: React.ReactNode
  onPress?: () => void
  variant?: Variant
  disabled?: boolean
  icon?: IconName
  style?: StyleProp<ViewStyle>
  textStyle?: object
}

const palette: Record<
  Variant,
  { bg: string; border: string; text: string; dashed?: boolean; keyline?: string }
> = {
  primary: {
    bg: colors.burgundy,
    border: colors.burgundyDeep,
    text: colors.cream,
    keyline: 'rgba(255, 249, 239, 0.34)',
  },
  secondary: {
    bg: colors.cream,
    border: colors.mahogany,
    text: colors.mahogany,
    keyline: colors.rule,
  },
  quiet: {
    bg: colors.parchmentDeep,
    border: colors.rule,
    text: colors.inkSoft,
  },
  ghost: {
    bg: 'transparent',
    border: 'transparent',
    text: colors.burgundy,
    dashed: true,
  },
  danger: {
    bg: colors.roseTint,
    border: colors.burgundy,
    text: colors.burgundyDeep,
    keyline: colors.rose,
  },
}

export function InkButton({
  children,
  onPress,
  variant = 'secondary',
  disabled = false,
  icon,
  style,
  textStyle,
  ...props
}: InkButtonProps) {
  const tone = palette[variant]
  const isPrimary = variant === 'primary'
  const isGhost = variant === 'ghost'

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.sm,
          minHeight: isGhost ? 36 : 46,
          paddingVertical: isGhost ? spacing.xs : 11,
          paddingHorizontal: isGhost ? spacing.xs : spacing.xl,
          borderRadius: radius.md,
          backgroundColor: tone.bg,
          borderWidth: isGhost ? 0 : 1,
          borderColor: tone.border,
          opacity: disabled ? 0.45 : 1,
          ...(isGhost ? {} : isPrimary ? shadows.lift : shadows.paper),
        },
        style,
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.82}
      {...props}
    >
      {tone.keyline && !isGhost ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 3,
            left: 3,
            right: 3,
            bottom: 3,
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: tone.keyline,
            borderRadius: radius.sm,
          }}
        />
      ) : null}
      {icon ? <Icon name={icon} size={16} color={tone.text} strokeWidth={1.8} /> : null}
      <Text
        numberOfLines={1}
        style={[
          {
            fontFamily: fonts.bodySemi,
            fontSize: 13.5,
            letterSpacing: 0.35,
            color: tone.text,
          },
          textStyle,
        ]}
      >
        {children}
      </Text>
    </TouchableOpacity>
  )
}
