/**
 * MonthStepper — the page-flip control shared by Today, Ledger and Charts.
 *
 * It deliberately looks the same everywhere: a paper strip with a chevron on
 * each end, the month set in Playfair, and a calm "back to today" margin note.
 * Tapping the month opens the same paper month-picker on every screen.
 */

import { useState } from 'react'
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'

import { useMonth } from '../context/MonthContext'
import { colors, fonts, radius, shadows, spacing } from '../theme/native'
import { formatMonthTitle } from '../utils/formatDate'
import { AppText } from './AppText'
import { Icon } from './Icons'
import { PaperCard } from './PaperCard'
import { WashiTape } from './WashiTape'
import { DashedRule } from './SectionHeader'

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function MonthStepper({ subtitle }: { subtitle?: string }) {
  const {
    cursor,
    isCurrentMonth,
    goToPreviousMonth,
    goToNextMonth,
    goToCurrentMonth,
    setMonthYear,
  } = useMonth()

  const [pickerOpen, setPickerOpen] = useState(false)
  const [draftYear, setDraftYear] = useState(cursor.year)

  const openPicker = () => {
    setDraftYear(cursor.year)
    setPickerOpen(true)
  }

  const closePicker = () => setPickerOpen(false)

  return (
    <View style={styles.wrapper}>
      <View style={styles.strip}>
        <Pressable
          onPress={goToPreviousMonth}
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          hitSlop={6}
          style={({ pressed }) => [styles.step, pressed && styles.pressed]}
        >
          <Icon name="chevron-left" size={17} color={colors.mahogany} />
        </Pressable>

        <Pressable
          onPress={openPicker}
          accessibilityRole="button"
          accessibilityLabel={`Choose month and year. Currently ${formatMonthTitle(cursor.year, cursor.month)}`}
          style={({ pressed }) => [styles.monthButton, pressed && styles.pressed]}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
            }}
          >
            <Icon name="calendar" size={12} color={colors.inkFaint} strokeWidth={1.6} />
            <AppText variant="label">Viewing</AppText>
          </View>
          <View style={styles.monthLine}>
            <Text style={styles.monthText}>
              {MONTH_NAMES[cursor.month - 1]} {cursor.year}
            </Text>
            <Icon name="chevron-down" size={14} color={colors.inkMuted} />
          </View>
        </Pressable>

        <Pressable
          onPress={goToNextMonth}
          accessibilityRole="button"
          accessibilityLabel="Next month"
          hitSlop={6}
          style={({ pressed }) => [styles.step, styles.stepEnd, pressed && styles.pressed]}
        >
          <Icon name="chevron-right" size={17} color={colors.mahogany} />
        </Pressable>
      </View>

      {subtitle || !isCurrentMonth ? (
        <View style={styles.subRow}>
          {subtitle ? (
            <AppText variant="handSmall" tone="muted" style={{ flex: 1 }}>
              {subtitle}
            </AppText>
          ) : (
            <View style={{ flex: 1 }} />
          )}
          {!isCurrentMonth ? (
            <Pressable onPress={goToCurrentMonth} hitSlop={8} accessibilityRole="button">
              <AppText
                variant="handSmall"
                tone="burgundy"
                style={{
                  textDecorationLine: 'underline',
                  textDecorationStyle: 'dashed',
                }}
              >
                back to today
              </AppText>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <Modal
        visible={pickerOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closePicker}
      >
        <View style={styles.backdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={closePicker}
            accessibilityRole="button"
            accessibilityLabel="Close month picker"
          />
          <View style={styles.modalWrap}>
            <PaperCard
              layered
              tape="gold"
              tapePosition="top-centre"
              tapeLabel="flip the page"
              style={{ padding: spacing.xl, gap: spacing.lg }}
            >
              <View style={{ gap: 2 }}>
                <AppText variant="label">Ledger pages</AppText>
                <AppText variant="title">Choose a month</AppText>
              </View>

              <View style={styles.yearRow}>
                <Pressable
                  onPress={() => setDraftYear((year) => year - 1)}
                  accessibilityRole="button"
                  accessibilityLabel="Previous year"
                  style={({ pressed }) => [styles.yearBtn, pressed && styles.pressed]}
                >
                  <Icon name="chevron-left" size={16} color={colors.mahogany} />
                </Pressable>
                <Text style={styles.yearText}>{draftYear}</Text>
                <Pressable
                  onPress={() => setDraftYear((year) => year + 1)}
                  accessibilityRole="button"
                  accessibilityLabel="Next year"
                  style={({ pressed }) => [styles.yearBtn, pressed && styles.pressed]}
                >
                  <Icon name="chevron-right" size={16} color={colors.mahogany} />
                </Pressable>
              </View>

              <DashedRule />

              <View style={styles.monthGrid}>
                {MONTH_SHORT.map((name, index) => {
                  const monthNumber = index + 1
                  const active = draftYear === cursor.year && monthNumber === cursor.month
                  return (
                    <Pressable
                      key={name}
                      onPress={() => {
                        setMonthYear(draftYear, monthNumber)
                        closePicker()
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={({ pressed }) => [
                        styles.monthCell,
                        active && styles.monthCellActive,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.monthCellText,
                          active && styles.monthCellTextActive,
                        ]}
                      >
                        {name}
                      </Text>
                    </Pressable>
                  )
                })}
              </View>

              <View style={styles.modalFooter}>
                <Pressable
                  onPress={() => {
                    goToCurrentMonth()
                    closePicker()
                  }}
                  accessibilityRole="button"
                  hitSlop={8}
                >
                  <AppText
                    variant="handSmall"
                    tone="burgundy"
                    style={{ textDecorationLine: 'underline', textDecorationStyle: 'dashed' }}
                  >
                    jump to today
                  </AppText>
                </Pressable>
                <Pressable onPress={closePicker} accessibilityRole="button" hitSlop={8}>
                  <AppText variant="bodySmall" tone="muted">
                    close
                  </AppText>
                </Pressable>
              </View>

              <WashiTape colour="sage" position="bottom-left" width={54} rotate={4} />
            </PaperCard>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.xs,
  },
  strip: {
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: colors.cream,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    ...shadows.paper,
  },
  step: {
    width: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: colors.rule,
  },
  stepEnd: {
    borderRightWidth: 0,
    borderLeftWidth: 1,
    borderLeftColor: colors.rule,
  },
  monthButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    gap: 1,
  },
  monthLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  monthText: {
    fontFamily: fonts.displaySemi,
    fontSize: 16.5,
    lineHeight: 21,
    color: colors.ink,
    letterSpacing: 0.2,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: 2,
    minHeight: 18,
  },
  pressed: {
    opacity: 0.6,
  },
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  modalWrap: {
    width: '100%',
    maxWidth: 380,
  },
  yearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  yearBtn: {
    width: 42,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.parchmentDeep,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
  },
  yearText: {
    fontFamily: fonts.display,
    fontSize: 24,
    lineHeight: 29,
    color: colors.ink,
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  monthCell: {
    flexBasis: '31%',
    flexGrow: 1,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    backgroundColor: colors.parchment,
  },
  monthCellActive: {
    borderColor: colors.burgundy,
    backgroundColor: colors.expenseTint,
  },
  monthCellText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    color: colors.inkSoft,
  },
  monthCellTextActive: {
    fontFamily: fonts.bodySemi,
    color: colors.burgundyDeep,
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
})
