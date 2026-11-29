import { useCurrency } from '../context/CurrencyContext'
import { useAuth } from '../context/AuthContext'
import type { CurrencyCode } from '../utils/money'
import { InkButton, PaperCard, StickyNote } from '../components/ui'

/** Margin Notes: the currency selector and the signed-in reader's details. */
export function SettingsPage() {
  const { display, setDisplay, options, rates, base } = useCurrency()
  const { user, logout } = useAuth()

  return (
    <div className="flex flex-col gap-6">
      {/* ── currency ───────────────────────────────────────── */}
      <PaperCard tilt={-0.4} tape="dusty" tapePosition="top-left" tapeLabel="currency" className="p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold text-ink">
          Display currency
        </h2>

        <p className="mt-1 font-hand text-lg text-dusty-text">
          choose how amounts are shown across your pages
        </p>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {(Object.keys(options) as CurrencyCode[]).map((code) => {
            const option = options[code]
            const selected = code === display

            return (
              <button
                key={code}
                type="button"
                onClick={() => setDisplay(code)}
                aria-pressed={selected}
                className={`flex items-center justify-between gap-3 border-2 border-dashed px-3 py-2 text-left transition-colors ${
                  selected
                    ? 'border-rust bg-rust/10'
                    : 'border-ink/20 hover:border-ink/45'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span aria-hidden="true" className="text-lg text-ink-soft">
                    {option.symbol}
                  </span>
                  <span className="font-body text-sm">
                    {code}
                    <span className="block font-hand text-sm text-ink-soft/80">
                      {option.name}
                    </span>
                  </span>
                </span>

                <span
                  className={`font-hand text-lg ${
                    selected ? 'text-rust-text' : 'text-ink-soft/60'
                  }`}
                >
                  {selected ? '✓ in use' : 'use this'}
                </span>
              </button>
            )
          })}
        </div>

        <div className="mt-5">
          <StickyNote label="how this works">
            This changes display only. Existing entries keep their original currency
            and amount in the database. For example, changing USD to LKR shows the
            same entries converted to rupees; it does not rewrite or double-convert
            them. New manual entries will default to the currency you select here.
          </StickyNote>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-dashed border-ink/20 pt-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="font-hand text-base text-dusty-text">base</dt>
            <dd className="font-body text-ink">{base}</dd>
          </div>

          <div>
            <dt className="font-hand text-base text-dusty-text">1 USD buys</dt>
            <dd className="tabular font-body text-ink">
              {rates[display].toLocaleString('en-US', { maximumFractionDigits: 4 })}{' '}
              {display}
            </dd>
          </div>

          <div>
            <dt className="font-hand text-base text-dusty-text">rounding</dt>
            <dd className="font-body text-ink">at the last step</dd>
          </div>
        </dl>

        <p className="mt-3 text-xs text-ink-soft/80">
          These are fixed reference rates so the switcher works offline. Live rates
          arrive with the backend's exchange-rate endpoint.
        </p>
      </PaperCard>

      {/* ── the reader ─────────────────────────────────────── */}
      <PaperCard tilt={0.5} tape="sage" tapePosition="top-right" tapeLabel="you" className="p-5 sm:p-6">
        <h2 className="font-display text-xl font-bold text-ink">
          The one keeping this ledger
        </h2>

        <p className="mt-3 font-body text-lg text-ink">{user?.name}</p>
        <p className="text-sm text-ink-soft">{user?.email}</p>

        <div className="mt-5">
          <InkButton variant="primary" onClick={logout}>
            Close the ledger
          </InkButton>
        </div>

        <p className="mt-3 text-xs text-ink-soft/80">
          Signing out clears the stored token. Your entries stay exactly where they are.
        </p>
      </PaperCard>
    </div>
  )
}