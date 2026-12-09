/**
 * Icons — a small, hand-drawn-feeling line set drawn with SVG.
 *
 * Everything is stroked with the ink colour passed in, so icons pick up the
 * journal palette instead of importing their own. Category icons share the same
 * visual weight, which keeps the ledger and charts visually calm.
 */

import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg'
import { colors } from '@/theme/native'

export type IconName =
  | 'plus'
  | 'minus'
  | 'chevron-left'
  | 'chevron-right'
  | 'chevron-down'
  | 'check'
  | 'close'
  | 'search'
  | 'income'
  | 'expense'
  | 'coin'
  | 'vault'
  | 'calendar'
  | 'book'
  | 'chart'
  | 'clock'
  | 'settings'
  | 'user'
  | 'camera'
  | 'mic'
  | 'archive'
  | 'restore'
  | 'pen'
  | 'leaf'
  | 'sparkle'
  | 'flower'
  | 'wallet'
  | 'envelope'
  | 'pie'
  | 'trend'
  | 'dots'
  | 'lock'
  | 'receipt'
  | 'seal'
  | 'pin'
  | 'key'
  | 'logout'
  | 'note'

type IconProps = {
  name: IconName
  size?: number
  color?: string
  strokeWidth?: number
}

export function Icon({
  name,
  size = 20,
  color = colors.mahogany,
  strokeWidth = 1.7,
}: IconProps) {
  const common = {
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      {renderIcon(name, common, color)}
    </Svg>
  )
}

type StrokeProps = {
  stroke: string
  strokeWidth: number
  strokeLinecap: 'round'
  strokeLinejoin: 'round'
  fill: string
}

