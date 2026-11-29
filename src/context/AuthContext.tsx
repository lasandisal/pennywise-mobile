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

import { api, setToken, getToken, clearTokens } from '../api/client'
import type { AuthUser } from '../types'

interface AuthContextValue {
  user: AuthUser | null
  /** True while the stored token is being validated on first paint. */
  initialising: boolean
  signingIn: boolean
  error: string | null
  login: (email: string, password: string) => Promise<boolean>
  register: (name: string, email: string, password: string) => Promise<boolean>
  logout: () => void
  clearError: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [initialising, setInitialising] = useState(true)
  const [signingIn, setSigningIn] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function restore() {
      try {
        const token = await getToken()

        if (!token) {
          if (!cancelled) setToken(null)
          return
        }

        const response = await api.me()

        if (!cancelled && response?.user) {
          setUser({
            id: response.user._id,
            name: response.user.name,
            email: response.user.email,
            role: response.user.role as AuthUser['role'],
          })
        } else {
          if (!cancelled) clearTokens()
        }
      } catch {
        if (!cancelled) clearTokens()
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

  const login = useCallback(async (email: string, password: string) => {
    setSigningIn(true)
    setError(null)

    try {
      const response = await api.login(email, password)

      if (response.token) {
        await setToken(response.token)
        setUser({
          id: response.user._id,
          name: response.user.name,
          email: response.user.email,
          role: response.user.role as AuthUser['role'],
        })
      }

      return true
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'Could not sign you in.',
      )
      return false
    } finally {
      setSigningIn(false)
    }
  }, [])

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      setSigningIn(true)
      setError(null)

      try {
        const response = await api.register(name, email, password)

        if (response.token) {
          await setToken(response.token)
          setUser({
            id: response.user._id,
            name: response.user.name,
            email: response.user.email,
            role: response.user.role as AuthUser['role'],
          })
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
    void api.logout().catch(() => undefined)
    clearTokens()
    setUser(null)
    setError(null)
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
