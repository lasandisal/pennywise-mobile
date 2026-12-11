/**
 * Monthly letter maths — a deterministic reading of one month's cached entries.
 *
 * No model is called and no network is needed: the letter is only a rearrangement
 * of numbers already on the phone. Amounts are converted into the display currency
 * before categories are ranked, so mixed-currency ledgers still compare fairly.
 */

import type { Transaction } from '../types'
import { summariseConverted, type Summary } from './stats'

export interface MonthlyCategoryTotal {
  category: string
  amountMinor: number
  /** Share of this month's expense total, between 0 and 1. */
  share: number
}

export interface MonthlyBiggestExpense {
  entry: Transaction
  amountMinor: number
}

export interface MonthlyLetterData {
  summary: Summary
  topCategory: MonthlyCategoryTotal | null
  secondCategory: MonthlyCategoryTotal | null
  biggestExpense: MonthlyBiggestExpense | null
  /** How many categories actually had an expense this month. */
  categoriesWithExpenses: number
}

export function buildMonthlyLetter(
  entries: Transaction[],
  convert: (minor: number, from?: string) => number,
): MonthlyLetterData {
  const summary = summariseConverted(entries, convert)
  const totals = new Map<string, number>()
  let biggestExpense: MonthlyBiggestExpense | null = null

  for (const entry of entries) {
    if (entry.type !== 'expense') continue

    const amount = convert(entry.amountMinor, entry.currency)
    totals.set(entry.category, (totals.get(entry.category) ?? 0) + amount)

    if (!biggestExpense || amount > biggestExpense.amountMinor) {
      biggestExpense = { entry, amountMinor: amount }
    }
  }

  const categories = [...totals.entries()]
    .map(([category, amountMinor]) => ({
      category,
      amountMinor,
      share: summary.expenseMinor > 0 ? amountMinor / summary.expenseMinor : 0,
    }))
    .sort((a, b) => b.amountMinor - a.amountMinor || a.category.localeCompare(b.category))

  return {
    summary,
    topCategory: categories[0] ?? null,
    secondCategory: categories[1] ?? null,
    biggestExpense,
    categoriesWithExpenses: categories.length,
  }
}

/**
 * Move a 1-based month cursor by a number of months.
 * `shiftMonth(2026, 1, -1)` is December 2025.
 */
export function shiftMonth(
  year: number,
  month: number,
  delta: number,
): { year: number; month: number } {
  const date = new Date(year, month - 1 + delta, 1)

  return { year: date.getFullYear(), month: date.getMonth() + 1 }
}
