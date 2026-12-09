/**
 * Pennywise — Vintage Scrapbook palette.
 *
 * One source of truth for every colour in the app. The eight core hues are the
 * scrapbook palette (aged parchment, cream paper, dusty rose, burgundy,
 * mahogany, coffee, sage and antique gold); every other token is a tint or a
 * line weight derived from those, so screens never invent their own colours.
 */

export const palette = {
  parchment: '#F4EBDD',
  cream: '#FFF9EF',
  rose: '#D8A7A0',
  burgundy: '#803F46',
  mahogany: '#59382F',
  coffee: '#8A6853',
  sage: '#A4AA8A',
  gold: '#C5A46D',
} as const

export const colors = {
  // ── Paper surfaces ──────────────────────────────────────────────
  parchment: palette.parchment,
  parchmentDeep: '#EDE2D0',
  parchmentShade: '#E6D8C1',
  cream: palette.cream,
  creamDeep: '#F7EFE2',
  tea: '#E9DAC0',

  // ── Ink & type ──────────────────────────────────────────────────
  ink: '#3D2B25',
  inkSoft: '#6E5549',
  inkMuted: '#8A6853',
  inkFaint: '#A98F7C',

  // ── Brand & accents ─────────────────────────────────────────────
  burgundy: palette.burgundy,
  burgundyDeep: '#63303A',
  burgundyTint: '#F3E3E2',
  rose: palette.rose,
  roseTint: '#F9EDEA',
  mahogany: palette.mahogany,
  coffee: palette.coffee,
  coffeeTint: '#F2E8DD',
  sage: palette.sage,
  sageInk: '#5C6A4B',
  sageTint: '#ECEEE2',
  gold: palette.gold,
  goldInk: '#8A6730',
  goldTint: '#F7EEDA',

  // ── Lines, rules and shadows ────────────────────────────────────
  rule: 'rgba(89, 56, 47, 0.14)',
  ruleStrong: 'rgba(89, 56, 47, 0.30)',
  ruleFaint: 'rgba(89, 56, 47, 0.08)',
  border: 'rgba(89, 56, 47, 0.20)',
  borderStrong: 'rgba(89, 56, 47, 0.40)',
  borderSoft: 'rgba(89, 56, 47, 0.12)',
  shadowPaper: 'rgba(61, 43, 37, 0.13)',
  shadowPaperLift: 'rgba(61, 43, 37, 0.22)',
  overlay: 'rgba(45, 30, 25, 0.48)',

  // ── Meaning (never purely decorative) ───────────────────────────
  income: '#5C6A4B',
  incomeTint: '#ECEEE2',
  expense: '#803F46',
  expenseTint: '#F6E7E5',
  offline: '#8C3B3B',
  online: '#4F6B4A',

  // ── Legacy aliases so older modules keep compiling ──────────────
  rust: '#803F46',
  rustText: '#63303A',
  dusty: '#7E8F86',
  dustyText: '#5E706A',
  mustard: '#C5A46D',
  sageText: '#5C6A4B',
} as const

export type ColorName = keyof typeof colors

/** Ordered swatches used by the charts, all taken from the core palette. */
export const chartPalette = [
  palette.burgundy,
  palette.gold,
  palette.sage,
  palette.rose,
  palette.coffee,
  palette.mahogany,
  '#B0876D',
  '#9A7C63',
] as const
