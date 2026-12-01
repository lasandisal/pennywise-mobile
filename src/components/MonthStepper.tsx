/**
 * MonthStepper — flip through months like pages of a diary.
 *
 * Matches the web app's `< back | Month Year | forward > | back to today` bar
 * with a native modal picker for jumping straight to any month and year.
 */

import { useState } from 'react'
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'

import { useMonth } from '../context/MonthContext'
import { colors, fonts, spacing } from '../theme/native'
import { formatMonthTitle } from '../utils/formatDate'
import { PaperCard } from './PaperCard'

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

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

  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
        <TouchableOpacity
          onPress={goToPreviousMonth}
          accessibilityLabel="Previous month"
          style={styles.stepBtn}
        >
          <Text style={styles.stepBtnText}>{'< back'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={openPicker}
          accessibilityLabel="Choose month and year"
          style={styles.monthBtn}
        >
          <Text style={styles.monthText}>
            {formatMonthTitle(cursor.year, cursor.month)} ▾
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={goToNextMonth}
          accessibilityLabel="Next month"
          style={styles.stepBtn}
        >
          <Text style={styles.stepBtnText}>{'next >'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.subRow}>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : <View />}
        {!isCurrentMonth ? (
          <TouchableOpacity onPress={goToCurrentMonth}>
            <Text style={styles.todayLink}>back to today</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <Modal
        visible={pickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setPickerOpen(false)}>
          <Pressable style={styles.modalCardWrap} onPress={(e) => e.stopPropagation()}>
            <PaperCard
              tape="mustard"
              tapePosition="top-right"
              tapeLabel="flip page"
              style={styles.modalCard}
            >
              <Text style={styles.modalTitle}>Choose a month</Text>

              <View style={styles.yearRow}>
                <TouchableOpacity
                  onPress={() => setDraftYear((y) => y - 1)}
                  style={styles.yearBtn}
                >
                  <Text style={styles.stepBtnText}>{'<'}</Text>
                </TouchableOpacity>
                <Text style={styles.yearText}>{draftYear}</Text>
                <TouchableOpacity
                  onPress={() => setDraftYear((y) => y + 1)}
                  style={styles.yearBtn}
                >
                  <Text style={styles.stepBtnText}>{'>'}</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.monthGrid}>
                {MONTH_NAMES.map((name, idx) => {
                  const monthNumber = idx + 1
                  const active =
                    draftYear === cursor.year && monthNumber === cursor.month
                  return (
                    <TouchableOpacity
                      key={name}
                      onPress={() => {
                        setMonthYear(draftYear, monthNumber)
                        setPickerOpen(false)
                      }}
                      style={[
                        styles.monthCell,
                        active && styles.monthCellActive,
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
                    </TouchableOpacity>
                  )
                })}
              </View>

              <View style={styles.modalFooter}>
                <TouchableOpacity
                  onPress={() => {
                    goToCurrentMonth()
                    setPickerOpen(false)
                  }}
                >
                  <Text style={styles.todayLink}>jump to today</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setPickerOpen(false)}>
                  <Text style={styles.closeText}>close</Text>
                </TouchableOpacity>
              </View>
            </PaperCard>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  stepBtn: {
    backgroundColor: colors.cream,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  stepBtnText: {
    fontFamily: fonts.systemBody,
    fontSize: 12,
    color: colors.ink,
  },
  monthBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: `${colors.ink}66`,
    paddingVertical: 6,
  },
  monthText: {
    fontFamily: fonts.systemDisplay,
    fontSize: 17,
    fontWeight: 'bold',
    color: colors.ink,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 18,
  },
  subtitle: {
    fontSize: 12,
    color: colors.inkSoft,
  },
  todayLink: {
    fontFamily: fonts.systemHand,
    fontSize: 15,
    color: colors.rustText,
    textDecorationLine: 'underline',
    textDecorationStyle: 'dashed',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(59, 47, 47, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCardWrap: {
    width: '100%',
    maxWidth: 360,
  },
  modalCard: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  modalTitle: {
    fontFamily: fonts.systemDisplay,
    fontSize: 19,
    fontWeight: 'bold',
    color: colors.ink,
  },
  yearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  yearBtn: {
    backgroundColor: colors.parchment,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 3,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  yearText: {
    fontFamily: fonts.systemDisplay,
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.ink,
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  monthCell: {
    width: '31.5%',
    paddingVertical: 9,
    alignItems: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    borderRadius: 2,
    backgroundColor: colors.parchment,
  },
  monthCellActive: {
    borderColor: colors.rust,
    backgroundColor: `${colors.rust}1f`,
  },
  monthCellText: {
    fontFamily: fonts.systemBody,
    fontSize: 13,
    color: colors.ink,
  },
  monthCellTextActive: {
    color: colors.rustText,
    fontWeight: 'bold',
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  closeText: {
    fontFamily: fonts.systemBody,
    fontSize: 13,
    color: colors.inkSoft,
  },
})
