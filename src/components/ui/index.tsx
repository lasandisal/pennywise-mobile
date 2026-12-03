import { View, Text, TouchableOpacity } from 'react-native'
import { colors, fonts } from '../../theme/native'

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

export function WashiTape({
  colour = 'mustard',
  children,
  position = 'top-left',
  rotate = 24,
}: WashiTapeProps) {
  const placement = PLACEMENT[position]

  const tapeChild =
    typeof children === 'string' || typeof children === 'number' ? (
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
        {
          position: 'absolute',
          zIndex: 10,
          paddingHorizontal: 12,
          paddingVertical: 4,
          borderRadius: 2,
          backgroundColor: TAPE_BG[colour],
          opacity: 0.82,
          transform: [{ rotate: `${rotate}deg` }],
          ...placement,
        },
      ]}
    >
      {tapeChild}
    </View>
  )
}

type PaperCardProps = {
  children: React.ReactNode
  tilt?: number
  tape?: TapeColour
  tapePosition?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'top-centre'
  tapeLabel?: string
  style?: any
}

export function PaperCard({
  children,
  tilt = 0,
  tape,
  tapePosition = 'top-left',
  tapeLabel,
  style,
}: PaperCardProps) {
  return (
    <View style={[
      {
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
        transform: tilt ? [{ rotate: `${tilt}deg` }] : undefined,
      },
      style,
    ]}>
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

type InkButtonProps = {
  children: React.ReactNode
  onPress?: () => void
  variant?: 'primary' | 'quiet'
  disabled?: boolean
  style?: any
}

export function InkButton({
  children,
  onPress,
  variant = 'quiet',
  disabled = false,
  style,
}: InkButtonProps) {
  const isPrimary = variant === 'primary'

  return (
    <TouchableOpacity
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1.5,
          borderRadius: 3,
          paddingVertical: 8,
          paddingHorizontal: 16,
          minHeight: 40,
          gap: 6,
          elevation: 2,
          shadowColor: colors.ink,
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.12,
          shadowRadius: 3,
          backgroundColor: isPrimary ? colors.rust : colors.cream,
          borderColor: isPrimary ? colors.rustText : colors.ink,
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text
        style={{
          color: isPrimary ? colors.cream : colors.ink,
          fontFamily: fonts.systemBody,
          fontSize: 13,
          letterSpacing: 0.5,
        }}
      >
        {children}
      </Text>
    </TouchableOpacity>
  )
}

type StampProps = {
  children: React.ReactNode
  tone: 'rust' | 'sage' | 'dusty' | 'mustard'
}

const TONE: Record<StampProps['tone'], string> = {
  rust: colors.rustText,
  sage: colors.sageText,
  dusty: colors.dustyText,
  mustard: '#8a6420',
}

export function Stamp({ children, tone }: StampProps) {
  return (
    <View style={{
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderWidth: 1.5,
      borderRadius: 2,
      opacity: 0.85,
      transform: [{ rotate: '-2.5deg' }],
      borderColor: TONE[tone],
    }}>
      <Text style={{
        fontFamily: fonts.systemBody,
        fontSize: 11,
        letterSpacing: 0.8,
        textTransform: 'uppercase',
        color: TONE[tone],
      }}>
        {children}
      </Text>
    </View>
  )
}

type ScrapbookStickerProps = {
  title: string
  hint: string
  earned: boolean
  tone: StampProps['tone']
}

export function ScrapbookSticker({ title, hint, earned, tone }: ScrapbookStickerProps) {
  return (
    <View style={{
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderWidth: 1.5,
      borderRadius: 2,
      opacity: earned ? 0.85 : 0.28,
      borderStyle: earned ? 'solid' : 'dashed',
      transform: [{ rotate: '-2.5deg' }],
      borderColor: TONE[tone],
    }}
    >
      <Text style={{
        fontFamily: fonts.systemBody,
        fontSize: 11,
        letterSpacing: 0.8,
        textTransform: 'uppercase',
        color: TONE[tone],
      }}>
        {title}
      </Text>
    </View>
  )
}

type StickyNoteProps = {
  children: React.ReactNode
  label?: string
  tone?: 'warn' | 'info'
}

export function StickyNote({ children, label = 'note', tone = 'info' }: StickyNoteProps) {
  return (
    <View style={{
      backgroundColor: '#f6e3b4',
      borderWidth: 1.5,
      borderColor: colors.rustText,
      borderStyle: 'dashed',
      borderRadius: 2,
      padding: 12,
      elevation: 3,
      shadowColor: colors.ink,
      shadowOffset: { width: 2, height: 3 },
      shadowOpacity: 0.12,
      shadowRadius: 12,
      transform: [{ rotate: '-0.6deg' }],
    }}>
      <Text style={{
        fontFamily: fonts.systemHand,
        fontSize: 14,
        lineHeight: 1,
        marginBottom: 6,
        color: tone === 'warn' ? colors.rustText : colors.dustyText,
      }}>
        {label}
      </Text>
      <Text style={{
        fontSize: 13,
        lineHeight: 18,
        color: colors.inkSoft,
      }}>
        {children}
      </Text>
    </View>
  )
}

type EmptyStateProps = {
  message: string
  caption?: string
}

export function EmptyState({ message, caption }: EmptyStateProps) {
  return (
    <View style={{
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 24,
      paddingVertical: 48,
      width: '100%',
    }}>
      <Text style={{
        fontFamily: fonts.systemHand,
        fontSize: 64,
        color: `${colors.rust}80`,
      }}>
        ✎
      </Text>
      <Text style={{
        fontFamily: fonts.systemHand,
        fontSize: 24,
        color: colors.inkSoft,
        textAlign: 'center',
      }}>
        {message}
      </Text>
      {caption && (
        <Text style={{
          fontSize: 13,
          color: `${colors.inkSoft}cc`,
          textAlign: 'center',
          maxWidth: 280,
          lineHeight: 18,
        }}>
          {caption}
        </Text>
      )}
    </View>
  )
}
