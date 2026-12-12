/**
 * Auth context — manages the signed-in session.
 *
 * The access token lives in memory (and is sent with every API request); the refresh
 * token is persisted in expo-secure-store so the session survives app restarts.
 * Rotating refresh tokens: when a refresh token is reused (stolen), every session is
 * revoked — matching the backend's JWT + rotating refresh strategy.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { Platform } from 'react-native'

import {
  api,
  setToken,
  setRefreshToken,
  getToken,
  getRefreshToken,
  clearTokens,
  setSessionExpiredHandler,
} from '../api/client'
import {
  clearOfflineData,
  getPendingTransactionWriteState,
  prefetchRecentOfflineData,
  setOfflineQueueSessionActive,
} from '../offline/queryClient'
import { SecureStore } from '../utils/secureStore'
import {
  cancelEveningReminders,
  syncEveningReminder,
} from '../utils/eveningReminder'
import type { AuthUser } from '../types'

export type LoginResult =
  | { ok: true }
  | { ok: false; message: string; needsVerification: boolean }

/**
 * Where the current session came from: restored from a saved token on app start, or
 * created by a fresh login/registration. The app lock uses this so it only seals the
 * journal when opening an existing session — never immediately after signing in.
 */
export type SessionOrigin = 'restored' | 'interactive' | null

interface AuthContextValue {
  user: AuthUser | null
  /** True while the stored token is being validated on first paint. */
  initialising: boolean
  sessionOrigin: SessionOrigin
  signingIn: boolean
  error: string | null
  login: (email: string, password: string) => Promise<LoginResult>
  register: (name: string, email: string, password: string) => Promise<boolean>
  logout: (discardPending?: boolean) => Promise<void>
  discardQueuedChanges: () => Promise<boolean>
  clearError: () => void
}

export function isEmailVerificationRequired(message: string | null | undefined): boolean {
  if (!message) return false
  return /verify.*email|email.*verif/i.test(message)
}

function unwrapData<T>(response: unknown): T {
  if (response && typeof response === 'object' && 'data' in response) {
    const nested = (response as { data?: T }).data
    if (nested !== undefined) return nested
  }
  return response as T
}

function toAuthUser(user: {
  id?: string
  _id?: string
  name: string
  email: string
  role: string
}): AuthUser {
  return {
    id: user.id ?? user._id ?? '',
    name: user.name,
    email: user.email,
    role: user.role as AuthUser['role'],
  }
}

