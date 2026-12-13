/**
 * AppLockContext — owns the private-ledger seal.
 *
 * A saved session is sealed when the app first opens. Every return from the
 * background reseals it if the account has the lock enabled. The provider only
 * orchestrates; the actual fingerprint/face/passcode check happens in
 * `expo-local-authentication`, on the device.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { AppState, Platform } from 'react-native'

import { useAuth } from './AuthContext'
import {
  authenticateAppLock,
  describeAppLockError,
  getAppLockPreference,
  getAppLockSupport,
  setAppLockPreference,
} from '@/utils/appLock'

/**
 * A camera/gallery picker or speech session can hold the app in the background
 * while the reader is still in the middle of an entry. Keep the ledger open for
 * that flow, but do not let a genuinely abandoned background trip the lock
 * indefinitely.
 */
const AUTO_LOCK_SUPPRESSION_GRACE_MS = 5 * 60 * 1000

interface AppLockContextValue {
  /** The account preference. The lock can only actually engage when `available`. */
  enabled: boolean
  available: boolean
  authLabel: string
  /** True while the account's preference and this phone's support are loading. */
  checking: boolean
  locked: boolean
  authenticating: boolean
  saving: boolean
  error: string | null
  notice: string | null
  setEnabled: (next: boolean) => Promise<boolean>
  unlock: () => Promise<boolean>
  lockNow: () => void
  /**
   * Keep the ledger open while the app deliberately hands control to a system
   * surface (camera/gallery picker, permission prompt, speech recogniser).
   * Returns an idempotent release function.
   */
  suspendAutoLock: () => () => void
  clearFeedback: () => void
}

const AppLockContext = createContext<AppLockContextValue | null>(null)

