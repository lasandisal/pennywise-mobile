// `useAuth` is exported alongside its Provider on purpose: the hook and the context it
// reads belong together, and keeping them in one file is the established convention.
// The rule exists to protect Fast Refresh, which is a dev-only concern here.
/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import { ApiError, api, bootstrapSession, onSessionExpired, setToken } from '../api/client'
import type { AuthUser } from '../types'

interface AuthContextValue {
  user: AuthUser | null
  /** True only while the stored token is being checked on first paint. */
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

  // If a request gets 401 and the refresh token is also dead, clear the user so the
  // page shows the login screen instead of stranding the user on a broken page.
  onSessionExpired(() => {
    setUser(null)
    setError('Your session has expired. Please sign in again.')
  })

  // Re-establish the session from a stored token so a refresh keeps you on the page.
  useEffect(() => {
    let cancelled = false

    async function restore() {
      try {
        // No stored token is no longer the end of the story: the refresh cookie can
        // still hold a live session, so ask for one before giving up.
        const restored = await bootstrapSession()

        // Bail out WITHOUT touching stored state. StrictMode mounts effects twice in
        // development, so this cancelled run can resolve after a later, live run has
        // already stored a token — and clearing it here would sign the user out.
        if (cancelled) {
          return
        }

        if (!restored) {
          setToken(null)
          return
        }

        const response = await api.me()

        if (!cancelled && response.data) {
          setUser({
            id: response.data._id,
            name: response.data.name,
            email: response.data.email,
            role: response.data.role,
          })
        }
      } catch {
        // An expired or tampered token should not strand anyone on a blank screen.
        if (!cancelled) {
          setToken(null)
        }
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
      const response = await api.login({ email, password })

      if (response.data.token) {
        setToken(response.data.token)
        setUser(response.data.user)
      }

      return true
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : 'Could not sign you in.',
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
        const response = await api.register({ name, email, password })

        if (response.data.token) {
          setToken(response.data.token)
          setUser(response.data.user)
        }

        return true
      } catch (caught) {
        setError(
          caught instanceof ApiError ? caught.message : 'Could not create the account.',
        )
        return false
      } finally {
        setSigningIn(false)
      }
    },
    [],
  )

  const logout = useCallback(() => {
    // Revoke the session server-side so the cookie is dead everywhere, not just in
    // this tab. Best-effort: the local sign-out must happen even if the call fails.
    void api.logout().catch(() => undefined)

    setToken(null)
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