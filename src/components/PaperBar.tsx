/**
 * PaperBar — a hand-ruled progress / comparison bar.
 *
 * The trough is a printed rule; the fill is a flat wash of one palette colour.
 * Used for month comparison, savings progress and chart legs.
 */

import { View, type StyleProp, type ViewStyle } from 'react-native'
import { colors, radius } from '../theme/native'

type Tone = 'burgundy' | 'sage' | 'gold' | 'coffee' | 'rose'

const FILL: Record<Tone, string> = {
  burgundy: colors.burgundy,
  sage: colors.sage,
  gold: colors.gold,
  coffee: colors.coffee,
  rose: colors.rose,
}

export function PaperBar({
  value,
  tone = 'burgundy',
  height = 8,
  style,
}: {
  /** 0 – 1 */
  value: number
  tone?: Tone
  height?: number
  style?: StyleProp<ViewStyle>
}) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0))

  return (
    <View
      style={[
        {
          height,
          borderRadius: radius.sm,
          backgroundColor: colors.parchmentDeep,
          borderWidth: 1,
          borderColor: colors.ruleFaint,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      <View
        style={{
          width: `${Math.max(clamped * 100, clamped > 0 ? 3 : 0)}%`,
          height: '100%',
          backgroundColor: FILL[tone],
          opacity: 0.88,
        }}
      />
    </View>
  )
}
