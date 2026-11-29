import type {
  AuthResponse,
  ActivityEvent,
  CreateInvestmentInput,
  CreateTransactionInput,
  Investment,
  ProfileUser,
  ReceiptDraft,
  Sticker,
  Transaction,
  TransactionFilters,
  TransactionType,
  UpdateInvestmentInput,
  UpdateTransactionInput,
} from '../types'

const API_URL: string =
  import.meta.env.VITE_API_URL ??
  (import.meta.env.PROD
    ? 'https://pennywise-backend-production-8b69.up.railway.app/api'
    : 'http://localhost:5000/api')

const TOKEN_KEY = 'pennywise.token'

/** A failed request, carrying the API's own message where there is one. */
export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  auth?: boolean
  /** Internal: stops the refresh-and-retry logic from looping on itself. */
  retryOnUnauthorised?: boolean
}

/** Called when authentication fails irrecoverably (access token expired AND refresh also failed). */
let onAuthFailure: (() => void) | null = null

/**
 * Registers a handler that runs when the session can no longer be recovered.
 *
 * The AuthProvider uses this to clear the user and show the login screen, so a
 * stranded user is never left on a page where every call returns 401.
 */
export function onSessionExpired(handler: () => void): void {
  onAuthFailure = handler
}

/**
 * Exchanges the HttpOnly refresh cookie for a new access token.
 *
 * Only one attempt is ever made at a time. Without this guard, an expired session
 * would fire a refresh for every queued request, and the rotation would make each of
 * them invalidate the token the others just issued.
 */
let refreshInFlight: Promise<boolean> | null = null

async function refreshAccessToken(): Promise<boolean> {
  refreshInFlight ??= (async () => {
    try {
      const response = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      })

      if (!response.ok) {
        return false
      }

      // Keep the new access token, so the rest of the app carries on as if nothing
      // happened. The rotated refresh cookie is the browser's problem, not ours.
      const payload = (await response.json()) as DataEnvelope<AuthResponse>

      if (payload?.data?.token) {
        setToken(payload.data.token)
        return true
      }

      return false
    } catch {
      return false
    } finally {
      // Released on a LATER tick, not immediately. Clearing synchronously lets a
      // second caller start a second refresh while the browser is still holding the
      // cookie we just rotated — which the server correctly reads as token reuse.
      // StrictMode's double-mount hits this every single development reload.
      setTimeout(() => {
        refreshInFlight = null
      }, 0)
    }
  })()

  return refreshInFlight
}

/**
 * Restores a session on page load.
 *
 * The refresh cookie outlives the access token, so a reload usually finds no bearer
 * token at all but still has a perfectly good session waiting in the cookie jar.
 */
export async function bootstrapSession(): Promise<boolean> {
  if (getToken()) {
    try {
      await api.me()
      return true
    } catch {
      // Expired or stale — fall through and try the cookie.
      setToken(null)
    }
  }

  return refreshAccessToken()
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true, retryOnUnauthorised = true } = options

  const headers: Record<string, string> = {}

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (auth) {
    const token = getToken()

    if (!token) {
      // Keep the shell and authentication state consistent when a token is cleared
      // between requests, such as after an expired refresh session or another tab
      // signing out. Without this callback, the protected page can remain visible
      // while every request reports "You need to sign in first."
      onAuthFailure?.()
      throw new ApiError('You need to sign in first.', 401)
    }

    headers.Authorization = `Bearer ${token}`
  }

  let response: Response

  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      // Carries the HttpOnly refresh cookie. Without this the browser stores it and
      // then refuses to send it back, so every refresh would fail.
      credentials: 'include',
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(
      'Could not reach the ledger. Is the backend running on port 5000?',
      0,
    )
  }

  // The access token is short-lived, so an expired one is the expected steady state
  // rather than an error worth showing. Swap it silently and replay the request once.
  if (response.status === 401 && auth && retryOnUnauthorised) {
    if (await refreshAccessToken()) {
      return request<T>(path, { ...options, retryOnUnauthorised: false })
    }

    // Refresh token is also missing or invalid — the session is dead. Clear the
    // stored token, tell the app (so it can show the login screen), and surface a
    // clear error instead of silently failing.
    setToken(null)
    onAuthFailure?.()
    throw new ApiError('Your session has expired. Please sign in again.', 401)
  }

  // 204 has no body to read
  if (response.status === 204) {
    return undefined as T
  }

  let payload: unknown

  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  const envelope = payload as
    | { success?: boolean; message?: string }
    | null

  if (!response.ok) {
    throw new ApiError(
      envelope?.message ?? `Request failed (${response.status}).`,
      response.status,
    )
  }

  return payload as T
}

/* ── envelope unwrapping ──────────────────────────────────────── */

interface DataEnvelope<T> {
  success: boolean
  data: T
}

