/**
 * Pennywise — native design tokens.
 *
 * Everything a screen needs to stay visually consistent: colour, type,
 * spacing, radii, paper shadows and shared layout measures.
 */

import { colors, chartPalette, palette, type ColorName } from './colors'
import { fontFamilies, fontSize, fonts, type FontName } from './fonts'

export { colors, palette, chartPalette, type ColorName }
export { fonts, fontFamilies, fontSize, type FontName }

/** A 4pt rhythm keeps every page aligned to the same invisible grid. */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
} as const

/** Paper has crisp corners; only tags and seals get a round shape. */
export const radius = {
  none: 0,
  sm: 2,
  md: 3,
  lg: 6,
  xl: 12,
  full: 9999,
} as const

/** Soft, warm shadows — like paper resting on a desk. */
export const shadows = {
  none: {},
  paper: {
    shadowColor: colors.shadowPaper,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 2,
  },
  lift: {
    shadowColor: colors.shadowPaperLift,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 14,
    elevation: 5,
  },
  tab: {
    shadowColor: colors.shadowPaper,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 8,
  },
} as const

/** Shared measures so every page breathes the same way. */
export const layout = {
  screenPadding: spacing.xl,
  cardPadding: spacing.lg,
  cardGap: spacing.lg,
  sectionGap: spacing.xxl,
  maxContentWidth: 640,
  tabBarHeight: 68,
  bottomInset: 96,
  /** Centres the journal on tablets and wide web windows. */
  contentWidth: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
} as const

/** Hairline border used on paper surfaces. */
export const hairline = {
  borderWidth: 1,
  borderColor: colors.border,
} as const

/** Reusable type styles. Import these instead of re-declaring sizes. */
export const type = {
  display: {
    fontFamily: fontFamilies.display,
    fontSize: fontSize.display,
    lineHeight: 35,
    color: colors.ink,
    letterSpacing: 0.2,
  },
  title: {
    fontFamily: fontFamilies.display,
    fontSize: fontSize.title,
    lineHeight: 29,
    color: colors.ink,
  },
  subtitle: {
    fontFamily: fontFamilies.displaySemi,
    fontSize: fontSize.subtitle,
    lineHeight: 24,
    color: colors.ink,
  },
  heading: {
    fontFamily: fontFamilies.bodySemi,
    fontSize: fontSize.heading,
    lineHeight: 22,
    color: colors.ink,
    letterSpacing: 0.1,
  },
  body: {
    fontFamily: fontFamilies.body,
    fontSize: fontSize.body,
    lineHeight: 21,
    color: colors.ink,
  },
  bodySmall: {
    fontFamily: fontFamilies.body,
    fontSize: fontSize.bodySmall,
    lineHeight: 18,
    color: colors.inkSoft,
  },
  caption: {
    fontFamily: fontFamilies.body,
    fontSize: fontSize.caption,
    lineHeight: 16,
    color: colors.inkMuted,
  },
  label: {
    fontFamily: fontFamilies.bodySemi,
    fontSize: fontSize.micro,
    lineHeight: 14,
    letterSpacing: 1.3,
    textTransform: 'uppercase' as const,
    color: colors.coffee,
  },
  hand: {
    fontFamily: fontFamilies.hand,
    fontSize: 18,
    lineHeight: 22,
    color: colors.coffee,
  },
  handSmall: {
    fontFamily: fontFamilies.hand,
    fontSize: 15,
    lineHeight: 19,
    color: colors.coffee,
  },
  amount: {
    fontFamily: fontFamilies.bodyBold,
    fontSize: 30,
    lineHeight: 35,
    color: colors.ink,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums' as const],
  },
  amountMedium: {
    fontFamily: fontFamilies.bodyBold,
    fontSize: 20,
    lineHeight: 25,
    color: colors.ink,
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums' as const],
  },
  amountSmall: {
    fontFamily: fontFamilies.bodySemi,
    fontSize: 15.5,
    lineHeight: 20,
    color: colors.ink,
    fontVariant: ['tabular-nums' as const],
  },
} as const
