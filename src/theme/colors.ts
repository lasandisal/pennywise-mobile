/**
 * Pennywise — "tea-stained paper" theme tokens.
 *
 * Mirrors the web app's `src/index.css` so the mobile app keeps the same
 * worn-journal look: parchment backgrounds, sepia ink, rust for expenses,
 * sage for income. Never pure white or black.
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
  sage: '#7c8b6a',     // income
  sageText: '#5f6d50',

  // Accents
  mustard: '#d9a441',
  dusty: '#5b7c8d',
  dustyText: '#456276',

  // UI
  border: 'rgba(59, 47, 47, 0.22)',
  shadowPaper: '2px 3px 12px rgba(59, 47, 47, 0.12)',
  shadowPaperLift: '3px 6px 18px rgba(59, 47, 47, 0.2)',
} as const

export type ColorName = keyof typeof colors