interface ListEnvelope<T> {
  success: boolean
  items: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

/* ── auth ────────────────────────────────────────────────────── */

export const api = {
  health: () =>
    request<{ success: boolean; message: string }>('/health', { auth: false }),

  register: (input: { name: string; email: string; password: string }) =>
    request<DataEnvelope<AuthResponse>>('/auth/register', {
      method: 'POST',
      auth: false,
      body: input,
    }),

  login: (input: { email: string; password: string }) =>
    request<DataEnvelope<AuthResponse>>('/auth/login', {
      method: 'POST',
      auth: false,
      body: input,
    }),

  verifyEmail: (input: { email: string; code: string }) =>
    request<{ success: boolean; message: string }>('/auth/verify-email', {
      method: 'POST',
      auth: false,
      body: input,
    }),

  forgotPassword: (email: string) =>
    request<{ success: boolean; message: string }>('/auth/forgot-password', {
      method: 'POST',
      auth: false,
      body: { email },
    }),

  resetPassword: (input: { email: string; code: string; password: string }) =>
    request<{ success: boolean; message: string }>('/auth/reset-password', {
      method: 'POST',
      auth: false,
      body: input,
    }),

  me: () => request<DataEnvelope<ProfileUser>>('/auth/me'),

  /**
   * Tells the server to revoke the refresh session behind the cookie.
   *
   * Best-effort: logging out locally must succeed even when the network does not, so
   * the caller clears its own token regardless of what happens here.
   */
  logout: () =>
    request<void>('/auth/logout', { method: 'POST', auth: false }),

  /* ── the ledger ──────────────────────────────────────────── */

  listTransactions: (filters: TransactionFilters = {}) => {
    const query = new URLSearchParams()

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, String(value))
      }
    })

    const suffix = query.toString() ? `?${query.toString()}` : ''

    return request<ListEnvelope<Transaction>>(`/transactions${suffix}`)
  },

  createTransaction: (input: CreateTransactionInput) =>
    request<DataEnvelope<Transaction>>('/transactions', {
      method: 'POST',
      body: input,
    }),

  updateTransaction: (id: string, input: UpdateTransactionInput) =>
    request<DataEnvelope<Transaction>>(`/transactions/${id}`, {
      method: 'PATCH',
      body: input,
    }),

  deleteTransaction: (id: string) =>
    request<void>(`/transactions/${id}`, { method: 'DELETE' }),

  /**
   * Whether the backend has a vision model configured.
   *
   * Checked before the upload control is shown, so nobody photographs a receipt that
   * was never going to be read.
   */
  receiptStatus: () =>
    request<{
      success: boolean
      data: { configured: boolean; mocked: boolean }
    }>('/receipts/status', { auth: false }),

  /**
   * Reads a receipt or handwritten note and returns a draft entry.
   *
   * The image is discarded server-side; nothing is stored.
   */
  parseReceipt: (image: string, hint?: string) =>
    request<DataEnvelope<ReceiptDraft>>('/receipts/parse', {
      method: 'POST',
      body: { image, hint },
    }),

  voiceStatus: () =>
    request<{
      success: boolean
      data: { configured: boolean; mocked: boolean }
    }>('/voice/status', { auth: false }),

  parseVoice: (input: { transcript: string; asOf: string; locale?: string }) =>
    request<DataEnvelope<ReceiptDraft>>('/voice/parse', {
      method: 'POST',
      body: input,
    }),

  listInvestments: () =>
    request<{ success: boolean; items: Investment[] }>('/investments'),

  createInvestment: (input: CreateInvestmentInput) =>
    request<DataEnvelope<Investment>>('/investments', {
      method: 'POST',
      body: input,
    }),

  updateInvestment: (id: string, input: UpdateInvestmentInput) =>
    request<DataEnvelope<Investment>>(`/investments/${id}`, {
      method: 'PATCH',
      body: input,
    }),

  deleteInvestment: (id: string) =>
    request<void>(`/investments/${id}`, { method: 'DELETE' }),

  withdrawInvestment: (
    id: string,
    input: {
      amountMinor: number
      category: string
      description?: string
      date: string
    },
  ) =>
    request<DataEnvelope<{ investment: Investment; transaction: Transaction }>>(
      `/investments/${id}/withdraw`,
      { method: 'POST', body: input },
    ),

  listStickers: (timeZone?: string) => {
    const suffix = timeZone
      ? `?timeZone=${encodeURIComponent(timeZone)}`
      : ''

    return request<{ success: boolean; items: Sticker[] }>(`/stickers${suffix}`)
  },

  listActivity: (page = 1, limit = 20) =>
    request<ListEnvelope<ActivityEvent>>(
      `/activity?page=${page}&limit=${limit}`,
    ),
}

/* ── helpers ─────────────────────────────────────────────────── */

/** One entry per category, grouped the way the pie chart wants it. */
export interface CategorySlice {
  name: string
  value: number
}

/**
 * Pulls every entry for a month, paging through the backend's 100-per-page cap.
 *
 * Goes through api.listTransactions rather than calling fetch directly, so the month
 * inherits the shared refresh-and-retry behaviour — a raw fetch here would send an
 * expired bearer token and 401 while the rest of the app silently recovered.
 *
 * The dashboard and the Scrapbook charts are built from this list. Once the backend
 * grows its /api/stats aggregation endpoints (project documentation, Page Nine) these
 * totals should come from the server instead — for now they are summed in the browser.
 */
export async function fetchMonthEntries(filters: {
  from: string
  to: string
}): Promise<Transaction[]> {
  const all: Transaction[] = []
  let page = 1

  for (;;) {
    const envelope = await api.listTransactions({ ...filters, page, limit: 100 })

    all.push(...envelope.items)

    if (page >= envelope.pagination.totalPages || envelope.items.length === 0) {
      break
    }

    page += 1
  }

  return all
}

export function filterEntries(
  entries: Transaction[],
  filters: { type?: TransactionType; category?: string },
): Transaction[] {
  return entries.filter((entry) => {
    if (filters.type && entry.type !== filters.type) return false
    if (filters.category && entry.category !== filters.category) return false
    return true
  })
}