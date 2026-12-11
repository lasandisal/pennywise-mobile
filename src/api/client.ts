/**
 * Pennywise API client.
 *
 * Thin fetch wrapper over the backend (Vercel serverless Express). Auth tokens live
 * in memory; the refresh token is persisted in expo-secure-store by AuthContext.
 * This file is intentionally small — wire it to the real base URL once the backend
 * URL is known.
 */

import { SecureStore } from '../utils/secureStore'
import { Platform } from 'react-native'
import type {
  ActivityEvent,
  CreateTransactionInput,
  CreateInvestmentInput,
  Investment,
  Pagination,
  ReceiptDraft,
  Sticker,
  Transaction,
  UpdateInvestmentInput,
  UpdateTransactionInput,
} from '../types'

export class ApiError extends Error {
  constructor(
    message: string,
    public status?: number,
    public requestId?: string,
    public isNetworkError = false,
    public code?: string,
    public details?: unknown,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

const BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  'https://pennywise-backend.vercel.app/api'

const isMobileClient = Platform.OS !== 'web'
let refreshInFlight: Promise<string | null> | null = null
let sessionExpiredHandler: (() => void) | null = null

export function setSessionExpiredHandler(handler: () => void) {
  sessionExpiredHandler = handler
  return () => {
    if (sessionExpiredHandler === handler) sessionExpiredHandler = null
  }
}

async function refreshMobileSession(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const refreshToken = await SecureStore.getRefreshToken()
      if (!refreshToken) return null

      let payload: { data?: { token?: string; refreshToken?: string } }
      try {
        payload = await api.refresh(refreshToken)
      } catch (error) {
        if (
          error instanceof ApiError &&
          (error.status === 401 || error.status === 403)
        ) {
          await clearTokens()
        }
        throw error
      }

      const accessToken = payload.data?.token
      const rotatedRefreshToken = payload.data?.refreshToken
      if (!accessToken || !rotatedRefreshToken) {
        throw new ApiError('Token refresh response is missing tokens', 401)
      }

      await Promise.all([
        SecureStore.setAccessToken(accessToken),
        SecureStore.setRefreshToken(rotatedRefreshToken),
      ])
      return accessToken
    })().finally(() => {
      refreshInFlight = null
    })
  }

  return refreshInFlight
}

async function request<T = unknown>(
  path: string,
  {
    method = 'GET',
    body,
    token,
    auth = true,
    mobileClient = false,
    retryOnUnauthorized = true,
    invalidateOnNotFound = false,
  }: {
    method?: string
    body?: unknown
    token?: string
    auth?: boolean
    mobileClient?: boolean
    retryOnUnauthorized?: boolean
    invalidateOnNotFound?: boolean
  } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  if (mobileClient && isMobileClient) {
    headers['x-client'] = 'mobile'
  }

  const accessToken = auth
    ? token ?? (await SecureStore.getAccessToken())
    : null
  const send = (bearerToken: string | null) => {
    const requestHeaders = { ...headers }
    if (bearerToken) requestHeaders.Authorization = `Bearer ${bearerToken}`

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 18_000)
    return fetch(`${BASE_URL}${path}`, {
      method,
      headers: requestHeaders,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    })
      .catch((caught: unknown) => {
        const timedOut =
          caught instanceof Error && caught.name === 'AbortError'
        throw new ApiError(
          timedOut
            ? 'Network error: the request timed out. It will retry when you are online.'
            : 'Network error: could not reach the server. Your changes will retry when you are online.',
          undefined,
          undefined,
          true,
        )
      })
      .finally(() => clearTimeout(timeout))
  }

  let response = await send(accessToken)

  if (auth && response.status === 401 && retryOnUnauthorized && isMobileClient) {
    try {
      const renewedAccessToken = await refreshMobileSession()
      if (renewedAccessToken) {
        response = await send(renewedAccessToken)
      }
    } catch (caught) {
      if (
        caught instanceof ApiError &&
        (caught.status === 401 || caught.status === 403)
      ) {
        await clearTokens()
        sessionExpiredHandler?.()
      }
      throw caught
    }
  }

  if (
    auth &&
    (response.status === 401 ||
      response.status === 403 ||
      (invalidateOnNotFound && response.status === 404))
  ) {
    await clearTokens()
    sessionExpiredHandler?.()
  }

  if (response.status === 204) {
    return undefined as T
  }

  const payload = (await response.json().catch(() => ({}))) as {
    message?: string
    code?: string
    data?: T
  }

  if (!response.ok) {
    throw new ApiError(
      payload.message || `Request failed (${response.status})`,
      response.status,
      response.headers.get('x-vercel-id') ??
        response.headers.get('x-request-id') ??
        undefined,
      false,
      payload.code,
      payload.data,
    )
  }

  return payload as T
}

