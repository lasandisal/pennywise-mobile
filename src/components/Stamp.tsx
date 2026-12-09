/**
 * Stamp — a little rubber stamp used for categories, roles and statuses.
 *
 * Stamps are informational, so they keep a 9.5pt uppercase label with generous
 * letter-spacing and a tinted background for contrast on cream paper.
 */

import { Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { colors, fonts, radius, spacing } from '../theme/native'

type Tone = 'rust' | 'sage' | 'dusty' | 'mustard' | 'burgundy' | 'gold' | 'coffee' | 'rose'

type StampProps = {
  children: React.ReactNode
  tone: Tone
  style?: StyleProp<ViewStyle>
}

const TONE: Record<Tone, { border: string; text: string; background: string }> = {
  rust: { border: colors.burgundy, text: colors.burgundyDeep, background: colors.expenseTint },
  burgundy: { border: colors.burgundy, text: colors.burgundyDeep, background: colors.expenseTint },
  sage: { border: colors.sageInk, text: colors.sageInk, background: colors.sageTint },
  dusty: { border: colors.coffee, text: colors.coffee, background: colors.coffeeTint },
  coffee: { border: colors.coffee, text: colors.coffee, background: colors.coffeeTint },
  mustard: { border: colors.goldInk, text: colors.goldInk, background: colors.goldTint },
  gold: { border: colors.goldInk, text: colors.goldInk, background: colors.goldTint },
  rose: { border: colors.burgundy, text: colors.burgundy, background: colors.roseTint },
}

export function Stamp({ children, tone, style }: StampProps) {
  const toneStyle = TONE[tone]

  return (
    <View
      style={[
        {
          alignSelf: 'flex-start',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 5,
          paddingHorizontal: spacing.sm,
          paddingVertical: 3,
          borderWidth: 1,
          borderColor: toneStyle.border,
          borderRadius: radius.sm,
          backgroundColor: toneStyle.background,
          transform: [{ rotate: '-1.5deg' }],
        },
        style,
      ]}
    >
      <View
        style={{
          width: 3,
          height: 3,
          borderRadius: 1.5,
          backgroundColor: toneStyle.border,
        }}
      />
      <Text
        numberOfLines={1}
        style={{
          fontFamily: fonts.bodySemi,
          fontSize: 9.5,
          lineHeight: 13,
          letterSpacing: 1.1,
          textTransform: 'uppercase',
          color: toneStyle.text,
        }}
      >
        {children}
      </Text>
    </View>
  )
}