export function AppLockProvider({ children }: { children: ReactNode }) {
  const { user, initialising, sessionOrigin } = useAuth()
  const [enabled, setEnabledState] = useState(false)
  const [available, setAvailable] = useState(false)
  const [authLabel, setAuthLabel] = useState('your phone’s screen lock')
  const [checking, setChecking] = useState(true)
  const [locked, setLocked] = useState(false)
  const [authenticating, setAuthenticating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [promptNonce, setPromptNonce] = useState(0)

  const appStateRef = useRef(AppState.currentState)
  const wasBackgroundRef = useRef(false)
  const authInFlightRef = useRef(false)
  const lockedRef = useRef(false)
  const enabledRef = useRef(false)
  const availableRef = useRef(false)
  const loadedUserRef = useRef<string | null>(null)
  const autoLockSuspensionsRef = useRef(0)
  const suppressedBackgroundAtRef = useRef<number | null>(null)

  const updateLocked = useCallback((next: boolean) => {
    lockedRef.current = next
    setLocked(next)
  }, [])

  const updateEnabledState = useCallback((next: boolean) => {
    enabledRef.current = next
    setEnabledState(next)
  }, [])

  const updateAvailableState = useCallback((next: boolean) => {
    availableRef.current = next
    setAvailable(next)
  }, [])

  const refreshSupport = useCallback(async () => {
    const support = await getAppLockSupport()
    updateAvailableState(support.available)
    setAuthLabel(support.authLabel)
    if (!support.available && lockedRef.current) {
      updateLocked(false)
      setError(null)
    }
    return support
  }, [updateAvailableState, updateLocked])

  const unlock = useCallback(async () => {
    if (Platform.OS === 'web') return false
    if (
      !lockedRef.current ||
      authInFlightRef.current ||
      appStateRef.current === 'background' ||
      appStateRef.current === 'inactive'
    ) {
      return false
    }

    authInFlightRef.current = true
    setAuthenticating(true)
    setError(null)

    try {
      const support = await refreshSupport()
      if (!support.available) {
        updateLocked(false)
        setError(null)
        return true
      }

      const result = await authenticateAppLock('Open the Pennywise ledger')

      if (result.success) {
        updateLocked(false)
        setError(null)
        return true
      }

      if (
        result.error === 'not_enrolled' ||
        result.error === 'passcode_not_set' ||
        result.error === 'not_available'
      ) {
        const latestSupport = await refreshSupport()
        if (
          !latestSupport.available ||
          result.error === 'not_enrolled' ||
          result.error === 'passcode_not_set'
        ) {
          updateAvailableState(false)
          updateLocked(false)
          setError(null)
          return false
        }
      }

      setError(describeAppLockError(result.error))
      return false
    } catch (caught) {
      console.error('Could not ask the phone to unlock the ledger.', caught)
      setError('The phone could not check your identity. Please try again.')
      return false
    } finally {
      authInFlightRef.current = false
      setAuthenticating(false)
    }
  }, [refreshSupport, updateAvailableState, updateLocked])

  const setEnabled = useCallback(
    async (next: boolean) => {
      if (!user) return false

      if (Platform.OS === 'web') {
        setError('The ledger lock is available in the Pennywise phone app.')
        return false
      }

      setSaving(true)
      setError(null)
      setNotice(null)

      try {
        if (!next) {
          updateEnabledState(false)
          updateLocked(false)
          try {
            await setAppLockPreference(user.id, false)
          } catch (caught) {
            updateEnabledState(true)
            throw caught
          }
          setNotice(
            'The ledger will open without asking. You can turn the lock back on at any time.',
          )
          return true
        }

        const support = await getAppLockSupport()
        updateAvailableState(support.available)
        setAuthLabel(support.authLabel)

        if (!support.available) {
          setError(
            'Set a phone passcode, fingerprint, or Face ID first, then try again.',
          )
          return false
        }

        const result = await authenticateAppLock('Turn on the ledger lock')
        if (!result.success) {
          setError(describeAppLockError(result.error))
          return false
        }

        updateEnabledState(true)
        updateLocked(false)
        try {
          await setAppLockPreference(user.id, true)
        } catch (caught) {
          updateEnabledState(false)
          throw caught
        }
        setNotice(
          `The ledger will ask for ${support.authLabel} next time it opens or returns from the background.`,
        )
        return true
      } catch (caught) {
        console.error('Could not change the ledger lock.', caught)
        setError('Could not change the ledger lock. Please try again.')
        return false
      } finally {
        setSaving(false)
      }
    },
    [updateAvailableState, updateEnabledState, updateLocked, user],
  )

  const lockNow = useCallback(() => {
    if (!user || !enabled || !available) return

    setError(null)
    setNotice(null)
    updateLocked(true)
  }, [available, enabled, updateLocked, user])

  const suspendAutoLock = useCallback(() => {
    autoLockSuspensionsRef.current += 1
    let released = false

    return () => {
      if (released) return
      released = true
      autoLockSuspensionsRef.current = Math.max(0, autoLockSuspensionsRef.current - 1)
    }
  }, [])

  const clearFeedback = useCallback(() => {
    setError(null)
    setNotice(null)
  }, [])

  // Load the account preference and the phone's capabilities once per signed-in user.
  useEffect(() => {
    if (initialising) return

    let active = true

    const prepare = async () => {
      // Let the effect finish before touching React state. This is still a
      // microtask, but it keeps the first paint from cascading state updates.
      await Promise.resolve()
      if (!active) return

      const userId = user?.id ?? null

      if (!userId) {
        loadedUserRef.current = null
        updateEnabledState(false)
        updateAvailableState(false)
        setChecking(false)
        updateLocked(false)
        setError(null)
        setNotice(null)
        return
      }

      if (loadedUserRef.current === userId) {
        setChecking(false)
        return
      }

      setChecking(true)
      setError(null)
      setNotice(null)
      updateLocked(false)

      try {
        const [storedPreference, support] = await Promise.all([
          getAppLockPreference(userId),
          getAppLockSupport(),
        ])
        if (!active) return

        const preference = storedPreference ?? true
        updateEnabledState(preference)
        updateAvailableState(support.available)
        setAuthLabel(support.authLabel)

        if (sessionOrigin === 'restored' && preference && support.available) {
          updateLocked(true)
        }
        loadedUserRef.current = userId
      } catch (caught) {
        console.error('Could not prepare the ledger lock.', caught)
        if (!active) return
        updateEnabledState(false)
        updateAvailableState(false)
        updateLocked(false)
      } finally {
        if (active) setChecking(false)
      }
    }

    void prepare()

    return () => {
      active = false
    }
  }, [
    initialising,
    sessionOrigin,
    updateAvailableState,
    updateEnabledState,
    updateLocked,
    user?.id,
  ])

  // A disabled preference or missing phone lock must never leave the seal covering the journal.
  useEffect(() => {
    if ((!enabled || !available) && lockedRef.current) {
      updateLocked(false)
    }
  }, [available, enabled, updateLocked])

  // Seal on background, then refresh device lock support and prompt on return.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      appStateRef.current = next

      if (next === 'background') {
        wasBackgroundRef.current = true
        // A camera/gallery picker, permission dialog, or speech recogniser can
        // briefly move the app to the background. That is part of the current
        // entry flow, not the reader leaving the ledger, so do not seal it.
        if (autoLockSuspensionsRef.current > 0) {
          suppressedBackgroundAtRef.current = Date.now()
          return
        }
        suppressedBackgroundAtRef.current = null
        if (user && enabledRef.current && availableRef.current) {
          setError(null)
          updateLocked(true)
        }
        return
      }

      if (next === 'active') {
        const returningFromBackground = wasBackgroundRef.current
        const suppressedSince = suppressedBackgroundAtRef.current
        const longSuppressedBackground =
          returningFromBackground &&
          suppressedSince !== null &&
          Date.now() - suppressedSince >= AUTO_LOCK_SUPPRESSION_GRACE_MS

        wasBackgroundRef.current = false
        suppressedBackgroundAtRef.current = null

        if (autoLockSuspensionsRef.current > 0 && !longSuppressedBackground) return

        void refreshSupport().then((support) => {
          if (!support.available) {
            updateLocked(false)
            return
          }

          if (
            returningFromBackground &&
            user &&
            enabledRef.current &&
            (lockedRef.current || longSuppressedBackground) &&
            !authInFlightRef.current
          ) {
            if (!lockedRef.current) updateLocked(true)
            setPromptNonce((value) => value + 1)
          }
        })
      }
    })

    return () => subscription.remove()
  }, [refreshSupport, updateLocked, user])

  // Prompt once per lock event. A cancelled prompt leaves the vintage screen up
  // until the person taps the seal again or backgrounds the app again.
  useEffect(() => {
    if (!locked) return
    if (
      appStateRef.current === 'background' ||
      appStateRef.current === 'inactive'
    ) {
      return
    }

    const timer = setTimeout(() => {
      void unlock()
    }, 350)

    return () => clearTimeout(timer)
  }, [locked, promptNonce, unlock])

  const value = useMemo<AppLockContextValue>(
    () => ({
      enabled,
      available,
      authLabel,
      checking,
      locked,
      authenticating,
      saving,
      error,
      notice,
      setEnabled,
      unlock,
      lockNow,
      suspendAutoLock,
      clearFeedback,
    }),
    [
      enabled,
      available,
      authLabel,
      checking,
      locked,
      authenticating,
      saving,
      error,
      notice,
      setEnabled,
      unlock,
      lockNow,
      suspendAutoLock,
      clearFeedback,
    ],
  )

  return (
    <AppLockContext.Provider value={value}>{children}</AppLockContext.Provider>
  )
}

export function useAppLock(): AppLockContextValue {
  const context = useContext(AppLockContext)

  if (!context) {
    throw new Error('useAppLock must be used inside an AppLockProvider.')
  }

  return context
}
