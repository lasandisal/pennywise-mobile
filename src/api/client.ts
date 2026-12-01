/**
 * Pennywise API client.
 *
 * Thin fetch wrapper over the backend (Vercel serverless Express). Auth tokens live
 * in memory; the refresh token is persisted in expo-secure-store by AuthContext.
 * This file is intentionally small — wire it to the real base URL once the backend
 * URL is known.
 */

import { SecureStore } from '../utils/secureStore'
import type {
  ActivityEvent,
  CreateTransactionInput,
  Investment,
  Pagination,
  ReceiptDraft,
  Sticker,
  Transaction,
  UpdateTransactionInput,
} from '../types'

export class ApiError extends Error {
  constructor(message: string, public status?: number) {
    super(message)
    this.name = 'ApiError'
  }
}

const BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  'https://pennywise-backend.vercel.app/api'

async function request<T = unknown>(
  path: string,
  { method = 'GET', body, token }: { method?: string; body?: unknown; token?: string } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  } else {
    const stored = await SecureStore.getItem('accessToken')
    if (stored) {
      headers.Authorization = `Bearer ${stored}`
    }
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })

  if (response.status === 204) {
    return undefined as T
  }

  const payload = (await response.json().catch(() => ({}))) as {
    message?: string
    data?: T
  }

  if (!response.ok) {
    throw new ApiError(payload.message || `Request failed (${response.status})`, response.status)
  }

  return payload as T
}

export const api = {
  me: () => request<{ user: { _id: string; name: string; email: string; role: string } }>('/auth/me'),
  login: (email: string, password: string) =>
    request<{ token: string; user: { _id: string; name: string; email: string; role: string } }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    }),
  register: (name: string, email: string, password: string) =>
    request<{ token: string; user: { _id: string; name: string; email: string; role: string } }>('/auth/register', {
      method: 'POST',
      body: { name, email, password },
    }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  transactions: (params?: { page?: number; limit?: number; type?: string; category?: string; from?: string; to?: string; q?: string }) => {
    const search = new URLSearchParams()
    if (params?.page) search.set('page', String(params.page))
    if (params?.limit) search.set('limit', String(params.limit))
    if (params?.type) search.set('type', params.type)
    if (params?.category) search.set('category', params.category)
    if (params?.from) search.set('from', params.from)
    if (params?.to) search.set('to', params.to)
    if (params?.q) search.set('q', params.q)
    const suffix = search.toString() ? `?${search}` : ''
    return request<{ items: Transaction[]; pagination: Pagination }>(`/transactions${suffix}`)
  },
  createTransaction: (input: CreateTransactionInput) =>
    request<{ data: Transaction }>('/transactions', { method: 'POST', body: input }),
  updateTransaction: (id: string, input: UpdateTransactionInput) =>
    request<{ data: Transaction }>(`/transactions/${id}`, { method: 'PATCH', body: input }),
  deleteTransaction: (id: string) =>
    request<void>(`/transactions/${id}`, { method: 'DELETE' }),
  activity: (params?: { page?: number; limit?: number }) => {
    const search = new URLSearchParams()
    if (params?.page) search.set('page', String(params.page))
    if (params?.limit) search.set('limit', String(params.limit))
    const suffix = search.toString() ? `?${search}` : ''
    return request<{ items: ActivityEvent[]; pagination: Pagination }>(`/activity${suffix}`)
  },
  investments: () => request<{ items: Investment[] }>('/investments'),
  stickers: (timeZone?: string) => {
    const suffix = timeZone ? `?timeZone=${encodeURIComponent(timeZone)}` : ''
    return request<{ items: Sticker[] }>(`/stickers${suffix}`)
  },
  receiptStatus: () => request<{ data: { configured: boolean; mocked: boolean } }>('/receipts/status'),
  parseReceipt: (dataUrl: string, hint?: string) =>
    request<{ data: ReceiptDraft }>('/receipts/parse', {
      method: 'POST',
      body: { dataUrl, hint },
    }),
  voiceStatus: () => request<{ data: { configured: boolean; mocked: boolean } }>('/voice/status'),
  parseVoice: (input: { transcript: string; asOf: string; locale: string }) =>
    request<{ data: ReceiptDraft }>('/voice/parse', {
      method: 'POST',
      body: input,
    }),
  forgotPassword: (email: string) =>
    request<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: { email },
    }),
  verifyEmail: (email: string, code: string) =>
    request<{ message: string }>('/auth/verify-email', {
      method: 'POST',
      body: { email, code },
    }),
  resendVerification: (email: string) =>
    request<{ message: string }>('/auth/resend-verification', {
      method: 'POST',
      body: { email },
    }),
  resetPassword: (email: string, code: string, password: string) =>
    request<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: { email, code, password },
    }),
}

export function setToken(token: string | null) {
  if (token) {
    void SecureStore.setItem('accessToken', token)
  } else {
    void SecureStore.deleteItem('accessToken')
  }
}

export function getToken() {
  return SecureStore.getItem('accessToken')
}

export function clearTokens() {
  void SecureStore.deleteItem('accessToken')
  void SecureStore.deleteItem('refreshToken')
}
