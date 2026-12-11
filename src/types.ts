/** Shapes returned by the Pennywise API. Keep in step with src/models on the backend. */

export type TransactionType = 'income' | 'expense'

export interface Transaction {
  _id: string
  clientId?: string
  userId?: string
  revision?: number
  type: TransactionType
  /** Integer minor units (cents). Never a decimal. */
  amountMinor: number
  currency: string
  category: string
  description?: string
  date: string
  createdAt: string
  updatedAt: string
  archivedAt?: string | null
}

/** One role per account; see the backend's user.model.ts. */
export type UserRole = 'user' | 'admin'

/** The shape register/login return: { id, name, email, role }. */
export interface AuthUser {
  id: string
  name: string
  email: string
  role: UserRole
}

/** The shape GET /api/auth/me returns — projected, so it has _id rather than id. */
export interface ProfileUser {
  _id: string
  name: string
  email: string
  role: UserRole
  status: 'active' | 'disabled'
  createdAt: string
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface AuthResponse {
  user: AuthUser
  token?: string
  verificationRequired?: boolean
}

export interface CreateTransactionInput {
  clientId?: string
  type: TransactionType
  amountMinor: number
  currency: string
  category: string
  description?: string
  date: string
}

export type UpdateTransactionInput = Partial<Omit<CreateTransactionInput, 'type'>> &
  Partial<Pick<CreateTransactionInput, 'type'>>

export interface TransactionFilters {
  q?: string
  type?: TransactionType
  category?: string
  from?: string
  to?: string
  page?: number
  limit?: number
}

/**
 * A draft entry read from a receipt photo or a handwritten note.
 *
 * `amountMinor` is already integer minor units, exactly what the ledger stores, so the
 * form can take it without any further rounding. `confident` is false when the model
 * could not read the amount, which is the one field a person cannot reconstruct.
 */
export interface ReceiptDraft {
  type: TransactionType
  amountMinor: number | null
  amount: string | null
  currency: string
  category: string
  merchant: string | null
  date: string | null
  note: string | null
  confident: boolean
  /** True when this reading came from the local stub rather than a real model. */
  mocked?: boolean
}

export const EXPENSE_CATEGORIES = [
  'Food',
  'Rent',
  'Utilities',
  'Transport',
  'Entertainment',
  'Health',
  'Shopping',
  'Other',
] as const

export const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Gift',
  'Other',
] as const

/** Domain words, as the journal voice puts them. */
export const EMPTY_STATE = 'Nothing pinned yet. Your first page is waiting.'
export const DELETE_CONFIRM = 'Tear this entry out?'

export const INVESTMENT_KINDS = ['savings', 'fund', 'stock', 'other'] as const

export type InvestmentKind = (typeof INVESTMENT_KINDS)[number]

export interface Investment {
  _id: string
  userId?: string
  name: string
  kind: InvestmentKind
  amountMinor: number
  currentMinor: number
  currency: string
  openedAt: string
  note?: string
  createdAt: string
  updatedAt: string
  archivedAt?: string | null
}

export type ActivityEventType =
  | TransactionType
  | 'vault_deposit'
  | 'vault_withdrawal'
  | 'vault_value_update'
  | 'transaction_edited'
  | 'transaction_deleted'
  | 'transaction_restored'
  | 'holding_created'
  | 'holding_edited'
  | 'holding_deleted'

export interface ActivityEvent {
  _id: string
  type: ActivityEventType
  amountMinor?: number
  currency?: string
  description?: string
  occurredAt: string
  transactionId?: string
  investmentId?: string
  metadata?: Record<string, unknown>
  createdAt: string
}

export interface CreateInvestmentInput {
  name: string
  kind: InvestmentKind
  amountMinor: number
  currentMinor?: number
  currency: string
  openedAt: string
  note?: string
}

export type UpdateInvestmentInput = Partial<CreateInvestmentInput>

export interface Sticker {
  id: string
  title: string
  hint: string
  earned: boolean
}

/** One entry per category, grouped the way the pie chart wants it. */
export interface CategorySlice {
  name: string
  value: number
}
