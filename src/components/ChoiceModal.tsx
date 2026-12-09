/**
 * ChoiceModal — a small paper slip for picking one option.
 *
 * Used for currencies and expense categories, so it keeps the same cream sheet,
 * ruled rows and dashed separators as the rest of the journal.
 */

import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'

import { colors, spacing } from '../theme/native'
import { AppText } from './AppText'
import { Icon } from './Icons'
import { PaperCard } from './PaperCard'

export interface ChoiceItem {
  value: string
  label: string
}

interface ChoiceModalProps {
  visible: boolean
  title: string
  items: readonly ChoiceItem[]
  selectedValue: string
  onSelect: (value: string) => void
  onClose: () => void
}

export function ChoiceModal({
  visible,
  title,
  items,
  selectedValue,
  onSelect,
  onClose,
}: ChoiceModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close options"
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.wrap}>
          <PaperCard
            layered
            tape="gold"
            tapePosition="top-centre"
            tapeLabel="choose one"
            style={{ padding: spacing.lg, paddingTop: spacing.xxl, gap: spacing.sm }}
          >
            <View style={{ gap: 1 }}>
              <AppText variant="label">Options</AppText>
              <AppText variant="title">{title}</AppText>
            </View>

            <View style={styles.rule} />

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              style={{ maxHeight: 380 }}
            >
              {items.map((item, index) => {
                const selected = item.value === selectedValue
                return (
                  <Pressable
                    key={item.value}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      onSelect(item.value)
                      onClose()
                    }}
                    style={({ pressed }) => [
                      styles.row,
                      index > 0 && styles.rowRule,
                      pressed && { opacity: 0.6 },
                    ]}
                  >
                    <AppText
                      variant="body"
                      style={{
                        flex: 1,
                        color: selected ? colors.burgundyDeep : colors.ink,
                      }}
                    >
                      {item.label}
                    </AppText>
                    {selected ? (
                      <Icon name="check" size={16} color={colors.burgundy} strokeWidth={2} />
                    ) : null}
                  </Pressable>
                )
              })}
            </ScrollView>

            <Pressable onPress={onClose} accessibilityRole="button" style={styles.close}>
              <AppText variant="handSmall" tone="muted">
                close
              </AppText>
            </Pressable>
          </PaperCard>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.overlay,
  },
  wrap: {
    width: '100%',
    maxWidth: 400,
  },
  rule: {
    height: 1,
    borderBottomWidth: 1,
    borderStyle: 'dashed',
    borderBottomColor: colors.ruleStrong,
    opacity: 0.6,
    marginVertical: spacing.xs,
  },
  row: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  rowRule: {
    borderTopWidth: 1,
    borderTopColor: colors.ruleFaint,
  },
  close: {
    alignSelf: 'flex-end',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
})