async function ensureQueuedWritesBelongTo(userId: string) {
  if (getPendingTransactionWriteState().count === 0) return

  const savedUser = await SecureStore.getAuthUser()
  let savedUserId: string | undefined
  try {
    savedUserId = savedUser
      ? (JSON.parse(savedUser) as AuthUser).id
      : undefined
  } catch {
    savedUserId = undefined
  }

  if (!savedUserId || savedUserId !== userId) {
    throw new Error(
      'There are unsynced changes for another account on this device. Sign in to that account to sync them, or discard them before switching accounts.',
    )
  }
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [sessionOrigin, setSessionOrigin] = useState<SessionOrigin>(null)
  const [initialising, setInitialising] = useState(true)
  const [signingIn, setSigningIn] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const expireSession = useCallback(() => {
    setOfflineQueueSessionActive(false)
    setUser(null)
    setSessionOrigin(null)
    setError('Your session expired. Please sign in again.')
    void cancelEveningReminders(user?.id).catch((caught: unknown) =>
      console.error('Could not cancel reminders for the expired session.', caught),
    )
  }, [user])

  useEffect(
    () => setSessionExpiredHandler(expireSession),
    [expireSession],
  )

  useEffect(() => {
    let cancelled = false

    async function restore() {
      try {
        const token = await getToken()

        if (!token) {
          if (!cancelled) {
            if (getPendingTransactionWriteState().count === 0) {
              await SecureStore.deleteAuthUser()
            }
            setOfflineQueueSessionActive(false)
            setUser(null)
            setSessionOrigin(null)
          }
          return
        }

        const savedUser = await SecureStore.getAuthUser()
        if (!savedUser) {
          await clearTokens()
          setOfflineQueueSessionActive(false)
          setSessionOrigin(null)
          return
        }

        const profile = JSON.parse(savedUser) as AuthUser
        if (
          !profile ||
          typeof profile.id !== 'string' ||
          typeof profile.name !== 'string' ||
          typeof profile.email !== 'string' ||
          (profile.role !== 'user' && profile.role !== 'admin')
        ) {
          await clearTokens()
          await SecureStore.deleteAuthUser()
          setSessionOrigin(null)
          return
        }

        if (!cancelled) {
          setOfflineQueueSessionActive(true)
          setSessionOrigin('restored')
          setUser(profile)
          void syncEveningReminder(profile.id).catch((caught: unknown) =>
            console.error('Could not restore the evening reminder.', caught),
          )
        }
      } catch (caught) {
        console.error('Could not restore the saved sign-in.', caught)
        if (!cancelled) setSessionOrigin(null)
      } finally {
        if (!cancelled) {
          setInitialising(false)
        }
      }
    }

    void restore()

    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (email: string, password: string): Promise<LoginResult> => {
    setSigningIn(true)
    setError(null)

    try {
      const payload = unwrapData<{ token?: string; refreshToken?: string; user: { id?: string; _id?: string; name: string; email: string; role: string } }>(
        await api.login(email, password),
      )

      if (payload.token) {
        if (Platform.OS !== 'web' && !payload.refreshToken) {
          throw new Error('The server did not provide a mobile refresh token. Update the backend deployment and try again.')
        }
        const signedInUser = toAuthUser(payload.user)
        await ensureQueuedWritesBelongTo(signedInUser.id)
        await setToken(payload.token)
        if (payload.refreshToken) await setRefreshToken(payload.refreshToken)
        await SecureStore.setAuthUser(JSON.stringify(signedInUser))
        setOfflineQueueSessionActive(true)
        setSessionOrigin('interactive')
        setUser(signedInUser)
        void syncEveningReminder(signedInUser.id).catch((caught: unknown) =>
          console.error('Could not schedule the evening reminder.', caught),
        )
        void prefetchRecentOfflineData()
      }

      return { ok: true }
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : 'Could not sign you in.'
      setError(message)
      return {
        ok: false,
        message,
        needsVerification: isEmailVerificationRequired(message),
      }
    } finally {
      setSigningIn(false)
    }
  }, [])

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      setSigningIn(true)
      setError(null)

      try {
        if (getPendingTransactionWriteState().count > 0) {
          throw new Error(
            'There are unsynced changes for another account on this device. Sign in to that account to sync them, or discard them before registering a new account.',
          )
        }

        const payload = unwrapData<{ token?: string; refreshToken?: string; user: { id?: string; _id?: string; name: string; email: string; role: string } }>(
          await api.register(name, email, password),
        )

        if (payload.token) {
          if (Platform.OS !== 'web' && !payload.refreshToken) {
            throw new Error('The server did not provide a mobile refresh token. Update the backend deployment and try again.')
          }
          const signedInUser = toAuthUser(payload.user)
          await ensureQueuedWritesBelongTo(signedInUser.id)
          await setToken(payload.token)
          if (payload.refreshToken) await setRefreshToken(payload.refreshToken)
          await SecureStore.setAuthUser(JSON.stringify(signedInUser))
          setOfflineQueueSessionActive(true)
          setSessionOrigin('interactive')
          setUser(signedInUser)
          void syncEveningReminder(signedInUser.id).catch((caught: unknown) =>
            console.error('Could not schedule the evening reminder.', caught),
          )
          void prefetchRecentOfflineData()
        }

        return true
      } catch (caught) {
        setError(
          caught instanceof Error ? caught.message : 'Could not create the account.',
        )
        return false
      } finally {
        setSigningIn(false)
      }
    },
    [],
  )

  const logout = useCallback(
    async (discardPending = false) => {
      const pendingWrites = getPendingTransactionWriteState()
      if (pendingWrites.unresolvedFailures > 0 && pendingWrites.count === 0) {
        setError('Review and dismiss the sync notice before signing out.')
        return
      }
      if (
        pendingWrites.count > 0 &&
        (!discardPending || pendingWrites.isSending)
      ) {
        setError(
          pendingWrites.isSending
            ? 'A change is currently syncing; wait for it to finish before signing out.'
            : 'Sync or explicitly discard your pending changes before signing out.',
        )
        return
      }

      setOfflineQueueSessionActive(false)
      try {
        const refreshToken = await getRefreshToken()
        await clearOfflineData()
        await cancelEveningReminders(user?.id)
        await Promise.all([clearTokens(), SecureStore.deleteAuthUser()])
        setUser(null)
        setSessionOrigin(null)
        setError(null)
        await api.logout(refreshToken).catch(() => undefined)
      } catch (caught) {
        console.error('Could not safely sign out.', caught)
        setOfflineQueueSessionActive(!!user)
        setError('Could not safely finish signing out. Please try again.')
      }
    },
    [user],
  )

  const discardQueuedChanges = useCallback(async () => {
    if (getPendingTransactionWriteState().isSending) {
      setError('A change is currently syncing; wait for it to finish first.')
      return false
    }

    try {
      await clearOfflineData()
      setError(null)
      return true
    } catch (caught) {
      console.error('Could not discard the saved offline changes.', caught)
      setError('Could not discard the saved offline changes. Please try again.')
      return false
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      initialising,
      sessionOrigin,
      signingIn,
      error,
      login,
      register,
      logout,
      discardQueuedChanges,
      clearError: () => setError(null),
    }),
    [
      user,
      initialising,
      sessionOrigin,
      signingIn,
      error,
      login,
      register,
      logout,
      discardQueuedChanges,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.')
  }

  return context
}
