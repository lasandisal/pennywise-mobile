/**
 * Budget envelope maths — pure, offline-safe helpers.
 *
 * Progress is always computed from entries that are already on the phone, so the
 * envelopes keep filling even when the network is gone. Every figure is converted
 * into the current display currency before it is compared or shown.
 */

import type { Transaction } from '../types'
import type { BudgetEnvelope } from './budgets'

export type BudgetTone = 'sage' | 'gold' | 'burgundy'

export interface BudgetProgress {
  category: string
  /** The monthly limit, already converted into the display currency. */
  limitMinor: number
  /** Expenses in this category for the month, in the display currency. */
  spentMinor: number
  /** spent ÷ limit, unclamped so "112%" can be shown. */
  ratio: number
  /** What is still safe to spend. Zero once the envelope is full. */
  remainingMinor: number
  /** How far past the limit the envelope has gone. Zero until it is full. */
  overMinor: number
  percent: number
  tone: BudgetTone
}

/** Expenses grouped by category, converted into the display currency. */
export function expenseTotalsByCategory(
  entries: Transaction[],
  convert: (minor: number, from?: string) => number,
): Map<string, number> {
  const totals = new Map<string, number>()

  for (const entry of entries) {
    if (entry.type !== 'expense') continue

    const amount = convert(entry.amountMinor, entry.currency)
    totals.set(entry.category, (totals.get(entry.category) ?? 0) + amount)
  }

  return totals
}

export function budgetTone(ratio: number): BudgetTone {
  if (ratio >= 1) return 'burgundy'
  if (ratio >= 0.8) return 'gold'
  return 'sage'
}

export function budgetProgressFor(
  envelope: BudgetEnvelope,
  spentMinor: number,
  convert: (minor: number, from?: string) => number,
): BudgetProgress {
  const limitMinor = Math.max(
    0,
    Math.round(convert(envelope.limitMinor, envelope.currency)),
  )
  const spent = Math.max(0, Math.round(spentMinor))
  const ratio = limitMinor > 0 ? spent / limitMinor : 0
  const difference = limitMinor - spent

  return {
    category: envelope.category,
    limitMinor,
    spentMinor: spent,
    ratio,
    remainingMinor: Math.max(0, difference),
    overMinor: Math.max(0, -difference),
    percent: Math.round(ratio * 100),
    tone: budgetTone(ratio),
  }
}

/** One progress row per envelope, computed from the month's cached entries. */
export function budgetProgressList(
  entries: Transaction[],
  envelopes: BudgetEnvelope[],
  convert: (minor: number, from?: string) => number,
): BudgetProgress[] {
  const totals = expenseTotalsByCategory(entries, convert)

  return envelopes.map((envelope) =>
    budgetProgressFor(envelope, totals.get(envelope.category) ?? 0, convert),
  )
}
