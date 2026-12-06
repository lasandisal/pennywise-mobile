import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native'

import { colors, fonts, spacing } from '../theme/native'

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
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          padding: spacing.lg,
          backgroundColor: 'rgba(25, 28, 24, 0.55)',
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close options"
          onPress={onClose}
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
        />
        <View
          style={{
            maxHeight: '75%',
            padding: spacing.lg,
            backgroundColor: colors.parchment,
            borderWidth: 1.5,
            borderColor: colors.ink,
            borderRadius: 3,
          }}
        >
          <Text
            style={{
              fontFamily: fonts.systemDisplay,
              fontSize: 20,
              fontWeight: 'bold',
              color: colors.ink,
              marginBottom: spacing.md,
            }}
          >
            {title}
          </Text>
          <ScrollView keyboardShouldPersistTaps="handled">
            {items.map((item) => {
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
                  style={{
                    minHeight: 48,
                    justifyContent: 'center',
                    borderBottomWidth: 1,
                    borderBottomColor: `${colors.ink}25`,
                    paddingVertical: spacing.sm,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: fonts.systemBody,
                      fontSize: 16,
                      color: selected ? colors.sageText : colors.ink,
                    }}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              )
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}
