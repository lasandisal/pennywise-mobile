/**
 * AppText — one typographic component with a small, closed set of variants.
 *
 * Screens use it instead of hand-rolling font families, sizes and weights, which
 * is what keeps every page in the journal reading the same.
 */

import { Text, type TextProps, type TextStyle } from 'react-native'
import { colors, type } from '@/theme/native'

type Variant =
  | 'display'
  | 'title'
  | 'subtitle'
  | 'heading'
  | 'body'
  | 'bodySmall'
  | 'caption'
  | 'label'
  | 'hand'
  | 'handSmall'
  | 'amount'
  | 'amountMedium'
  | 'amountSmall'

type Tone =
  | 'ink'
  | 'soft'
  | 'muted'
  | 'faint'
  | 'burgundy'
  | 'sage'
  | 'gold'
  | 'coffee'
  | 'cream'
  | 'rose'

const toneColor: Record<Tone, string> = {
  ink: colors.ink,
  soft: colors.inkSoft,
  muted: colors.inkMuted,
  faint: colors.inkFaint,
  burgundy: colors.burgundy,
  sage: colors.sageInk,
  gold: colors.goldInk,
  coffee: colors.coffee,
  cream: colors.cream,
  rose: colors.rose,
}

export type AppTextProps = TextProps & {
  variant?: Variant
  tone?: Tone
  align?: TextStyle['textAlign']
  style?: TextStyle | TextStyle[]
}

const defaultTone: Partial<Record<Variant, Tone>> = {
  body: 'ink',
  bodySmall: 'soft',
  caption: 'muted',
  label: 'coffee',
  hand: 'coffee',
  handSmall: 'coffee',
}

export function AppText({
  variant = 'body',
  tone,
  align,
  style,
  children,
  ...props
}: AppTextProps) {
  const base = type[variant] as TextStyle
  const resolvedTone = tone ?? defaultTone[variant]

  return (
    <Text
      {...props}
      style={[
        base,
        resolvedTone ? { color: toneColor[resolvedTone] } : null,
        align ? { textAlign: align } : null,
        style,
      ]}
    >
      {children}
    </Text>
  )
}
