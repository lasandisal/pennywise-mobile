import { useMemo } from 'react'

import { useCurrency } from '../context/CurrencyContext'
import type { MonthCursor } from '../hooks/useMonthLedger'
import type { Investment, Sticker, Transaction } from '../types'
import { summariseConverted } from '../utils/stats'
import { formatMonthTitle, formatShortDate } from '../utils/formatDate'
import { EmptyState, PaperCard, ScrapbookSticker, Stamp } from './ui'
import type { TapeColour } from './ui'

interface DashboardProps {
  cursor: MonthCursor
  entries: Transaction[]
  holdings: Investment[]
  stickers: Sticker[]
  loading: boolean
  onGoToLedger: () => void
  onGoToVault: () => void
}

const STICKER_TONE: Record<string, TapeColour | 'sage' | 'rust' | 'dusty' | 'mustard'> = {
  first_pin: 'dusty',
  ten_entries: 'mustard',
  seven_day_streak: 'sage',
  thirty_day_streak: 'rust',
  first_holding: 'sage',
  savings_pot: 'mustard',
}

interface FigureCardProps {
  label: string
  value: string
  tone: 'rust' | 'sage' | 'mustard'
  tape: TapeColour
  icon: string
  tilt: number
  /** Spelled out beside the icon so colour is never the only cue. */
  direction: string
}

/**
 * A ledger figure on its own slip of paper.
 *
 * The tone is never the only signal: every card carries an icon and a written label,
 * so income and expense stay distinguishable without relying on colour.
 */
function FigureCard({ label, value, tone, tape, icon, tilt, direction }: FigureCardProps) {
  const valueTone =
    tone === 'rust'
      ? 'text-rust-text'
      : tone === 'sage'
        ? 'text-sage-text'
        : 'text-[#8a6420]'

  return (
    <PaperCard
      tilt={tilt}
      tape={tape}
      tapePosition="top-right"
      tapeLabel={label.toLowerCase()}
      className="p-4 sm:p-5"
    >
      <p className="font-hand text-lg text-dusty-text">{label}</p>

      <p
        className={`tabular mt-1 break-words text-2xl font-bold sm:text-3xl ${valueTone}`}
      >
        {value}
      </p>

      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-soft">
        <span aria-hidden="true">{icon}</span>
        <span>{direction}</span>
      </p>
    </PaperCard>
  )
}

