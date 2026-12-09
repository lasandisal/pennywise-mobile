/**
 * Page headers and section headings.
 *
 * A page opens with a small uppercase eyebrow, a Playfair title and a
 * handwritten line — the same masthead rhythm on every screen.
 */

import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { AppText } from './AppText'
import { colors, spacing } from '../theme/native'

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  right,
  style,
}: {
  eyebrow?: string
  title: string
  subtitle?: string
  right?: React.ReactNode
  style?: StyleProp<ViewStyle>
}) {
  return (
    <View style={[styles.pageHeader, style]}>
      <View style={styles.topRow}>
        <View style={styles.eyebrow}>
          {eyebrow ? <AppText variant="label">{eyebrow}</AppText> : <View />}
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
  style,
}: {
  title: string
  caption?: string
  action?: React.ReactNode
  style?: StyleProp<ViewStyle>
}) {
  return (
    <View style={[styles.sectionHeader, style]}>
      <View style={{ flex: 1 }}>
        <AppText variant="subtitle">{title}</AppText>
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
})
