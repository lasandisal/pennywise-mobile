/**
 * Pennywise — type system.
 *
 * Three faces, each with a job:
 *   Playfair Display  → elegant editorial headings and the wordmark
 *   DM Sans           → body copy, labels and every financial figure
 *   Caveat            → handwritten margin notes, only used sparingly
 *
 * All faces are loaded once in the root layout. Never set `fontWeight` on text
 * that uses these families — pick the matching weight family instead.
 */

export const fontFamilies = {
  display: 'PlayfairDisplay_700Bold',
  displaySemi: 'PlayfairDisplay_600SemiBold',
  body: 'DMSans_400Regular',
  bodyMedium: 'DMSans_500Medium',
  bodySemi: 'DMSans_600SemiBold',
  bodyBold: 'DMSans_700Bold',
  hand: 'Caveat_400Regular',
  handBold: 'Caveat_600SemiBold',
} as const

export const fonts = {
  ...fontFamilies,
  // Legacy aliases — older modules read these names.
  systemDisplay: fontFamilies.display,
  systemBody: fontFamilies.body,
  systemHand: fontFamilies.hand,
} as const

export type FontName = keyof typeof fonts

export const fontSize = {
  display: 29,
  title: 23,
  subtitle: 18,
  heading: 16,
  body: 14.5,
  bodySmall: 12.5,
  caption: 11,
  micro: 9.5,
} as const
