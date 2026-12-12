/**
 * App-lock helpers — a thin, testable wrapper around the phone's own
 * biometric/passcode check.
 *
 * The app never sees a fingerprint or a face. `expo-local-authentication` asks the
 * operating system to verify the person, and only returns success or an error code.
 * The preference for each account lives in SecureStore, so it survives restarts and
 * is not part of the query cache.
 */

import * as LocalAuthentication from 'expo-local-authentication'
import { Platform } from 'react-native'

import { SecureStore } from './secureStore'

const WEB_SUPPORT: AppLockSupport = {
  available: false,
  authLabel: 'your phone’s screen lock',
}

export interface AppLockSupport {
  /** True when the phone has a passcode, pattern, or biometric enrolled. */
  available: boolean
  /** Friendly copy for prompts, e.g. "Face ID or your phone passcode". */
  authLabel: string
}

function preferenceKey(userId: string) {
  return `pennywise.appLock.${userId}`
}

function joinLabels(labels: string[]) {
  if (labels.length === 0) return 'biometrics'
  if (labels.length === 1) return labels[0]
  if (labels.length === 2) return `${labels[0]} or ${labels[1]}`

  return `${labels.slice(0, -1).join(', ')}, or ${labels[labels.length - 1]}`
}

/**
 * `null` means the account has never made a choice; the provider treats that as on
 * when the phone can actually authenticate.
 */
export async function getAppLockPreference(
  userId: string,
): Promise<boolean | null> {
  try {
    const stored = await SecureStore.getItem(preferenceKey(userId))
    if (!stored) return null

    const parsed = JSON.parse(stored) as { enabled?: unknown }
    return typeof parsed.enabled === 'boolean' ? parsed.enabled : null
  } catch (caught) {
    console.error('Could not read the ledger lock preference.', caught)
    return null
  }
}

export async function setAppLockPreference(
  userId: string,
  enabled: boolean,
): Promise<void> {
  await SecureStore.setItem(
    preferenceKey(userId),
    JSON.stringify({ enabled }),
  )
}

export async function getAppLockSupport(): Promise<AppLockSupport> {
  if (Platform.OS === 'web') {
    return WEB_SUPPORT
  }

  try {
    const [level, types] = await Promise.all([
      LocalAuthentication.getEnrolledLevelAsync(),
      LocalAuthentication.supportedAuthenticationTypesAsync(),
    ])

    if (level === LocalAuthentication.SecurityLevel.NONE) {
      return {
        available: false,
        authLabel: 'a phone screen lock',
      }
    }

    const hasBiometrics =
      level === LocalAuthentication.SecurityLevel.BIOMETRIC_WEAK ||
      level === LocalAuthentication.SecurityLevel.BIOMETRIC_STRONG

    if (!hasBiometrics) {
      return {
        available: true,
        authLabel: 'your phone passcode',
      }
    }

    const biometrics: string[] = []

    if (
      types.includes(
        LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION,
      )
    ) {
      biometrics.push(Platform.OS === 'ios' ? 'Face ID' : 'face unlock')
    }
    if (
      types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)
    ) {
      biometrics.push('fingerprint')
    }
    if (types.includes(LocalAuthentication.AuthenticationType.IRIS)) {
      biometrics.push('iris')
    }

    return {
      available: true,
      authLabel: `${joinLabels(biometrics)} or your phone passcode`,
    }
  } catch (caught) {
    console.error('Could not check this phone’s authentication support.', caught)
    return WEB_SUPPORT
  }
}

export async function authenticateAppLock(
  promptMessage: string,
): Promise<LocalAuthentication.LocalAuthenticationResult> {
  if (Platform.OS === 'web') {
    return { success: false, error: 'not_available' }
  }

  return LocalAuthentication.authenticateAsync({
    promptMessage,
    promptDescription: 'Unlock your private Pennywise ledger.',
    cancelLabel: 'Keep it closed',
    fallbackLabel: 'Use passcode',
    disableDeviceFallback: false,
  })
}

export function describeAppLockError(error: string | undefined): string {
  switch (error) {
    case 'user_cancel':
    case 'system_cancel':
    case 'app_cancel':
      return 'The page stayed closed. Try again when you are ready.'
    case 'authentication_failed':
      return 'That did not match. Try once more.'
    case 'lockout':
      return 'Too many attempts. Use your phone passcode, then try again.'
    case 'not_enrolled':
      return 'Set up Face ID, a fingerprint, or a phone passcode in your phone settings first.'
    case 'passcode_not_set':
      return 'Set a phone passcode first, then lock the ledger.'
    case 'not_available':
      return 'This phone cannot check your identity right now.'
    case 'timeout':
      return 'The check took too long. Try again.'
    case 'no_space':
      return 'The phone could not store the check. Try again after freeing some space.'
    case 'invalid_context':
    case 'unable_to_process':
      return 'The phone could not complete the check. Try again.'
    default:
      return 'The ledger stayed closed. Please try again.'
  }
}
