/**
 * Pennywise — native theme tokens.
 *
 * Mirrors the web app's `src/index.css` ("tea-stained paper") so the mobile app
 * keeps the same worn-journal look. Colors are raw hex/rgba strings ready for
 * React Native StyleSheet; fonts map to system fallbacks until custom fonts are
 * loaded with expo-font.
 */

export const colors = {
  // Backgrounds
  parchment: '#f4ecd8',
  parchmentDeep: '#ece0c4',
  cream: '#fbf6ea',
  tea: '#e8d9b5',

  // Text
  ink: '#3b2f2f',
  inkSoft: '#6b5b56',

  // Semantic
  rust: '#b5543a',     // expense
  rustText: '#9c4a32',
  offline: '#b9382d',
  online: '#3f6b45',
  sage: '#7c8b6a',     // income
  sageText: '#5f6d50',

  // Accents
  mustard: '#d9a441',
  dusty: '#5b7c8d',
  dustyText: '#456276',

  // UI
  border: 'rgba(59, 47, 47, 0.22)',
  borderSoft: 'rgba(59, 47, 47, 0.15)',
  shadowPaper: 'rgba(59, 47, 47, 0.12)',
  shadowPaperLift: 'rgba(59, 47, 47, 0.2)',
} as const

export const fonts = {
  display: 'Playfair Display',
  body: 'Special Elite',
  hand: 'Caveat',
  // System fallbacks used while custom fonts load
  systemDisplay: 'serif',
  systemBody: 'monospace',
  systemHand: 'cursive',
} as const

/** Spacing scale, in the journal's own units. */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const

/** Border radius — the journal keeps corners sharp, only slightly rounded. */
export const radius = {
  none: 0,
  sm: 2,
  md: 3,
  lg: 8,
  full: 9999,
} as const
