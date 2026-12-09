/**
 * WashiTape — a strip of patterned paper tape holding a page down.
 *
 * Purely decorative, so it is hidden from assistive technology. The diagonal
 * fibres and slightly translucent tint are what make it read as tape rather than
 * a rectangle.
 */

import { StyleSheet, Text, View } from 'react-native'
import { colors, fonts } from '../theme/native'

type TapeColour = 'gold' | 'rose' | 'sage' | 'coffee' | 'mustard' | 'dusty' | 'rust'

type WashiTapeProps = {
  colour?: TapeColour
  children?: React.ReactNode
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'top-centre'
  rotate?: number
  width?: number
}

const TAPE_BG: Record<TapeColour, string> = {
  gold: 'rgba(197, 164, 109, 0.50)',
  rose: 'rgba(216, 167, 160, 0.52)',
  sage: 'rgba(164, 170, 138, 0.50)',
  coffee: 'rgba(138, 104, 83, 0.34)',
  // legacy names
  mustard: 'rgba(197, 164, 109, 0.50)',
  dusty: 'rgba(126, 143, 134, 0.38)',
  rust: 'rgba(128, 63, 70, 0.32)',
}

const TAPE_FIBRE: Record<TapeColour, string> = {
  gold: 'rgba(138, 103, 48, 0.16)',
  rose: 'rgba(128, 63, 70, 0.14)',
  sage: 'rgba(92, 106, 75, 0.16)',
  coffee: 'rgba(61, 43, 37, 0.14)',
  mustard: 'rgba(138, 103, 48, 0.16)',
  dusty: 'rgba(94, 112, 106, 0.14)',
  rust: 'rgba(128, 63, 70, 0.16)',
}

const PLACEMENT: Record<
  NonNullable<WashiTapeProps['position']>,
  { top?: number; left?: number | `${number}%`; right?: number; bottom?: number; marginLeft?: number }
> = {
  'top-left': { top: -7, left: 12 },
  'top-right': { top: -7, right: 12 },
  'bottom-left': { bottom: -7, left: 12 },
  'bottom-right': { bottom: -7, right: 12 },
  'top-centre': { top: -7, left: '50%', marginLeft: -42 },
}

export function WashiTape({
  colour = 'gold',
  children,
  position = 'top-left',
  rotate = -4,
  width,
}: WashiTapeProps) {
  const placement = PLACEMENT[position]
  const hasLabel = typeof children === 'string' || typeof children === 'number'
    ? String(children).length > 0
    : Boolean(children)

  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor: TAPE_BG[colour],
          transform: [{ rotate: `${rotate}deg` }],
          width: width ?? (hasLabel ? 92 : 64),
          ...placement,
        },
      ]}
      pointerEvents="none"
      aria-hidden
    >
      <View style={[styles.fibre, { backgroundColor: TAPE_FIBRE[colour], left: 10 }]} />
      <View style={[styles.fibre, { backgroundColor: TAPE_FIBRE[colour], left: 30 }]} />
      <View style={[styles.fibre, { backgroundColor: TAPE_FIBRE[colour], left: 50 }]} />
      <View style={[styles.fibre, { backgroundColor: TAPE_FIBRE[colour], left: 70 }]} />
      <View style={styles.edge} />
      {hasLabel ? (
        <Text numberOfLines={1} style={styles.label}>
          {children}
        </Text>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  base: {
    position: 'absolute',
    zIndex: 10,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    borderRadius: 1,
    overflow: 'hidden',
    opacity: 0.94,
    elevation: 1,
  },
  fibre: {
    position: 'absolute',
    top: -8,
    bottom: -8,
    width: 1,
    transform: [{ rotate: '18deg' }],
  },
  edge: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  label: {
    fontFamily: fonts.handBold,
    fontSize: 11.5,
    letterSpacing: 0.4,
    color: colors.inkSoft,
    textAlign: 'center',
  },
})
