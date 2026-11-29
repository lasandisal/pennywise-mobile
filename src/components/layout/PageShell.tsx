import type { ReactNode } from 'react'

import { Ornament } from '../ui'
import { LogoBanner } from '../brand/LogoBanner'

export type ViewName =
  | 'today'
  | 'transaction'
  | 'ledger'
  | 'activity'
  | 'vault'
  | 'scrapbook'
  | 'notes'

interface NavItem {
  key: ViewName
  label: string
  hint: string
  icon: string
}

const NAV: NavItem[] = [
  { key: 'today', label: "Today's Page", hint: 'balance at a glance', icon: '✦' },
  { key: 'transaction', label: 'Transaction', hint: 'add an entry', icon: '+' },
  { key: 'ledger', label: 'The Ledger', hint: 'every entry', icon: '❦' },
  { key: 'activity', label: 'Activity', hint: 'complete history', icon: '◌' },
  { key: 'vault', label: 'The Vault', hint: 'savings and holdings', icon: '❧' },
  { key: 'scrapbook', label: 'Scrapbook of the Month', hint: 'charts', icon: '◔' },
  { key: 'notes', label: 'Margin Notes', hint: 'settings', icon: '✎' },
]

interface PageShellProps {
  children: ReactNode
  title: string
  /** The wavy-underlined heading. */
  heading: ReactNode
  caption?: ReactNode
  /** Sits in the top-right corner of the page on wide screens. */
  headerAction?: ReactNode
  activeView: ViewName
  onNavigate: (view: ViewName) => void
  /** Keeps navigation and sign-out disabled while a write is in flight. */
  busy?: boolean
  /** Bottom of the side menu: who is reading, and a way out. */
  sidebarFooter?: ReactNode
  aside?: ReactNode
}

/**
 * Every screen is a page in the journal: parchment ground, a double border, rust
 * diamonds at the corners, and darkened edges where the paper curls away.
 *
 * The side menu holds the mark and the page tabs. On a desktop it is a real column;
 * on a phone the same column flattens into a short strip above the page, because a
 * permanent rail would eat the width the ledger actually needs.
 */
