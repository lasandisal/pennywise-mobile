import type { ReactNode } from 'react'

export type TapeColour = 'mustard' | 'dusty' | 'sage' | 'rust'

interface WashiTapeProps {
  colour?: TapeColour
  children: ReactNode
  /** Rotation in degrees; 20-30 reads best for a corner strip. */
  rotate?: number
  className?: string
  /** Where the strip sits. */
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'top-centre'
}

const PLACEMENT: Record<NonNullable<WashiTapeProps['position']>, string> = {
  'top-left': 'left-2 top-2',
  'top-right': 'right-2 top-2',
  'bottom-left': 'left-2 bottom-2',
  'bottom-right': 'right-2 bottom-2',
  'top-centre': 'left-1/2 top-2 -translate-x-1/2',
}

/**
 * A strip of washi tape holding a card down. Purely decorative, so it is hidden from
 * assistive technology rather than announced as an empty label.
 */
export function WashiTape({
  colour = 'mustard',
  children,
  rotate = 24,
  className = '',
  position = 'top-left',
}: WashiTapeProps) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute z-10 washi washi-${colour} ${PLACEMENT[position]} ${className}`}
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      {children}
    </span>
  )
}

interface PaperCardProps {
  children: ReactNode
  /** Slight rotation in degrees; ±1 reads as hand-placed rather than broken. */
  tilt?: number
  tape?: TapeColour
  tapePosition?: WashiTapeProps['position']
  tapeLabel?: string
  className?: string
  as?: 'div' | 'article' | 'section' | 'li'
}

/** A sheet of cream paper, laid on the desk at a slight angle. */
export function PaperCard({
  children,
  tilt = 0,
  tape,
  tapePosition = 'top-left',
  tapeLabel,
  className = '',
  as: Element = 'div',
}: PaperCardProps) {
  return (
    <Element className={`paper-card relative ${className}`} style={{ '--tilt': `${tilt}deg` } as React.CSSProperties}>
      {tape ? (
        <WashiTape colour={tape} position={tapePosition} rotate={tapePosition?.startsWith('bottom') ? -18 : 24}>
          {tapeLabel ?? ''}
        </WashiTape>
      ) : null}
      {children}
    </Element>
  )
}

interface InkButtonProps {
  children: ReactNode
  onClick?: () => void
  type?: 'button' | 'submit'
  variant?: 'primary' | 'quiet'
  disabled?: boolean
  className?: string
  title?: string
}

/** A ticket-stub button. Primary actions read "Pin it" or "Add to the ledger". */
export function InkButton({
  children,
  onClick,
  type = 'button',
  variant = 'quiet',
  disabled = false,
  className = '',
  title,
}: InkButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`ink-btn ${variant === 'primary' ? 'ink-btn-primary' : ''} ${className}`}
    >
      {children}
    </button>
  )
}

interface WaxSealProps {
  onClick: () => void
  label?: string
  disabled?: boolean
  title: string
}

/** The round press-and-go button used for the primary "pin" action. */
export function WaxSeal({ onClick, label = 'Pin', disabled, title }: WaxSealProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
      className="wax-seal"
    >
      {label}
    </button>
  )
}

interface StampProps {
  children: ReactNode
  tone: 'rust' | 'sage' | 'dusty' | 'mustard'
}

const TONE: Record<StampProps['tone'], string> = {
  rust: 'text-rust-text',
  sage: 'text-sage-text',
  dusty: 'text-dusty-text',
  mustard: 'text-[#8a6420]',
}

/**
 * A rubber-stamp category badge.
 *
 * The colour is never the only cue — the category name is always spelled out beside it,
 * and income/expense elsewhere always pair their colour with a word and an icon.
 */
export function Stamp({ children, tone }: StampProps) {
  return (
    <span className={`stamp ${TONE[tone]}`}>{children}</span>
  )
}

interface ScrapbookStickerProps {
  title: string
  hint: string
  earned: boolean
  tone: StampProps['tone']
}

/** A scrapbook stamp: bold when earned, a faint outline when still waiting. */
export function ScrapbookSticker({ title, hint, earned, tone }: ScrapbookStickerProps) {
  return (
    <span
      className={`stamp ${TONE[tone]} ${earned ? '' : 'stamp-locked'}`}
      title={hint}
    >
      {title}
    </span>
  )
}

interface StickyNoteProps {
  children: ReactNode
  label?: string
  tone?: 'warn' | 'info'
}

/** A pale mustard sticky note with a handwritten Caveat label. */
export function StickyNote({ children, label = 'note', tone = 'info' }: StickyNoteProps) {
  return (
    <div className="sticky-note rounded-sm p-3">
      <p
        className={`font-hand text-base leading-none ${
          tone === 'warn' ? 'text-rust-text' : 'text-dusty-text'
        }`}
      >
        {label}
      </p>
      <div className="mt-1.5 text-sm leading-snug text-ink-soft">{children}</div>
    </div>
  )
}

/** The small rust diamond that sits in a page corner. */
export function Ornament() {
  return (
    <span aria-hidden="true" className="ornament">
      ◆
    </span>
  )
}

interface EmptyStateProps {
  message: string
  caption?: string
}

/** "Nothing pinned yet. Your first page is waiting." */
export function EmptyState({ message, caption }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      <span aria-hidden="true" className="font-hand text-5xl text-rust/50">
        ✎
      </span>
      <p className="font-hand text-2xl text-ink-soft">{message}</p>
      {caption ? <p className="max-w-sm text-sm text-ink-soft/80">{caption}</p> : null}
    </div>
  )
}