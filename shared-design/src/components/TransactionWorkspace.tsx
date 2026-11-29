import { useState } from 'react'

import type { CreateTransactionInput, ReceiptDraft, Transaction } from '../types'
import { toCurrencyCode } from '../utils/money'
import { toDateInputValue, toTimeInputValue } from '../utils/formatDate'
import { ReceiptClip } from './ReceiptClip'
import { TransactionForm } from './TransactionForm'
import { VoiceClip } from './VoiceClip'
import { PaperCard } from './ui'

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
    <section className="flex flex-col gap-5">
      <PaperCard tilt={-0.3} tape="mustard" tapePosition="top-left" tapeLabel="new entry" className="p-5 sm:p-7">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-hand text-lg text-dusty-text">
              {editing ? 'Make a correction' : 'Choose how to add it'}
            </p>
            <h2 className="font-display text-2xl font-bold text-ink">
              {editing ? 'Edit transaction' : 'Add transaction'}
            </h2>
          </div>
          <p className="text-sm text-ink-soft">
            {editing ? 'Update the entry, then save your changes.' : 'Review everything before it reaches the ledger.'}
          </p>
        </div>

        <div className="mt-5 grid gap-2 sm:grid-cols-3" role="tablist" aria-label="Transaction input method">
          {MODES.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={mode === item.key}
              onClick={() => selectMode(item.key)}
              disabled={Boolean(editing) || saving}
              className={`border-2 border-dashed px-3 py-3 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                mode === item.key
                  ? 'border-rust bg-rust/10 text-rust-text'
                  : 'border-ink/20 text-ink-soft hover:border-ink/40 hover:text-ink'
              }`}
            >
              <span aria-hidden="true" className="mr-1.5">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>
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
    </section>
  )
}
