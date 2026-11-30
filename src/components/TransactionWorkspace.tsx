import { useState } from 'react'
import {
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'

import type { CreateTransactionInput, ReceiptDraft, Transaction } from '../types'
import { toCurrencyCode } from '../utils/money'
import { toDateInputValue, toTimeInputValue } from '../utils/formatDate'
import { ReceiptClip } from './ReceiptClip'
import { TransactionForm } from './TransactionForm'
import { VoiceClip } from './VoiceClip'
import { PaperCard } from './ui'
import { colors, fonts, spacing } from '../theme/native'

type EntryMode = 'manual' | 'voice' | 'receipt'

interface TransactionWorkspaceProps {
  editing: Transaction | null
  saving: boolean
  onSubmit: (input: CreateTransactionInput) => Promise<boolean>
  onCancelEdit: () => void
}

type FormPrefill = NonNullable<
  React.ComponentProps<typeof TransactionForm>['prefill']
>

const MODES: Array<{ key: EntryMode; label: string; icon: string }> = [
  { key: 'manual', label: 'Type manually', icon: '✍' },
  { key: 'voice', label: 'Speak', icon: '🎙' },
  { key: 'receipt', label: 'Scan receipt', icon: '📷' },
]

export function TransactionWorkspace({
  editing,
  saving,
  onSubmit,
  onCancelEdit,
}: TransactionWorkspaceProps) {
  const [mode, setMode] = useState<EntryMode>('manual')
  const [prefill, setPrefill] = useState<FormPrefill | null>(null)
  const [prefillSeq, setPrefillSeq] = useState(0)

  function handleDraftParsed(draft: ReceiptDraft) {
    setPrefill({
      type: draft.type,
      amount: draft.amount ?? '',
      currency: toCurrencyCode(draft.currency),
      category: draft.category,
      description: draft.note ?? '',
      date: draft.date
        ? toDateInputValue(new Date(draft.date))
        : toDateInputValue(new Date()),
      time: draft.date
        ? toTimeInputValue(new Date(draft.date))
        : toTimeInputValue(new Date()),
    })
    setPrefillSeq((sequence) => sequence + 1)
    setMode('manual')
  }

  function selectMode(next: EntryMode) {
    setMode(next)

    if (next !== 'manual') {
      setPrefill(null)
    }
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.parchment }}
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
    >
      <StatusBar barStyle="auto" />

      <PaperCard
        tilt={-0.3}
        tape="mustard"
        tapePosition="top-left"
        tapeLabel="new entry"
        style={{ padding: spacing.lg }}
      >
        <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-end' }}>
          <View>
            <Text style={{
              fontFamily: fonts.systemHand,
              fontSize: 16,
              color: colors.dustyText,
            }}>
              {editing ? 'Make a correction' : 'Choose how to add it'}
            </Text>
            <Text style={{
              fontFamily: fonts.systemDisplay,
              fontSize: 24,
              fontWeight: 'bold',
              color: colors.ink,
              marginTop: 4,
            }}>
              {editing ? 'Edit transaction' : 'Add transaction'}
            </Text>
          </View>
          <Text style={{
            fontSize: 13,
            color: colors.inkSoft,
          }}>
            {editing ? 'Update the entry, then save your changes.' : 'Review everything before it reaches the ledger.'}
          </Text>
        </View>

        <View style={{ marginTop: spacing.lg, flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
          {MODES.map((item) => (
            <TouchableOpacity
              key={item.key}
              onPress={() => selectMode(item.key)}
              disabled={Boolean(editing) || saving}
              style={{
                borderWidth: 2,
                borderStyle: 'dashed',
                paddingHorizontal: 12,
                paddingVertical: 12,
                borderColor: mode === item.key ? colors.rust : `${colors.ink}25`,
                backgroundColor: mode === item.key ? `${colors.rust}1a` : `${colors.cream}60`,
                borderRadius: 2,
                flex: 1,
                minWidth: 100,
                alignItems: 'center',
              }}
            >
              <Text style={{
                fontSize: 16,
                color: mode === item.key ? colors.rustText : `${colors.inkSoft}99`,
                fontFamily: fonts.systemHand,
                marginRight: 4,
              }}>
                {item.icon}
              </Text>
              <Text style={{
                fontSize: 12,
                color: mode === item.key ? colors.rustText : `${colors.inkSoft}99`,
                fontFamily: fonts.systemBody,
              }}>
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </PaperCard>

      {mode === 'voice' ? <VoiceClip onParsed={handleDraftParsed} /> : null}
      {mode === 'receipt' ? <ReceiptClip onParsed={handleDraftParsed} /> : null}

      <TransactionForm
        key={`${editing?._id ?? 'new'}-${prefillSeq}`}
        editing={editing}
        prefill={prefill}
        saving={saving}
        onSubmit={onSubmit}
        onCancelEdit={onCancelEdit}
      />
    </ScrollView>
  )
}
