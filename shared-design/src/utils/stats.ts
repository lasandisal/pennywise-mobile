import type { CategorySlice } from '../api/client'
import type { Transaction } from '../types'

export interface Summary {
  incomeMinor: number
  expenseMinor: number
  balanceMinor: number
  entryCount: number
}

export interface TrendPoint {
  month: string
  incomeMinor: number
  expenseMinor: number
}

/**
 * Totals for a set of entries.
 *
 * Every sum stays in integer minor units — the balance is `income - expense` on whole
 * cents, so ten entries of 0.10 come to exactly 1.00.
 */
export function summarise(entries: Transaction[]): Summary {
  let incomeMinor = 0
  let expenseMinor = 0

  for (const entry of entries) {
    if (entry.type === 'income') {
      incomeMinor += entry.amountMinor
    } else {
      expenseMinor += entry.amountMinor
    }
  }

  return {
    incomeMinor,
    expenseMinor,
    balanceMinor: incomeMinor - expenseMinor,
    entryCount: entries.length,
  }
}

/**
 * Totals for a set of entries, after converting each one into the display currency.
 *
 * Entries may carry different currencies, so they must be converted BEFORE they are
 * summed — adding 1050 USD to 30050 LKR as raw numbers would be nonsense. Converting
 * first and summing integer minor units second keeps the result exact.
 */
export function summariseConverted(
  entries: Transaction[],
  convert: (minor: number, from?: string) => number,
): Summary {
  let incomeMinor = 0
  let expenseMinor = 0

  for (const entry of entries) {
    const amount = convert(entry.amountMinor, entry.currency)

    if (entry.type === 'income') {
      incomeMinor += amount
    } else {
      expenseMinor += amount
    }
  }

  return {
    incomeMinor,
    expenseMinor,
    balanceMinor: incomeMinor - expenseMinor,
    entryCount: entries.length,
  }
}

/** Expense totals per category, largest first — the shape the pie chart wants. */
export function groupExpensesByCategory(entries: Transaction[]): CategorySlice[] {
  const totals = new Map<string, number>()

  for (const entry of entries) {
    if (entry.type !== 'expense') continue

    totals.set(entry.category, (totals.get(entry.category) ?? 0) + entry.amountMinor)
  }

  return [...totals.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
}

/** Income totals per category — feeds the smaller "in by category" chart. */
export function groupIncomeByCategory(entries: Transaction[]): CategorySlice[] {
  const totals = new Map<string, number>()

  for (const entry of entries) {
    if (entry.type !== 'income') continue

    totals.set(entry.category, (totals.get(entry.category) ?? 0) + entry.amountMinor)
  }

  return [...totals.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
}

/** Every distinct category in use, so the filter dropdown matches real data. */
export function distinctCategories(entries: Transaction[]): string[] {
  return [...new Set(entries.map((entry) => entry.category))].sort((a, b) =>
    a.localeCompare(b),
  )
}

/**
 * Daily running balance across a month, oldest first.
 * Bars above the line are days money came in; bars below are days it went out.
 */
export function dailyBalanceSeries(entries: Transaction[]): {
  day: number
  balanceMinor: number
}[] {
  if (entries.length === 0) return []

  const days = new Map<number, number>()

  for (const entry of entries) {
    const day = new Date(entry.date).getDate()
    const signed = entry.type === 'income' ? entry.amountMinor : -entry.amountMinor

    days.set(day, (days.get(day) ?? 0) + signed)
  }

  let running = 0
  const lastDay = Math.max(...[...days.keys()])

  return Array.from({ length: lastDay }, (_, index) => {
    running += days.get(index + 1) ?? 0

    return { day: index + 1, balanceMinor: running }
  })
}

/** Income vs expenses for each of the months that actually contain entries. */
export function monthlyTrend(entries: Transaction[]): TrendPoint[] {
  const buckets = new Map<string, { incomeMinor: number; expenseMinor: number }>()

  for (const entry of entries) {
    const date = new Date(entry.date)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`

    const bucket = buckets.get(key) ?? { incomeMinor: 0, expenseMinor: 0 }

    if (entry.type === 'income') {
      bucket.incomeMinor += entry.amountMinor
    } else {
      bucket.expenseMinor += entry.amountMinor
    }

    buckets.set(key, bucket)
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, totals]) => ({ month, ...totals }))
}