/**
 * NotePopup — a small margin link that opens the full help note in a paper slip.
 *
 * The long, evergreen explanations do not belong in the page flow. The link stays
 * quiet, and the note appears in a dismissible dialog only when it is asked for.
 */

import { useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'

import { colors, radius, spacing } from '../theme/native'
import { AppText } from './AppText'
import { Icon } from './Icons'
import { InkButton } from './InkButton'
import { PaperCard } from './PaperCard'

type NotePopupProps = {
  children: React.ReactNode
  label?: string
}

export function NotePopup({ children, label = 'note' }: NotePopupProps) {
  const [visible, setVisible] = useState(false)

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Read note: ${label}`}
        accessibilityHint="Opens the full explanation in a dialog"
        hitSlop={6}
        onPress={() => setVisible(true)}
        style={({ pressed }) => [styles.trigger, pressed && styles.triggerPressed]}
      >
        <Icon name="note" size={14} color={colors.sageInk} strokeWidth={1.7} />
        <AppText variant="hand" style={styles.triggerLabel}>
          {label}
        </AppText>
        <AppText variant="caption" tone="coffee" style={styles.triggerAction}>
          read note
        </AppText>
        <Icon name="chevron-right" size={13} color={colors.coffee} strokeWidth={1.7} />
      </Pressable>

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.backdrop}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close note"
            onPress={() => setVisible(false)}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.wrap}>
            <PaperCard
              layered
              tape="sage"
              tapePosition="top-centre"
              tapeLabel="a note from the margin"
              accessibilityViewIsModal
              style={styles.card}
            >
              <View style={styles.heading}>
                <View style={styles.headingIcon}>
                  <Icon name="note" size={16} color={colors.sageInk} strokeWidth={1.8} />
                </View>
                <AppText variant="title" style={styles.title}>
                  {label}
                </AppText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close note"
                  hitSlop={8}
                  onPress={() => setVisible(false)}
                  style={({ pressed }) => [styles.closeIcon, pressed && { opacity: 0.55 }]}
                >
                  <Icon name="close" size={18} color={colors.inkMuted} strokeWidth={1.8} />
                </Pressable>
              </View>

              <View style={styles.rule} />

              <ScrollView
                showsVerticalScrollIndicator={false}
                style={styles.bodyScroll}
              >
                <AppText variant="body" style={styles.body}>
                  {children}
                </AppText>
              </ScrollView>

              <InkButton
                variant="secondary"
                icon="check"
                onPress={() => setVisible(false)}
                style={styles.closeButton}
              >
                Got it
              </InkButton>
            </PaperCard>
          </View>
        </View>
      </Modal>
    </>
  )
}

const styles = StyleSheet.create({
  trigger: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.sageTint,
    borderColor: colors.sage,
    borderRadius: radius.full,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.xs,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  triggerPressed: {
    opacity: 0.68,
  },
  triggerLabel: {
    color: colors.inkSoft,
    fontSize: 15,
  },
  triggerAction: {
    textDecorationLine: 'underline',
  },
  backdrop: {
    alignItems: 'center',
    backgroundColor: colors.overlay,
    flex: 1,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  wrap: {
    maxWidth: 440,
    width: '100%',
  },
  card: {
    gap: spacing.sm,
    padding: spacing.xl,
    paddingTop: spacing.xxxl,
  },
  heading: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  headingIcon: {
    alignItems: 'center',
    backgroundColor: colors.sageTint,
    borderColor: colors.sage,
    borderRadius: 16,
    borderWidth: 1,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  title: {
    flex: 1,
  },
  closeIcon: {
    alignItems: 'center',
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  rule: {
    borderBottomColor: colors.ruleStrong,
    borderBottomWidth: 1,
    borderStyle: 'dashed',
    height: 1,
    marginVertical: spacing.xs,
    opacity: 0.6,
  },
  bodyScroll: {
    maxHeight: 360,
  },
  body: {
    lineHeight: 22,
  },
  closeButton: {
    alignSelf: 'flex-end',
    marginTop: spacing.xs,
  },
})
