/**
 * Small paper controls: filter chips, segmented tabs and labelled fields.
 *
 * These are the only input primitives the app uses, so filters, forms and
 * pickers all share the same touch target, border weight and type scale.
 */

import { useState } from 'react'
import {
  Pressable,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native'
import { AppText } from './AppText'
import { Icon, type IconName } from './Icons'
import { colors, fonts, radius, spacing } from '../theme/native'

/* ── Chips ────────────────────────────────────────────────────────── */

export function Chip({
  label,
  active = false,
  onPress,
  icon,
  tone = 'burgundy',
  style,
}: {
  label: string
  active?: boolean
  onPress?: () => void
  icon?: IconName
  tone?: 'burgundy' | 'sage' | 'coffee' | 'gold'
  style?: StyleProp<ViewStyle>
}) {
  const tones = {
    burgundy: { ink: colors.burgundyDeep, tint: colors.expenseTint, border: colors.burgundy },
    sage: { ink: colors.sageInk, tint: colors.sageTint, border: colors.sageInk },
    coffee: { ink: colors.coffee, tint: colors.coffeeTint, border: colors.coffee },
    gold: { ink: colors.goldInk, tint: colors.goldTint, border: colors.goldInk },
  }[tone]

  return (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 5,
          minHeight: 36,
          paddingHorizontal: spacing.md,
          paddingVertical: 6,
          borderRadius: radius.sm,
          borderWidth: 1,
          borderColor: active ? tones.border : colors.border,
          backgroundColor: active ? tones.tint : colors.cream,
          opacity: pressed ? 0.7 : 1,
        },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={13} color={active ? tones.ink : colors.inkMuted} /> : null}
      <AppText
        variant="bodySmall"
        style={{
          fontFamily: active ? fonts.bodySemi : fonts.bodyMedium,
          fontSize: 12,
          lineHeight: 16,
          color: active ? tones.ink : colors.inkSoft,
        }}
      >
        {label}
      </AppText>
    </Pressable>
  )
}

/* ── Segmented tabs ───────────────────────────────────────────────── */

export function PaperTabs<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: readonly { value: T; label: string; icon?: IconName }[]
  value: T
  onChange: (next: T) => void
  style?: StyleProp<ViewStyle>
}) {
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          padding: 3,
          gap: 3,
          backgroundColor: colors.parchmentDeep,
          borderWidth: 1,
          borderColor: colors.ruleFaint,
          borderRadius: radius.md,
        },
        style,
      ]}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
              minHeight: 34,
              paddingHorizontal: spacing.sm,
              borderRadius: radius.sm,
              backgroundColor: active ? colors.cream : 'transparent',
              borderWidth: 1,
              borderColor: active ? colors.border : 'transparent',
            }}
          >
            {option.icon ? (
              <Icon
                name={option.icon}
                size={13}
                color={active ? colors.burgundy : colors.inkMuted}
              />
            ) : null}
            <AppText
              variant="bodySmall"
              style={{
                fontFamily: active ? fonts.bodySemi : fonts.bodyMedium,
                fontSize: 12,
                lineHeight: 16,
                color: active ? colors.burgundyDeep : colors.inkSoft,
              }}
            >
              {option.label}
            </AppText>
          </Pressable>
        )
      })}
    </View>
  )
}

/* ── Picker field ─────────────────────────────────────────────────── */

export function PickerField({
  label,
  value,
  accessibilityLabel,
  onPress,
  hint,
  containerStyle,
}: {
  label: string
  value: string
  accessibilityLabel: string
  onPress: () => void
  hint?: string
  containerStyle?: StyleProp<ViewStyle>
}) {
  return (
    <View style={[{ gap: 5 }, containerStyle]}>
      <AppText variant="label" tone="coffee">
        {label}
      </AppText>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => ({
          minHeight: 44,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: spacing.sm,
          borderBottomWidth: 1,
          borderBottomColor: colors.ruleStrong,
          paddingVertical: 7,
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <AppText variant="body" style={{ flex: 1 }}>
          {value}
        </AppText>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            paddingHorizontal: spacing.sm,
            paddingVertical: 2,
            borderRadius: radius.sm,
            backgroundColor: colors.parchmentDeep,
            borderWidth: 1,
            borderColor: colors.ruleFaint,
          }}
        >
          <AppText variant="caption" style={{ fontSize: 10 }}>
            change
          </AppText>
          <Icon name="chevron-down" size={12} color={colors.inkMuted} />
        </View>
      </Pressable>
      {hint ? <AppText variant="caption">{hint}</AppText> : null}
    </View>
  )
}

/* ── Text field ───────────────────────────────────────────────────── */

type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string
  error?: string
  hint?: string
  icon?: IconName
  prefix?: string
  emphasis?: 'normal' | 'amount'
  right?: React.ReactNode
  containerStyle?: StyleProp<ViewStyle>
}

export function TextField({
  label,
  error,
  hint,
  icon,
  prefix,
  emphasis = 'normal',
  right,
  containerStyle,
  onFocus,
  onBlur,
  multiline,
  ...inputProps
}: TextFieldProps) {
  const [focused, setFocused] = useState(false)
  const amount = emphasis === 'amount'

  return (
    <View style={[{ gap: 5 }, containerStyle]}>
      <AppText
        variant="label"
        tone={error ? 'burgundy' : focused ? 'burgundy' : 'coffee'}
      >
        {label}
      </AppText>

      <View
        style={{
          flexDirection: 'row',
          alignItems: multiline ? 'flex-start' : 'center',
          gap: spacing.sm,
          minHeight: amount ? 52 : 44,
          borderBottomWidth: focused ? 2 : 1,
          borderBottomColor: error
            ? colors.burgundy
            : focused
              ? colors.burgundy
              : colors.ruleStrong,
          paddingBottom: 2,
        }}
      >
        {icon ? <Icon name={icon} size={17} color={colors.inkMuted} /> : null}
        {prefix ? (
          <AppText
            variant={amount ? 'amountMedium' : 'bodySmall'}
            tone="muted"
            style={amount ? { marginRight: -2 } : undefined}
          >
            {prefix}
          </AppText>
        ) : null}
        <TextInput
          {...inputProps}
          multiline={multiline}
          placeholderTextColor={colors.inkFaint}
          onFocus={(event) => {
            setFocused(true)
            onFocus?.(event)
          }}
          onBlur={(event) => {
            setFocused(false)
            onBlur?.(event)
          }}
          style={{
            flex: 1,
            paddingVertical: multiline ? spacing.sm : 7,
            paddingTop: multiline ? spacing.sm : 7,
            minHeight: multiline ? 84 : amount ? 46 : 36,
            textAlignVertical: multiline ? 'top' : 'center',
            fontFamily: amount ? fonts.bodyBold : fonts.body,
            fontSize: amount ? 24 : 14.5,
            lineHeight: amount ? 30 : 20,
            letterSpacing: amount ? -0.3 : 0,
            fontVariant: amount ? ['tabular-nums'] : undefined,
            color: colors.ink,
          }}
        />
        {right}
      </View>

      {error ? (
        <AppText variant="bodySmall" tone="burgundy" style={{ fontSize: 11.5 }}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption">{hint}</AppText>
      ) : null}
    </View>
  )
}
