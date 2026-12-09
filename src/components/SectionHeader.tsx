/**
 * Page headers and section headings.
 *
 * A page opens with a small uppercase eyebrow, a Playfair title and a
 * handwritten line — the same masthead rhythm on every screen.
 */

import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { AppText } from './AppText'
import { Icon, type IconName } from './Icons'
import { colors, spacing } from '../theme/native'

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  right,
  icon,
  style,
}: {
  eyebrow?: string
  title: string
  subtitle?: string
  right?: React.ReactNode
  icon?: IconName
  style?: StyleProp<ViewStyle>
}) {
  return (
    <View style={[styles.pageHeader, style]}>
      <View style={styles.topRow}>
        <View style={styles.eyebrow}>
          {icon ? <Icon name={icon} size={14} color={colors.goldInk} strokeWidth={1.6} /> : null}
          {eyebrow ? <AppText variant="label">{eyebrow}</AppText> : null}
          {!icon && !eyebrow ? <View /> : null}
        </View>
        {right}
      </View>
      <AppText variant="display">{title}</AppText>
      {subtitle ? <AppText variant="hand">{subtitle}</AppText> : null}
      <DashedRule style={{ marginTop: spacing.sm }} />
    </View>
  )
}

export function SectionHeader({
  title,
  caption,
  action,
  icon,
  iconTone = 'muted',
  style,
}: {
  title: string
  caption?: string
  action?: React.ReactNode
  icon?: IconName
  iconTone?: 'muted' | 'sage' | 'burgundy' | 'coffee' | 'gold'
  style?: StyleProp<ViewStyle>
}) {
  const iconColors = {
    muted: colors.inkFaint,
    sage: colors.sageInk,
    burgundy: colors.burgundy,
    coffee: colors.coffee,
    gold: colors.goldInk,
  } as const

  return (
    <View style={[styles.sectionHeader, style]}>
      <View style={{ flex: 1 }}>
        <View style={styles.titleRow}>
          {icon ? (
            <Icon name={icon} size={15} color={iconColors[iconTone]} strokeWidth={1.7} />
          ) : null}
          <AppText variant="subtitle" style={{ flexShrink: 1 }}>
            {title}
          </AppText>
        </View>
        {caption ? (
          <AppText variant="handSmall" tone="muted" style={{ marginTop: 1 }}>
            {caption}
          </AppText>
        ) : null}
      </View>
      {action}
    </View>
  )
}

export function DashedRule({
  style,
  tone = colors.ruleStrong,
}: {
  style?: StyleProp<ViewStyle>
  tone?: string
}) {
  return (
    <View
      style={[
        {
          borderBottomWidth: 1,
          borderStyle: 'dashed',
          borderBottomColor: tone,
          opacity: 0.6,
        },
        style,
      ]}
    />
  )
}

const styles = StyleSheet.create({
  pageHeader: {
    gap: 3,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    minHeight: 20,
  },
  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
})
