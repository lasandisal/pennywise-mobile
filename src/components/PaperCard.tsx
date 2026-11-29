/**
 * A sheet of cream paper, laid on the desk at a slight angle.
 * Mirrors the web app's PaperCard.
 */

import { StyleSheet, View, type ViewProps } from 'react-native'
import { colors, spacing } from '../theme/native'
import { WashiTape } from './WashiTape'

type TapeColour = 'mustard' | 'dusty' | 'sage' | 'rust'

type PaperCardProps = ViewProps & {
  /** Slight rotation in degrees; ±1 reads as hand-placed rather than broken. */
  tilt?: number
  tape?: TapeColour
  tapePosition?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'top-centre'
  tapeLabel?: string
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.cream,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 2,
    elevation: 3,
    shadowColor: colors.ink,
    shadowOffset: { width: 2, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    overflow: 'hidden',
  },
  cardLifted: {
    elevation: 6,
    shadowOpacity: 0.2,
    shadowRadius: 18,
  },
  relative: {
    position: 'relative',
  },
})

export function PaperCard({
  children,
  tilt = 0,
  tape,
  tapePosition = 'top-left',
  tapeLabel,
  style,
  ...props
}: PaperCardProps) {
  return (
    <View
      style={[
        styles.relative,
        styles.card,
        tilt ? { transform: [{ rotate: `${tilt}deg` }] } : {},
        style,
      ]}
      {...props}
    >
      {tape ? (
        <WashiTape
          colour={tape}
          position={tapePosition}
          rotate={tapePosition?.startsWith('bottom') ? -18 : 24}
        >
          {tapeLabel ?? ''}
        </WashiTape>
      ) : null}
      {children}
    </View>
  )
}
