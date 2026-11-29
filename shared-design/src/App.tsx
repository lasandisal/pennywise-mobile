import { useCallback, useEffect, useState } from 'react'

import { AuthProvider, useAuth } from './context/AuthContext'
import { CurrencyProvider, useCurrency } from './context/CurrencyContext'
import { useMonthLedger } from './hooks/useMonthLedger'
import { useVault } from './hooks/useVault'
import { useStickers } from './hooks/useStickers'
import { AuthCard } from './pages/AuthCard'
import { SettingsPage } from './pages/SettingsPage'
import { ActivityPage } from './pages/ActivityPage'
import { PageShell, type ViewName } from './components/layout/PageShell'
import { TransactionWorkspace } from './components/TransactionWorkspace'
import { Dashboard } from './components/Dashboard'
import { TransactionList } from './components/TransactionList'
import { InvestmentForm } from './components/InvestmentForm'
import { VaultPage } from './components/VaultPage'
import { Visualizer } from './components/Visualizer'
import { StickyNote } from './components/ui'
import { formatMonthTitle } from './utils/formatDate'
import { getToken } from './api/client'
import type {
  CreateInvestmentInput,
  CreateTransactionInput,
  Investment,
  Transaction,
} from './types'

/** The month stepper — flip back through earlier months like pages. */
function MonthStepper({
  year,
  month,
  onPrevious,
  onNext,
  onToday,
  onMonthChange,
  disabled,
}: {
  year: number
  month: number
  onPrevious: () => void
  onNext: () => void
  onToday: () => void
  onMonthChange: (value: string) => void
  disabled: boolean
}) {
  return (
    <div className="flex flex-nowrap items-center justify-center gap-2 xl:justify-end">
      <button
        type="button"
        onClick={onPrevious}
        disabled={disabled}
        aria-label="Previous month"
        className="ink-btn shrink-0 whitespace-nowrap px-2.5 py-1 text-xs disabled:opacity-40 sm:text-sm"
      >
        ← back
      </button>

      <label className="relative shrink-0">
        <span className="sr-only">Choose month</span>
        <select
          value={month}
          onChange={(event) =>
            onMonthChange(`${year}-${event.target.value.padStart(2, '0')}`)
          }
          disabled={disabled}
          aria-label="Choose month"
          className="month-picker font-display text-sm font-bold text-ink sm:text-lg"
        >
          {[
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December',
          ].map((name, index) => (
            <option key={name} value={index + 1}>{name}</option>
          ))}
        </select>
      </label>

      <label className="relative shrink-0">
        <span className="sr-only">Choose year</span>
        <select
          value={year}
          onChange={(event) => onMonthChange(`${event.target.value}-${String(month).padStart(2, '0')}`)}
          disabled={disabled}
          aria-label="Choose year"
          className="month-picker font-display text-sm font-bold text-ink sm:text-lg"
        >
          {Array.from({ length: 31 }, (_, index) => new Date().getFullYear() - 25 + index).map((optionYear) => (
            <option key={optionYear} value={optionYear}>{optionYear}</option>
          ))}
        </select>
      </label>

      <button
        type="button"
        onClick={onNext}
        disabled={disabled}
        aria-label="Next month"
        className="ink-btn shrink-0 whitespace-nowrap px-2.5 py-1 text-xs disabled:opacity-40 sm:text-sm"
      >
        forward →
      </button>

      <button
        type="button"
        onClick={onToday}
        disabled={disabled}
        className="shrink-0 whitespace-nowrap font-hand text-base text-rust-text underline decoration-dashed underline-offset-4 disabled:opacity-40 sm:text-lg"
      >
        back to today
      </button>
    </div>
  )
}

const HEADINGS: Record<ViewName, string> = {
  today: "Today's Page",
  ledger: 'The Ledger',
  activity: 'Activity',
  vault: 'The Vault',
  scrapbook: 'Scrapbook of the Month',
  transaction: 'Add Transaction',
  notes: 'Margin Notes',
}

function LedgerApp() {
  const { user, initialising } = useAuth()
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')

  if (initialising) {
    return (
      <div className="paper vignette flex min-h-screen items-center justify-center">
        <p className="relative z-10 font-hand text-2xl text-ink-soft/70">
          opening the ledger…
        </p>
      </div>
    )
  }

  if (!user) {
    return <AuthCard mode={authMode} onSwitch={() => setAuthMode(authMode === 'login' ? 'register' : 'login')} />
  }

  return <AuthenticatedLedgerApp />
}