function renderIcon(name: IconName, p: StrokeProps, color: string) {
  switch (name) {
    case 'plus':
      return (
        <>
          <Line x1="12" y1="5" x2="12" y2="19" {...p} />
          <Line x1="5" y1="12" x2="19" y2="12" {...p} />
        </>
      )
    case 'minus':
      return <Line x1="5" y1="12" x2="19" y2="12" {...p} />
    case 'chevron-left':
      return <Path d="M15 18l-6-6 6-6" {...p} />
    case 'chevron-right':
      return <Path d="M9 6l6 6-6 6" {...p} />
    case 'chevron-down':
      return <Path d="M6 9l6 6 6-6" {...p} />
    case 'check':
      return <Path d="M4.5 12.5l5 5L19.5 6.5" {...p} />
    case 'close':
      return (
        <>
          <Line x1="6" y1="6" x2="18" y2="18" {...p} />
          <Line x1="18" y1="6" x2="6" y2="18" {...p} />
        </>
      )
    case 'search':
      return (
        <>
          <Circle cx="11" cy="11" r="7" {...p} />
          <Line x1="16.5" y1="16.5" x2="21" y2="21" {...p} />
        </>
      )
    case 'income':
      return (
        <>
          <Path d="M12 4v12" {...p} />
          <Path d="M7 11l5 5 5-5" {...p} />
          <Path d="M5 20h14" {...p} />
        </>
      )
    case 'expense':
      return (
        <>
          <Path d="M12 20V8" {...p} />
          <Path d="M7 13l5-5 5 5" {...p} />
          <Path d="M5 4h14" {...p} />
        </>
      )
    case 'coin':
      return (
        <>
          <Circle cx="12" cy="12" r="8.5" {...p} />
          <Path d="M14.6 9.4c-.4-1-1.4-1.5-2.7-1.5-1.5 0-2.6.7-2.6 1.8 0 2.7 5.4 1.2 5.4 3.9 0 1.1-1.1 1.9-2.7 1.9-1.4 0-2.4-.6-2.8-1.6" {...p} />
        </>
      )
    case 'vault':
      return (
        <>
          <Path d="M7 9h10v9.5a2.5 2.5 0 0 1-2.5 2.5h-5A2.5 2.5 0 0 1 7 18.5z" {...p} />
          <Path d="M8.5 9V7a3.5 3.5 0 0 1 7 0v2" {...p} />
          <Line x1="7" y1="13" x2="17" y2="13" {...p} />
        </>
      )
    case 'calendar':
      return (
        <>
          <Rect x="4" y="5.5" width="16" height="15" rx="2" {...p} />
          <Line x1="4" y1="10" x2="20" y2="10" {...p} />
          <Line x1="8" y1="3" x2="8" y2="7" {...p} />
          <Line x1="16" y1="3" x2="16" y2="7" {...p} />
        </>
      )
    case 'book':
      return (
        <>
          <Path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H19v15.5H7.5A2.5 2.5 0 0 0 5 21z" {...p} />
          <Line x1="5" y1="18.5" x2="19" y2="18.5" {...p} />
        </>
      )
    case 'chart':
      return (
        <>
          <Path d="M4 19V5" {...p} />
          <Path d="M4 19h16" {...p} />
          <Path d="M8 15l4-4 3 3 4-6" {...p} />
        </>
      )
    case 'clock':
      return (
        <>
          <Circle cx="12" cy="12" r="8.5" {...p} />
          <Path d="M12 7.5V12l3 2" {...p} />
        </>
      )
    case 'settings':
      return (
        <>
          <Line x1="4" y1="7" x2="13" y2="7" {...p} />
          <Circle cx="16.5" cy="7" r="2" {...p} />
          <Line x1="19" y1="17" x2="20" y2="17" {...p} />
          <Line x1="4" y1="17" x2="7" y2="17" {...p} />
          <Circle cx="10" cy="17" r="2" {...p} />
        </>
      )
    case 'user':
      return (
        <>
          <Circle cx="12" cy="8" r="3.8" {...p} />
          <Path d="M4.5 20.5c1.3-3.8 4-5.5 7.5-5.5s6.2 1.7 7.5 5.5" {...p} />
        </>
      )
    case 'camera':
      return (
        <>
          <Path d="M3.5 8.5h3L8 6h8l1.5 2.5h3v10.5h-17z" {...p} />
          <Circle cx="12" cy="13.5" r="3.2" {...p} />
        </>
      )
    case 'mic':
      return (
        <>
          <Rect x="9" y="3" width="6" height="11" rx="3" {...p} />
          <Path d="M5.5 11a6.5 6.5 0 0 0 13 0" {...p} />
          <Line x1="12" y1="17.5" x2="12" y2="21" {...p} />
        </>
      )
    case 'archive':
      return (
        <>
          <Rect x="4" y="8" width="16" height="12" rx="1.5" {...p} />
          <Rect x="3" y="4" width="18" height="4" rx="1" {...p} />
          <Line x1="10" y1="12.5" x2="14" y2="12.5" {...p} />
        </>
      )
    case 'restore':
      return (
        <>
          <Path d="M4.5 10a8 8 0 1 1 1.6 6" {...p} />
          <Path d="M4 4.5V10h5.5" {...p} />
        </>
      )
    case 'pen':
      return (
        <>
          <Path d="M4 20l4.5-1L19 8.5 15.5 5 5 15.5z" {...p} />
          <Path d="M13.5 7l3.5 3.5" {...p} />
        </>
      )
    case 'leaf':
      return (
        <>
          <Path d="M5 19C5 10 11 5 20 5c0 9-5 15-14 15z" {...p} />
          <Path d="M5 19c2.5-5.5 6-8.5 11-10.5" {...p} />
        </>
      )
    case 'sparkle':
      return (
        <>
          <Path d="M12 3.5l1.9 5.3 5.3 1.9-5.3 1.9L12 18l-1.9-5.4L4.8 10.7l5.3-1.9z" {...p} />
        </>
      )
    case 'flower':
      return (
        <>
          <Circle cx="12" cy="12" r="2.2" {...p} />
          <Path d="M12 9.5c0-2 .6-3.6 0-5.5-.6 1.9 0 3.5 0 5.5z" {...p} />
          <Path d="M14.5 12c2 0 3.6.6 5.5 0-1.9-.6-3.5 0-5.5 0z" {...p} />
          <Path d="M12 14.5c0 2-.6 3.6 0 5.5.6-1.9 0-3.5 0-5.5z" {...p} />
          <Path d="M9.5 12c-2 0-3.6-.6-5.5 0 1.9.6 3.5 0 5.5 0z" {...p} />
          <Path d="M13.8 10.2c1.4-1.4 2.8-2.3 3.9-3.9-1.9.9-2.8 2.3-3.9 3.9z" {...p} />
          <Path d="M13.8 13.8c1.4 1.4 2.3 2.8 3.9 3.9-.9-1.9-2.3-2.8-3.9-3.9z" {...p} />
          <Path d="M10.2 13.8c-1.4 1.4-2.3 2.8-3.9 3.9 1.9-.9 2.8-2.3 3.9-3.9z" {...p} />
          <Path d="M10.2 10.2C8.8 8.8 7.9 7.4 6.3 6.3c.9 1.9 2.3 2.8 3.9 3.9z" {...p} />
        </>
      )
    case 'wallet':
      return (
        <>
          <Path d="M4 7.5h16v11.5H4z" {...p} />
          <Path d="M4 7.5L6.5 4h9L18 7.5" {...p} />
          <Circle cx="16.5" cy="13.2" r="1.1" fill={color} stroke="none" />
        </>
      )
    case 'envelope':
      return (
        <>
          <Rect x="3" y="6" width="18" height="12.5" rx="1.5" {...p} />
          <Path d="M3.5 7l8.5 6 8.5-6" {...p} />
        </>
      )
    case 'pie':
      return (
        <>
          <Circle cx="12" cy="12" r="8.5" {...p} />
          <Path d="M12 3.5v8.5h8.5" {...p} />
        </>
      )
    case 'trend':
      return (
        <>
          <Path d="M4 17l5-6 4 3 7-8" {...p} />
          <Path d="M15.5 6H20v4.5" {...p} />
        </>
      )
    case 'dots':
      return (
        <>
          <Circle cx="6" cy="12" r="1.2" fill={color} stroke="none" />
          <Circle cx="12" cy="12" r="1.2" fill={color} stroke="none" />
          <Circle cx="18" cy="12" r="1.2" fill={color} stroke="none" />
        </>
      )
    case 'lock':
      return (
        <>
          <Rect x="5" y="10.5" width="14" height="9.5" rx="2" {...p} />
          <Path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" {...p} />
          <Circle cx="12" cy="15" r="1.2" fill={color} stroke="none" />
        </>
      )
    case 'receipt':
      return (
        <>
          <Path d="M6 3.5h12v17l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4z" {...p} />
          <Line x1="9" y1="8" x2="15" y2="8" {...p} />
          <Line x1="9" y1="12" x2="15" y2="12" {...p} />
          <Line x1="9" y1="16" x2="13" y2="16" {...p} />
        </>
      )
    case 'seal':
      return (
        <>
          <Circle cx="12" cy="10" r="5.5" {...p} />
          <Path d="M9.5 14.5L8 21l4-2 4 2-1.5-6.5" {...p} />
          <Circle cx="12" cy="10" r="2" {...p} />
        </>
      )
    case 'pin':
      return (
        <>
          <Path d="M9.2 4.2h5.6l-.6 5 3.3 3.2H6.5l3.3-3.2z" {...p} />
          <Line x1="12" y1="12.4" x2="12" y2="20.5" {...p} />
        </>
      )
    case 'key':
      return (
        <>
          <Circle cx="7.3" cy="12" r="3.3" {...p} />
          <Line x1="10.6" y1="12" x2="20.5" y2="12" {...p} />
          <Line x1="16.6" y1="12" x2="16.6" y2="15.4" {...p} />
          <Line x1="19.8" y1="12" x2="19.8" y2="14.4" {...p} />
        </>
      )
    case 'logout':
      return (
        <>
          <Path d="M13 4.2H5v15.6h8" {...p} />
          <Path d="M16.2 8.3L20 12l-3.8 3.7" {...p} />
          <Line x1="9.5" y1="12" x2="20" y2="12" {...p} />
        </>
      )
    case 'note':
      return (
        <>
          <Path d="M5 4h14v10.5L14.5 20H5z" {...p} />
          <Path d="M19 14.5h-4.5V20" {...p} />
          <Line x1="8" y1="9" x2="16" y2="9" {...p} />
          <Line x1="8" y1="12.5" x2="13.5" y2="12.5" {...p} />
        </>
      )
    default:
      return <Circle cx="12" cy="12" r="8" {...p} />
  }
}