/** Today's Page: the month's balance, income, expenses and the most recent entries. */
export function Dashboard({
  cursor,
  entries,
  holdings,
  stickers,
  loading,
  onGoToLedger,
  onGoToVault,
}: DashboardProps) {
  const { convert, money, format } = useCurrency()

  // Convert first, then sum — entries may be written in different currencies.
  const summary = useMemo(
    () => summariseConverted(entries, convert),
    [entries, convert],
  )

  const recent = useMemo(
    () =>
      [...entries]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 5),
    [entries],
  )

  const isNegative = summary.balanceMinor < 0

  const vaultCurrent = useMemo(
    () =>
      holdings.reduce(
        (total, holding) => total + convert(holding.currentMinor, holding.currency),
        0,
      ),
    [holdings, convert],
  )

  return (
    <section className="flex flex-col gap-8">
      {/* ── balance ─────────────────────────────────────────── */}
      <PaperCard tilt={-0.6} tape="mustard" tapePosition="top-left" tapeLabel="balance" className="p-5 sm:p-7">
        <p className="font-hand text-xl text-dusty-text">The month at a glance</p>

        <p
          className={`tabular mt-1 text-4xl font-black sm:text-5xl ${
            isNegative ? 'text-rust-text' : 'text-sage-text'
          }`}
        >
          {format(summary.balanceMinor)}
        </p>

        <p className="mt-1 text-sm text-ink-soft">
          {isNegative
            ? '↓ spent more than came in this month'
            : '↑ left over this month'}
          {' · '}
          {summary.entryCount} {summary.entryCount === 1 ? 'entry' : 'entries'} in{' '}
          {formatMonthTitle(cursor.year, cursor.month)}
        </p>

        <hr className="dotted-rule my-5" />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <FigureCard
            label="Left over"
            value={format(summary.balanceMinor)}
            tone={isNegative ? 'rust' : 'sage'}
            tape="sage"
            icon={isNegative ? '↓' : '↑'}
            direction={isNegative ? 'spent more than came in' : 'kept back this month'}
            tilt={-0.5}
          />
          <FigureCard
            label="Money in"
            value={format(summary.incomeMinor)}
            tone="sage"
            tape="mustard"
            icon="↑"
            direction="income pinned this month"
            tilt={0.7}
          />
          <FigureCard
            label="Money out"
            value={format(summary.expenseMinor)}
            tone="rust"
            tape="rust"
            icon="↓"
            direction="expenses pinned this month"
            tilt={-0.8}
          />
          <FigureCard
            label="The vault"
            value={format(vaultCurrent)}
            tone="sage"
            tape="dusty"
            icon="❧"
            direction="pressed into holdings"
            tilt={0.4}
          />
        </div>
      </PaperCard>

      {stickers.length > 0 ? (
        <PaperCard tilt={0.3} tape="mustard" tapePosition="top-right" tapeLabel="stamps" className="p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-ink">
              Scrapbook stamps
            </h2>
            <button
              type="button"
              onClick={onGoToVault}
              className="font-hand text-lg text-rust-text underline decoration-dashed underline-offset-4 hover:text-rust"
            >
              open the vault →
            </button>
          </div>

          <p className="mt-1 text-sm text-ink-soft">
            earned stamps sit bold on the page; the rest wait as faint outlines
          </p>

          <div className="mt-4 flex flex-wrap gap-3">
            {stickers.map((sticker, index) => (
              <span
                key={sticker.id}
                style={{ transform: `rotate(${(index % 5) - 2}deg)` }}
                className="inline-block"
              >
                <ScrapbookSticker
                  title={sticker.title}
                  hint={sticker.hint}
                  earned={sticker.earned}
                  tone={
                    (STICKER_TONE[sticker.id] as 'sage' | 'rust' | 'dusty' | 'mustard') ??
                    'dusty'
                  }
                />
              </span>
            ))}
          </div>
        </PaperCard>
      ) : null}

      {/* ── recent entries ──────────────────────────────────── */}
      <div>
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-ink">
            Recently pinned
          </h2>
          <button
            type="button"
            onClick={onGoToLedger}
            className="font-hand text-lg text-rust-text underline decoration-dashed underline-offset-4 hover:text-rust"
          >
            open the ledger →
          </button>
        </div>

        {loading ? (
          <p className="py-6 text-center font-hand text-xl text-ink-soft/70">
            turning the page…
          </p>
        ) : recent.length === 0 ? (
          <PaperCard tilt={0.4} className="p-2">
            <EmptyState
              message="Nothing pinned yet. Your first page is waiting."
              caption="Pin an entry from the margin and it will appear here."
            />
          </PaperCard>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {recent.map((entry) => (
              <li key={entry._id}>
                <PaperCard
                  tilt={(entry._id.charCodeAt(0) % 3) - 1}
                  className="p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Stamp tone={entry.type === 'income' ? 'sage' : 'rust'}>
                        {entry.category}
                      </Stamp>
                      <p className="mt-2 truncate text-sm text-ink-soft">
                        {entry.description || entry.type}
                      </p>
                      <p className="text-xs text-ink-soft/70">
                        {formatShortDate(entry.date)}
                      </p>
                    </div>

                    <p
                      className={`tabular shrink-0 text-lg font-bold ${
                        entry.type === 'income' ? 'text-sage-text' : 'text-rust-text'
                      }`}
                    >
                      <span aria-hidden="true" className="mr-1 text-xs">
                        {entry.type === 'income' ? '↑' : '↓'}
                      </span>
                      {money(entry.amountMinor, entry.currency)}
                    </p>
                  </div>
                </PaperCard>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}