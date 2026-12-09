/**
 * PaperCard — a sheet of cream paper resting on the desk.
 *
 * A card can layer a second sheet underneath, carry washi tape, show faint ruled
 * lines for ledger-style content, and finish with a torn bottom edge. Decoration
 * is opt-in so lists stay calm and readable.
 */

import type { StyleProp, ViewProps, ViewStyle } from 'react-native'
import { StyleSheet, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { colors, radius, shadows, spacing } from '../theme/native'
import { WashiTape } from './WashiTape'

type TapeColour = 'gold' | 'rose' | 'sage' | 'coffee' | 'mustard' | 'dusty' | 'rust'

type PaperCardProps = Omit<ViewProps, 'children' | 'style'> & {
  children: React.ReactNode
  tilt?: number
  tape?: TapeColour
  tapePosition?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'top-centre'
  tapeLabel?: string
  /** A second sheet peeking out behind this one. */
  layered?: boolean
  /** Faint notebook rules, useful for ledger rows. */
  lined?: boolean
  /** Torn bottom edge, used sparingly on hero pages. */
  torn?: boolean
  /** Surface styling: padding, background, gap. */
  style?: StyleProp<ViewStyle>
  /** Layout styling for the outer wrapper — use for flex/grid sizing. */
  containerStyle?: StyleProp<ViewStyle>
}

export function PaperCard({
  children,
  tilt = 0,
  tape,
  tapePosition = 'top-left',
  tapeLabel,
  layered = false,
  lined = false,
  torn = false,
  style,
  containerStyle,
  ...props
}: PaperCardProps) {
  return (
    <View
      style={[
        styles.outer,
        containerStyle,
        tilt ? { transform: [{ rotate: `${tilt}deg` }] } : null,
      ]}
    >
      {layered ? <View style={styles.backSheet} pointerEvents="none" /> : null}

      <View style={[styles.sheet, style]} {...props}>
        {lined ? <RuledLines /> : null}
        {children}
        {torn ? <TornEdge /> : null}
      </View>

      {tape ? (
        <WashiTape
          colour={tape}
          position={tapePosition}
          rotate={tapePosition.startsWith('bottom') ? 3 : -4}
        >
          {tapeLabel}
        </WashiTape>
      ) : null}
    </View>
  )
}

function RuledLines() {
  return (
    <View style={styles.rules} pointerEvents="none">
      {Array.from({ length: 24 }, (_, index) => (
        <View key={index} style={styles.rule} />
      ))}
    </View>
  )
}

function TornEdge() {
  return (
    <View style={styles.torn} pointerEvents="none">
      <Svg width="100%" height="8" viewBox="0 0 240 8" preserveAspectRatio="none">
        <Path
          d="M0 0h240v3.2l-7 2.4-7-2.7-7 2.9-7-2.5-7 3.1-7-2.8-7 2.6-7-3-7 2.9-7-2.5-7 3.2-7-2.8-7 2.5-7 2.9-7-3-7 2.6-7-2.4-7 3-7-2.8-7 2.5-7 2.7-7-3-7 2.6-7-2.4-7 2.9-7-2.7-7 2.5-7 2.8-7-3-7 2.7-7-2.4-7 2.6-7 2.8-7-2.9-7 2.6-7-2.5-7 2.7-7-2.8-7 2.9-7-3.1-7 2.4z"
          fill={colors.cream}
        />
      </Svg>
    </View>
  )
}

const styles = StyleSheet.create({
  outer: {
    position: 'relative',
  },
  backSheet: {
    position: 'absolute',
    top: 3,
    left: 3,
    right: -3,
    bottom: -3,
    backgroundColor: colors.creamDeep,
    borderWidth: 1,
    borderColor: colors.ruleFaint,
    borderRadius: radius.md,
    transform: [{ rotate: '0.35deg' }],
  },
  sheet: {
    flexGrow: 1,
    backgroundColor: colors.cream,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.lg,
    ...shadows.paper,
  },
  rules: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.55,
  },
  rule: {
    height: 26,
    borderBottomWidth: 1,
    borderBottomColor: colors.ruleFaint,
  },
  torn: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -1,
    height: 8,
  },
})