/* ── Category artwork ─────────────────────────────────────────────── */

const CATEGORY_ICON: Record<string, IconName> = {
  Food: 'coin',
  Rent: 'vault',
  Utilities: 'sparkle',
  Transport: 'trend',
  Entertainment: 'flower',
  Health: 'leaf',
  Shopping: 'wallet',
  Other: 'dots',
  Salary: 'coin',
  Freelance: 'pen',
  Gift: 'envelope',
}

export function categoryIconName(category: string): IconName {
  return CATEGORY_ICON[category] ?? 'dots'
}

/** A category ticked into a small round paper seal. */
export function CategoryIcon({
  category,
  size = 34,
  color = colors.burgundy,
  background = colors.roseTint,
}: {
  category: string
  size?: number
  color?: string
  background?: string
}) {
  const iconSize = Math.round(size * 0.52)
  const scale = iconSize / 24
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36" aria-hidden>
      <Circle cx="18" cy="18" r="16.5" fill={background} stroke={color} strokeOpacity={0.18} strokeWidth={1} />
      <Circle cx="18" cy="18" r="14.5" fill="none" stroke={color} strokeOpacity={0.28} strokeWidth={0.8} strokeDasharray="2 2.6" />
      <G
        transform={`translate(${(36 - iconSize) / 2} ${(36 - iconSize) / 2}) scale(${scale})`}
      >
        {renderIcon(categoryIconName(category), {
          stroke: color,
          strokeWidth: 1.6,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          fill: 'none',
        }, color)}
      </G>
    </Svg>
  )
}