export function PageShell({
  children,
  title,
  heading,
  caption,
  headerAction,
  activeView,
  onNavigate,
  busy = false,
  sidebarFooter,
  aside,
}: PageShellProps) {
  return (
    <div className="paper vignette min-h-screen">
      <div className="relative z-10 mx-auto flex w-full max-w-[90rem] flex-col gap-5 px-3 py-4 sm:px-5 sm:py-6 lg:flex-row lg:gap-7">
        {/* ── the side menu ─────────────────────────────────── */}
        {/* Sticky on the flex item itself — sticky inside a block-level wrapper has
            nothing to travel within. `self-start` stops the flex parent stretching it
            to the full column height, which would pin it to the very bottom instead. */}
        <aside className="shrink-0 lg:sticky lg:top-6 lg:self-start lg:w-72">
          <div className="double-border bg-cream/55">
            <LogoBanner className="h-28 lg:h-56" priority />

            <div className="px-3 py-4 lg:px-4 lg:py-5">
              <JournalNav
                active={activeView}
                onNavigate={onNavigate}
                disabled={busy}
                orientation="vertical"
              />

              {sidebarFooter ? (
                <div className="mt-4 border-t border-dashed border-ink/20 pt-4 lg:mt-6">
                  {sidebarFooter}
                </div>
              ) : null}
            </div>
          </div>
        </aside>

        {/* ── the page ──────────────────────────────────────── */}
        <div className="double-border relative min-w-0 flex-1 bg-cream/55 px-4 py-6 sm:px-8 sm:py-9">
          <span className="absolute -top-2 left-3 sm:left-6">
            <Ornament />
          </span>
          <span className="absolute -top-2 right-3 sm:right-6">
            <Ornament />
          </span>

          <header className="mb-6">
            {/*
              The month controls share a row with the CAPTION rather than taking a row
              of their own above the title, which is what was making the header so tall.

              Putting them beside the title instead was tried and is worse: the controls
              are ~380px wide and the title ~280px, so at xl the two fight for room and
              the title gets squeezed. Here they compete for a row that only ever holds
              one line of small text.
            */}
            <p
              className="text-center font-hand text-base text-dusty-text sm:text-lg"
            >
              ~ a pocket ledger, kept like a diary ~
            </p>

            {/* Still a block, so the wavy underline keeps its full length. */}
            <h1
              className="waveline mt-2 text-center text-2xl font-black text-ink sm:text-4xl lg:text-5xl"
            >
              {heading}
            </h1>

            <div
              className="mt-3 flex flex-col items-center gap-3"
            >
              {caption ? (
                <p
                  className="min-w-0 text-center text-sm text-ink-soft"
                >
                  {caption}
                </p>
              ) : (
                <span className="hidden sm:block" />
              )}

              {headerAction ? <div className="shrink-0">{headerAction}</div> : null}
            </div>
          </header>

          {/* On a phone the tab strip belongs above the page, not inside it. */}
          <div className="mb-6 lg:hidden">
            <JournalNav
              active={activeView}
              onNavigate={onNavigate}
              disabled={busy}
              orientation="horizontal"
            />
          </div>

          <main className="flex flex-col gap-8 xl:flex-row xl:items-start xl:gap-8">
            <div className="min-w-0 flex-1">{children}</div>
            {aside ? <div className="w-full shrink-0 xl:w-72">{aside}</div> : null}
          </main>

          <footer className="mt-10 border-t border-dashed border-ink/20 pt-4 text-center">
            <p className="font-hand text-base text-ink-soft/80">
              Pennywise · {title} · No. {String(new Date().getFullYear()).slice(2)}
            </p>
          </footer>
        </div>
      </div>
    </div>
  )
}

interface NavProps {
  active: ViewName
  onNavigate: (view: ViewName) => void
  /** Keeps the nav usable while a write is in flight. */
  disabled?: boolean
  /**
   * vertical  - stacked list in the side menu
   * horizontal - scrollable tab strip on narrow screens
   */
  orientation: 'vertical' | 'horizontal'
}

/** Journal tabs, written as labels rather than icons alone. */
export function JournalNav({
  active,
  onNavigate,
  disabled,
  orientation,
}: NavProps) {
  const isVertical = orientation === 'vertical'

  return (
    <nav aria-label="Journal pages">
      <ul
        className={
          isVertical
            ? 'flex flex-col gap-1.5'
            : 'no-scrollbar flex snap-x gap-1 overflow-x-auto pb-1'
        }
      >
        {NAV.map((item) => {
          const isActive = item.key === active

          return (
            <li
              key={item.key}
              className={
                isVertical ? 'w-full' : 'w-auto shrink-0 snap-start'
              }
            >
              <button
                type="button"
                onClick={() => onNavigate(item.key)}
                disabled={disabled}
                aria-current={isActive ? 'page' : undefined}
                className={`group w-full rounded-sm border-2 px-3 py-2.5 text-left transition-colors disabled:opacity-40 ${
                  isVertical ? '' : 'text-center'
                } ${
                  isActive
                    ? 'border-dashed border-rust bg-rust/10 text-rust-text'
                    : 'border-transparent text-ink-soft hover:border-dashed hover:border-ink/25 hover:bg-ink/5 hover:text-ink'
                }`}
              >
                <span className="flex items-baseline gap-2">
                  <span aria-hidden="true" className="font-hand text-lg leading-none">
                    {item.icon}
                  </span>

                  <span className="font-hand text-lg leading-tight sm:text-xl">
                    {item.label}
                  </span>
                </span>

                <span
                  className={`mt-0.5 block text-[0.65rem] ${
                    isActive ? 'text-rust-text/80' : 'text-ink-soft/70'
                  }`}
                >
                  {item.hint}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}