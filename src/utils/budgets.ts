/**
 * Budget envelopes are kept on this phone, one set per account.
 *
 * A limit is stored with the currency it was entered in, exactly like a ledger
 * entry, so changing the display currency converts it instead of rewriting it.
 * Nothing here needs the network.
 */

import AsyncStorage from '@react-native-async-storage/async-storage'

import { EXPENSE_CATEGORIES } from '../types'
import { toCurrencyCode, type CurrencyCode } from './money'

export interface BudgetEnvelope {
  category: string
  /** Integer minor units in `currency`. */
  limitMinor: number
  currency: CurrencyCode
}

export interface BudgetThresholds {
  at80: boolean
  at100: boolean
}

/** Thresholds already announced for one account and month, by category. */
export type BudgetAlertState = Record<string, BudgetThresholds>

const BUDGETS_VERSION = 1
const KNOWN_CATEGORIES = new Set<string>(EXPENSE_CATEGORIES)

function budgetsKey(userId: string) {
  return `pennywise.budgets.${userId}`
}

function alertStateKey(userId: string, year: number, month: number) {
  return `pennywise.budgetAlertState.${userId}.${year}-${String(month).padStart(2, '0')}`
}

function normaliseEnvelope(value: unknown): BudgetEnvelope | null {
  if (!value || typeof value !== 'object') return null

  const row = value as Record<string, unknown>
  const category = typeof row.category === 'string' ? row.category : null
  const limitMinor = row.limitMinor

  if (!category || !KNOWN_CATEGORIES.has(category)) return null
  if (
    typeof limitMinor !== 'number' ||
    !Number.isSafeInteger(limitMinor) ||
    limitMinor <= 0
  ) {
    return null
  }

  return {
    category,
    limitMinor,
    currency: toCurrencyCode(
      typeof row.currency === 'string' ? row.currency : undefined,
    ),
  }
}

function normaliseEnvelopes(value: unknown): BudgetEnvelope[] {
  if (!Array.isArray(value)) return []

  const seen = new Set<string>()
  const envelopes: BudgetEnvelope[] = []

  for (const row of value) {
    const envelope = normaliseEnvelope(row)
    if (!envelope || seen.has(envelope.category)) continue

    seen.add(envelope.category)
    envelopes.push(envelope)
  }

  return envelopes
}

export async function getBudgetEnvelopes(userId: string): Promise<BudgetEnvelope[]> {
  const stored = await AsyncStorage.getItem(budgetsKey(userId))
  if (!stored) return []

  try {
    const parsed: unknown = JSON.parse(stored)

    if (Array.isArray(parsed)) return normaliseEnvelopes(parsed)

    if (parsed && typeof parsed === 'object' && 'envelopes' in parsed) {
      return normaliseEnvelopes((parsed as { envelopes: unknown }).envelopes)
    }

    return []
  } catch (error) {
    console.warn('Could not read the saved budget envelopes.', error)
    return []
  }
}

export async function setBudgetEnvelopes(
  userId: string,
  envelopes: BudgetEnvelope[],
): Promise<void> {
  const clean = normaliseEnvelopes(envelopes)

  await AsyncStorage.setItem(
    budgetsKey(userId),
    JSON.stringify({ version: BUDGETS_VERSION, envelopes: clean }),
  )
}

function normaliseAlertState(value: unknown): BudgetAlertState {
  if (!value || typeof value !== 'object') return {}

  const state: BudgetAlertState = {}

  for (const [category, thresholds] of Object.entries(
    value as Record<string, unknown>,
  )) {
    if (!thresholds || typeof thresholds !== 'object') continue

    const row = thresholds as Record<string, unknown>
    state[category] = {
      at80: row.at80 === true,
      at100: row.at100 === true,
    }
  }

  return state
}

export async function readBudgetAlertState(
  userId: string,
  year: number,
  month: number,
): Promise<{ state: BudgetAlertState; exists: boolean }> {
  const stored = await AsyncStorage.getItem(alertStateKey(userId, year, month))
  if (!stored) return { state: {}, exists: false }

  try {
    return { state: normaliseAlertState(JSON.parse(stored)), exists: true }
  } catch (error) {
    console.warn('Could not read the saved envelope alert state.', error)
    // Treat damaged state as an existing, empty record so a corrupt value does
    // not cause a burst of notifications for thresholds already passed.
    return { state: {}, exists: true }
  }
}

export async function writeBudgetAlertState(
  userId: string,
  year: number,
  month: number,
  state: BudgetAlertState,
): Promise<void> {
  await AsyncStorage.setItem(
    alertStateKey(userId, year, month),
    JSON.stringify(state),
  )
}