function AuthenticatedLedgerApp() {
  const { user, logout } = useAuth()
  const { display } = useCurrency()
  const [view, setView] = useState<ViewName>('today')
  const [editing, setEditing] = useState<Transaction | null>(null)
  const [editingHolding, setEditingHolding] = useState<Investment | null>(null)

  const {
    cursor,
    entries,
    summary,
    loading,
    saving,
    error,
    clearError,
    goToPreviousMonth,
    goToNextMonth,
    goToCurrentMonth,
    goToMonth,
    create,
    update,
    remove,
    search,
  } = useMonthLedger()

  const {
    holdings,
    loading: vaultLoading,
    saving: vaultSaving,
    error: vaultError,
    clearError: clearVaultError,
    create: createHolding,
    update: updateHolding,
    remove: removeHolding,
    withdraw: withdrawHolding,
  } = useVault()
  const stickers = useStickers(
    `${entries.map((entry) => entry.updatedAt).join(',')}|${holdings.map((holding) => holding.updatedAt).join(',')}`,
  )

  useEffect(() => {
    if (user && !getToken()) {
      logout()
    }
  }, [user, logout])

  // One submit path for both modes: when an entry is open for correction we PATCH it,
  // otherwise we POST a new one. Either way the month is re-read from the server.
  const handleFormSubmit = useCallback(
    async (input: CreateTransactionInput) => {
      if (!editing) {
        const ok = await create(input)
        if (ok) {
          setEditing(null)
          setView('ledger')
        }
        return ok
      }

      const ok = await update(editing._id, input)

      if (ok) {
        setEditing(null)
        setView('ledger')
      }

      return ok
    },
    [editing, create, update],
  )

  const handleHoldingSubmit = useCallback(
    async (input: CreateInvestmentInput) => {
      if (!editingHolding) {
        return createHolding(input)
      }

      const ok = await updateHolding(editingHolding._id, input)

      if (ok) {
        setEditingHolding(null)
      }

      return ok
    },
    [editingHolding, createHolding, updateHolding],
  )

  /* ── signed in ──────────────────────────────────────────── */

  const monthTitle = formatMonthTitle(cursor.year, cursor.month)
  // Margin Notes has no month to step through.
  const showMonthNav = view !== 'notes' && view !== 'vault' && view !== 'transaction' && view !== 'activity'

  const caption =
    view === 'today'
      ? `${monthTitle} · every coin recorded, every month pressed between the pages`
      : view === 'ledger'
        ? `${monthTitle} · ${summary.entryCount} ${summary.entryCount === 1 ? 'entry' : 'entries'} pressed into the page`
        : view === 'vault'
        ? `${holdings.length} ${holdings.length === 1 ? 'holding' : 'holdings'} · read in ${display}`
        : view === 'scrapbook'
          ? `${monthTitle} · read in ${display}`
          : 'scribbled in the margin, beside the figures'

  return (
    <PageShell
      title={HEADINGS[view]}
      heading={HEADINGS[view]}
      caption={caption}
      activeView={view}
      onNavigate={setView}
      busy={saving || vaultSaving}
      headerAction={
        showMonthNav ? (
          <MonthStepper
            year={cursor.year}
            month={cursor.month}
            onPrevious={goToPreviousMonth}
            onNext={goToNextMonth}
            onToday={goToCurrentMonth}
            onMonthChange={(value) => {
              const [year, month] = value.split('-').map(Number)
              if (year && month >= 1 && month <= 12) {
                goToMonth(year, month)
              }
            }}
            disabled={saving}
          />
        ) : null
      }
      sidebarFooter={
        <>
          <p className="font-hand text-lg leading-tight text-ink">
            {user?.name}
          </p>
          <p className="truncate text-xs text-ink-soft">{user?.email}</p>

          <button
            type="button"
            onClick={logout}
            disabled={saving}
            className="ink-btn mt-3 w-full px-3 py-1.5 text-xs disabled:opacity-40"
          >
            Sign out
          </button>
        </>
      }
      aside={
        view === 'vault' ? (
          <InvestmentForm
            key={editingHolding?._id ?? 'new-holding'}
            editing={editingHolding}
            saving={vaultSaving}
            onSubmit={handleHoldingSubmit}
            onCancelEdit={() => setEditingHolding(null)}
          />
        ) : null
      }
    >
      {error || vaultError ? (
        <div className="mb-6">
          <StickyNote label="something went wrong" tone="warn">
            <span className="flex items-start justify-between gap-3">
              <span>{error ?? vaultError}</span>
              <button
                type="button"
                onClick={() => {
                  clearError()
                  clearVaultError()
                }}
                className="shrink-0 font-hand text-lg underline decoration-dashed underline-offset-2"
              >
                dismiss
              </button>
            </span>
          </StickyNote>
        </div>
      ) : null}

      <div key={view} className="page-turn">
        {view === 'notes' ? <SettingsPage /> : null}
        {view === 'activity' ? <ActivityPage /> : null}
        {view === 'transaction' ? (
          <TransactionWorkspace
            editing={editing}
            saving={saving}
            onSubmit={handleFormSubmit}
            onCancelEdit={() => setEditing(null)}
          />
        ) : null}

        {view === 'today' ? (
          <Dashboard
            cursor={cursor}
            entries={entries}
            holdings={holdings}
            stickers={stickers}
            loading={loading}
            onGoToLedger={() => setView('ledger')}
            onGoToVault={() => setView('vault')}
          />
        ) : null}

        {view === 'ledger' ? (
          <TransactionList
            entries={entries}
            loading={loading}
            saving={saving}
            editingId={editing?._id ?? null}
            onEdit={(entry) => {
              setEditing(entry)
              setView('transaction')
            }}
            onCancelEdit={() => setEditing(null)}
            onDelete={(entry) => void remove(entry._id)}
            onSearch={search}
          />
        ) : null}

        {view === 'vault' ? (
          <VaultPage
            holdings={holdings}
            loading={vaultLoading}
            saving={vaultSaving}
            editingId={editingHolding?._id ?? null}
            onEdit={(holding) => setEditingHolding(holding)}
            onCancelEdit={() => setEditingHolding(null)}
            onDelete={(holding) => void removeHolding(holding._id)}
            onWithdraw={(holding, input) => withdrawHolding(holding._id, input)}
          />
        ) : null}

        {view === 'scrapbook' ? (
          <Visualizer
            entries={entries}
            loading={loading}
            year={cursor.year}
            month={cursor.month}
          />
        ) : null}
      </div>
    </PageShell>
  )
}

export default function App() {
  return (
    <CurrencyProvider>
      <AuthProvider>
        <LedgerApp />
      </AuthProvider>
    </CurrencyProvider>
  )
}