/**
 * PaperTexture — the desk beneath every page.
 *
 * A single static SVG layer: faint ruled notebook lines, a rose margin rule,
 * two coffee stains, a pressed-flower doodle and a light dusting of grain.
 * It is pointer-events-none and never re-renders with the screen content, so the
 * texture stays cheap while making every surface feel printed on old paper.
 */

import Svg, {
  Circle,
  Defs,
  G,
  Line,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg'
import { colors } from '@/theme/native'

/** Deterministic grain so the texture does not shimmer between renders. */
const GRAIN = Array.from({ length: 96 }, (_, index) => {
  const x = (Math.sin(index * 12.9898) * 43758.5453) % 1
  const y = (Math.sin(index * 78.233) * 12543.1234) % 1
  return {
    x: 12 + Math.abs(x) * 396,
    y: 12 + Math.abs(y) * 876,
    r: 0.5 + Math.abs(Math.sin(index * 2.3)) * 0.9,
    o: 0.035 + Math.abs(Math.cos(index * 1.7)) * 0.04,
  }
})

const RULES = Array.from({ length: 42 }, (_, index) => 16 + index * 24)

export function PaperTexture({ opacity = 1 }: { opacity?: number }) {
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 420 900"
      preserveAspectRatio="xMidYMid slice"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity }}
      pointerEvents="none"
      aria-hidden
    >
      <Defs>
        <RadialGradient id="coffee-stain" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor={colors.coffee} stopOpacity={0.055} />
          <Stop offset="70%" stopColor={colors.coffee} stopOpacity={0.03} />
          <Stop offset="100%" stopColor={colors.coffee} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="vignette" cx="50%" cy="42%" r="72%">
          <Stop offset="55%" stopColor={colors.mahogany} stopOpacity={0} />
          <Stop offset="100%" stopColor={colors.mahogany} stopOpacity={0.06} />
        </RadialGradient>
      </Defs>

      <Rect x="0" y="0" width="420" height="900" fill={colors.parchment} />

      {/* Ruled notebook lines + margin */}
      <G>
        {RULES.map((y) => (
          <Line
            key={y}
            x1="30"
            y1={y}
            x2="412"
            y2={y}
            stroke={colors.mahogany}
            strokeOpacity={0.038}
            strokeWidth="0.8"
          />
        ))}
        <Line
          x1="30"
          y1="0"
          x2="30"
          y2="900"
          stroke={colors.rose}
          strokeOpacity={0.28}
          strokeWidth="1"
        />
      </G>

      {/* Coffee rings */}
      <G>
        <Circle cx="356" cy="120" r="62" fill="url(#coffee-stain)" />
        <Circle
          cx="356"
          cy="120"
          r="52"
          fill="none"
          stroke={colors.coffee}
          strokeOpacity={0.055}
          strokeWidth="7"
        />
        <Circle
          cx="44"
          cy="712"
          r="40"
          fill="url(#coffee-stain)"
        />
        <Circle
          cx="44"
          cy="712"
          r="34"
          fill="none"
          stroke={colors.coffee}
          strokeOpacity={0.04}
          strokeWidth="5"
        />
      </G>

      {/* Pressed sprig, bottom right */}
      <G opacity={0.22}>
        <Path
          d="M372 890c-4-46-2-92 18-134"
          stroke={colors.sageInk}
          strokeWidth="1.1"
          fill="none"
        />
        {Array.from({ length: 6 }, (_, index) => {
          const y = 856 - index * 20
          const x = 374 + index * 3
          return (
            <Path
              key={index}
              d={`M${x} ${y}c-11-2-16-8-17-16 9 1 15 6 17 16z`}
              stroke={colors.sageInk}
              strokeWidth="1"
              fill={colors.sage}
              fillOpacity={0.18}
            />
          )
        })}
        {Array.from({ length: 4 }, (_, index) => {
          const y = 842 - index * 22
          const x = 379 + index * 3
          return (
            <Path
              key={`r${index}`}
              d={`M${x} ${y}c10-1 15-7 16-15-8 1-14 6-16 15z`}
              stroke={colors.sageInk}
              strokeWidth="1"
              fill={colors.sage}
              fillOpacity={0.14}
            />
          )
        })}
      </G>

      {/* Grain */}
      <G>
        {GRAIN.map((dot, index) => (
          <Circle
            key={index}
            cx={dot.x}
            cy={dot.y}
            r={dot.r}
            fill={colors.mahogany}
            fillOpacity={dot.o}
          />
        ))}
      </G>

      <Rect x="0" y="0" width="420" height="900" fill="url(#vignette)" />
    </Svg>
  )
}

/** A small coffee ring used behind empty states and section marks. */
export function CoffeeRing({
  size = 120,
  color = colors.coffee,
  opacity = 0.16,
}: {
  size?: number
  color?: string
  opacity?: number
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      <Circle cx="50" cy="50" r="44" fill="none" stroke={color} strokeOpacity={opacity} strokeWidth="4" />
      <Circle
        cx="50"
        cy="50"
        r="36"
        fill="none"
        stroke={color}
        strokeOpacity={opacity * 0.6}
        strokeWidth="2"
        strokeDasharray="7 5"
      />
    </Svg>
  )
}
