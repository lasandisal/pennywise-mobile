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
  prefetchRecentOfflineData,
} from '../offline/queryClient'
import { SecureStore } from '../utils/secureStore'
import type { AuthUser } from '../types'

export type LoginResult =
  | { ok: true }
  | { ok: false; message: string; needsVerification: boolean }

interface AuthContextValue {
  user: AuthUser | null
  /** True while the stored token is being validated on first paint. */
  initialising: boolean
  signingIn: boolean
  error: string | null
  login: (email: string, password: string) => Promise<LoginResult>
  register: (name: string, email: string, password: string) => Promise<boolean>
  logout: () => void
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

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [initialising, setInitialising] = useState(true)
  const [signingIn, setSigningIn] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const expireSession = useCallback(() => {
    setUser(null)
    setError('Your session expired. Please sign in again.')
    void clearOfflineData().catch((caught: unknown) =>
      console.error('Could not clear offline data for the expired session.', caught),
    )
    void SecureStore.deleteAuthUser().catch((caught: unknown) =>
      console.error('Could not clear the saved account profile.', caught),
    )
  }, [])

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
            await SecureStore.deleteAuthUser()
            setUser(null)
          }
          return
        }

        const savedUser = await SecureStore.getAuthUser()
        if (!savedUser) {
          await clearTokens()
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
          return
        }

        if (!cancelled) setUser(profile)
      } catch (caught) {
        console.error('Could not restore the saved sign-in.', caught)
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
        await setToken(payload.token)
        if (payload.refreshToken) await setRefreshToken(payload.refreshToken)
        const signedInUser = toAuthUser(payload.user)
        await SecureStore.setAuthUser(JSON.stringify(signedInUser))
        setUser(signedInUser)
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
        const payload = unwrapData<{ token?: string; refreshToken?: string; user: { id?: string; _id?: string; name: string; email: string; role: string } }>(
          await api.register(name, email, password),
        )

        if (payload.token) {
          if (Platform.OS !== 'web' && !payload.refreshToken) {
            throw new Error('The server did not provide a mobile refresh token. Update the backend deployment and try again.')
          }
          await setToken(payload.token)
          if (payload.refreshToken) await setRefreshToken(payload.refreshToken)
          const signedInUser = toAuthUser(payload.user)
          await SecureStore.setAuthUser(JSON.stringify(signedInUser))
          setUser(signedInUser)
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

  const logout = useCallback(() => {
    void (async () => {
      try {
        const refreshToken = await getRefreshToken()
        await Promise.all([clearTokens(), SecureStore.deleteAuthUser()])
        await api.logout(refreshToken).catch(() => undefined)
      } catch (caught) {
        console.error('Could not clear the saved sign-in.', caught)
      }
    })()
    setUser(null)
    setError(null)
    void clearOfflineData().catch((caught: unknown) =>
      console.error('Could not clear offline data on sign out.', caught),
    )
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      initialising,
      signingIn,
      error,
      login,
      register,
      logout,
      clearError: () => setError(null),
    }),
    [user, initialising, signingIn, error, login, register, logout],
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