export const api = {
  me: () =>
    request<{ user: { _id: string; name: string; email: string; role: string } }>(
      '/auth/me',
      { invalidateOnNotFound: true },
    ),
  login: (email: string, password: string) =>
    request<{ token: string; refreshToken?: string; user: { _id: string; name: string; email: string; role: string } }>('/auth/login', {
      method: 'POST',
      body: { email, password },
      auth: false,
      mobileClient: true,
      retryOnUnauthorized: false,
    }),
  register: (name: string, email: string, password: string) =>
    request<{ token: string; refreshToken?: string; user: { _id: string; name: string; email: string; role: string } }>('/auth/register', {
      method: 'POST',
      body: { name, email, password },
      auth: false,
      mobileClient: true,
      retryOnUnauthorized: false,
    }),
  refresh: (refreshToken: string) =>
    request<{ data?: { token?: string; refreshToken?: string } }>('/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
      auth: false,
      mobileClient: true,
      retryOnUnauthorized: false,
    }),
  logout: (refreshToken?: string | null) =>
    request('/auth/logout', {
      method: 'POST',
      body: refreshToken ? { refreshToken } : undefined,
      auth: false,
      mobileClient: true,
      retryOnUnauthorized: false,
    }),
  transactions: (params?: { page?: number; limit?: number; type?: string; category?: string; from?: string; to?: string; q?: string; archived?: boolean }) => {
    const search = new URLSearchParams()
    if (params?.page) search.set('page', String(params.page))
    if (params?.limit) search.set('limit', String(params.limit))
    if (params?.type) search.set('type', params.type)
    if (params?.category) search.set('category', params.category)
    if (params?.from) search.set('from', params.from)
    if (params?.to) search.set('to', params.to)
    if (params?.q) search.set('q', params.q)
    if (params?.archived) search.set('archived', 'true')
    const suffix = search.toString() ? `?${search}` : ''
    return request<{ items: Transaction[]; pagination: Pagination }>(`/transactions${suffix}`)
  },
  createTransaction: (
    input: CreateTransactionInput,
    duplicateCheck: {
      dayStart: string
      dayEnd: string
      allowDuplicate: boolean
    },
  ) =>
    request<{ data: Transaction }>('/transactions', {
      method: 'POST',
      body: { ...input, duplicateCheck },
    }),
  updateTransaction: (
    id: string,
    input: UpdateTransactionInput,
    expectedRevision?: number,
  ) =>
    request<{ data: Transaction }>(`/transactions/${id}`, {
      method: 'PATCH',
      body: {
        ...input,
        ...(expectedRevision !== undefined ? { expectedRevision } : {}),
      },
    }),
  deleteTransaction: (id: string) =>
    request<void>(`/transactions/${id}`, { method: 'DELETE' }),
  restoreTransaction: (id: string) =>
    request<{ data: Transaction }>(`/transactions/${id}/restore`, {
      method: 'POST',
    }),
  activity: (params?: { page?: number; limit?: number }) => {
    const search = new URLSearchParams()
    if (params?.page) search.set('page', String(params.page))
    if (params?.limit) search.set('limit', String(params.limit))
    const suffix = search.toString() ? `?${search}` : ''
    return request<{ items: ActivityEvent[]; pagination: Pagination }>(`/activity${suffix}`)
  },
  investments: (archived = false) =>
    request<{ items: Investment[] }>(
      archived ? '/investments?archived=true' : '/investments',
    ),
  createInvestment: (input: CreateInvestmentInput) =>
    request<{ data: Investment }>('/investments', {
      method: 'POST',
      body: input,
    }),
  updateInvestment: (id: string, input: UpdateInvestmentInput) =>
    request<{ data: Investment }>(`/investments/${id}`, {
      method: 'PATCH',
      body: input,
    }),
  deleteInvestment: (id: string) =>
    request<void>(`/investments/${id}`, { method: 'DELETE' }),
  restoreInvestment: (id: string) =>
    request<{ data: Investment }>(`/investments/${id}/restore`, {
      method: 'POST',
    }),
  withdrawInvestment: (
    id: string,
    input: {
      amountMinor: number
      category: string
      description?: string
      date: string
    },
  ) =>
    request<{ data: { investment: Investment; transaction: Transaction } }>(
      `/investments/${id}/withdraw`,
      { method: 'POST', body: input },
    ),
  stickers: (timeZone?: string) => {
    const suffix = timeZone ? `?timeZone=${encodeURIComponent(timeZone)}` : ''
    return request<{ items: Sticker[] }>(`/stickers${suffix}`)
  },
  receiptStatus: () => request<{ data: { configured: boolean; mocked: boolean } }>('/receipts/status'),
  parseReceipt: (dataUrl: string, hint?: string) =>
    request<{ data: ReceiptDraft }>('/receipts/parse', {
      method: 'POST',
      body: { image: dataUrl, hint },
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
      auth: false,
      retryOnUnauthorized: false,
    }),
  verifyEmail: (email: string, code: string) =>
    request<{ message: string }>('/auth/verify-email', {
      method: 'POST',
      body: { email, code },
      auth: false,
      retryOnUnauthorized: false,
    }),
  resendVerification: (email: string) =>
    request<{ message: string }>('/auth/resend-verification', {
      method: 'POST',
      body: { email },
      auth: false,
      retryOnUnauthorized: false,
    }),
  resetPassword: (email: string, code: string, password: string) =>
    request<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: { email, code, password },
      auth: false,
      retryOnUnauthorized: false,
    }),
}

export async function setToken(token: string | null) {
  if (token) {
    await SecureStore.setAccessToken(token)
  } else {
    await SecureStore.deleteAccessToken()
  }
}

export function getToken() {
  return SecureStore.getAccessToken()
}

export async function setRefreshToken(token: string) {
  await SecureStore.setRefreshToken(token)
}

export function getRefreshToken() {
  return SecureStore.getRefreshToken()
}

export async function clearTokens() {
  await Promise.all([
    SecureStore.deleteAccessToken(),
    SecureStore.deleteRefreshToken(),
  ])
}
