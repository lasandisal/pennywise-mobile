/**
 * A strip of washi tape holding a card down. Purely decorative.
 */

import { StyleSheet, View, Text } from 'react-native'
import { colors, fonts } from '../theme/native'

type TapeColour = 'mustard' | 'dusty' | 'sage' | 'rust'

type WashiTapeProps = {
  colour?: TapeColour
  children: React.ReactNode
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'top-centre'
  rotate?: number
}

const TAPE_BG: Record<TapeColour, string> = {
  mustard: 'rgba(217, 164, 65, 0.62)',
  dusty: 'rgba(91, 124, 141, 0.55)',
  sage: 'rgba(124, 139, 106, 0.55)',
  rust: 'rgba(181, 84, 58, 0.55)',
}

const PLACEMENT: Record<NonNullable<WashiTapeProps['position']>, { top?: number; left?: number; right?: number; bottom?: number }> = {
  'top-left': { top: 8, left: 8 },
  'top-right': { top: 8, right: 8 },
  'bottom-left': { bottom: 8, left: 8 },
  'bottom-right': { bottom: 8, right: 8 },
  'top-centre': { top: 8 },
}

const styles = StyleSheet.create({
  base: {
    position: 'absolute',
    zIndex: 10,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 2,
    opacity: 0.82,
    elevation: 2,
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 3,
  },
})

export function WashiTape({
  colour = 'mustard',
  children,
  position = 'top-left',
  rotate = 24,
}: WashiTapeProps) {
  const placement = PLACEMENT[position]

  const tapeChild =
    typeof children === 'string' ? (
      <Text
        style={{
          fontSize: 10,
          color: colors.inkSoft,
          fontFamily: fonts.systemHand,
          textAlign: 'center',
        }}
      >
        {children}
      </Text>
    ) : (
      children
    )

  return (
    <View
      style={[
        styles.base,
        { backgroundColor: TAPE_BG[colour], transform: [{ rotate: `${rotate}deg` }], ...placement },
      ]}
    >
      {tapeChild}
    </View>
  )
}
