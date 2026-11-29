/**
 * Pennywise font stack, matching the web app's `src/index.css`.
 *
 * `body` is the journal handwriting face used for running text; `display` is the
 * serif used for headings; `hand` is the cursive used for washi tape / placeholder
 * notes. These are registered in app.json via expo-font when the fonts are added.
 */

export const fonts = {
  display: 'Playfair Display',
  body: 'Special Elite',
  hand: 'Caveat',
} as const

export type FontName = keyof typeof fonts
