/**
 * Envelope threshold alerts.
 *
 * The same expo-notifications plumbing as the evening reminder is used, but these
 * notifications are immediate: as soon as cached spending crosses 80% or 100% of an
 * envelope, one local alert is posted for that threshold. A per-month record stops
 * the same threshold being announced twice.
 *
 * Everything is evaluated on the phone from cached entries, so an offline crossing
 * still produces an alert the next time the ledger is read.
 */

import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  AndroidImportance,
  IosAuthorizationStatus,
  SchedulableTriggerInputTypes,
} from 'expo-notifications'
import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'

import type { Transaction } from '../types'
import { expenseTotalsByCategory, budgetProgressList } from './budgetMath'
import {
  readBudgetAlertState,
  writeBudgetAlertState,
  type BudgetAlertState,
  type BudgetEnvelope,
} from './budgets'

export const BUDGET_ALERT_TYPE = 'pennywise-budget-envelope-alert'

const ANDROID_CHANNEL_ID = 'budget-envelopes'

export interface BudgetAlertSettings {
  enabled: boolean
}

interface AndroidChannelSelection {
  channelId?: string
  usingDefaultChannel: boolean
}

export interface BudgetAlertPermission {
  granted: boolean
  usingDefaultAndroidChannel: boolean
}

function settingsKey(userId: string) {
  return `pennywise.budgetAlerts.${userId}`
}

function isPermissionGranted(
  permissions: Notifications.NotificationPermissionsStatus,
) {
  return (
    permissions.granted ||
    permissions.ios?.status === IosAuthorizationStatus.PROVISIONAL
  )
}

export async function getBudgetAlertSettings(
  userId: string,
): Promise<BudgetAlertSettings> {
  const stored = await AsyncStorage.getItem(settingsKey(userId))
  if (!stored) return { enabled: true }

  try {
    const parsed: unknown = JSON.parse(stored)

    if (
      parsed &&
      typeof parsed === 'object' &&
      'enabled' in parsed &&
      typeof (parsed as { enabled: unknown }).enabled === 'boolean'
    ) {
      return { enabled: (parsed as { enabled: boolean }).enabled }
    }
  } catch (error) {
    console.warn('Could not read the saved envelope alert preference.', error)
  }

  return { enabled: true }
}

async function ensureAndroidChannel(): Promise<AndroidChannelSelection> {
  if (Platform.OS !== 'android') {
    return { usingDefaultChannel: false }
  }

  try {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'Envelope alerts',
      description: 'A nudge when a monthly budget envelope reaches 80% or 100%.',
      importance: AndroidImportance.DEFAULT,
    })
    return { channelId: ANDROID_CHANNEL_ID, usingDefaultChannel: false }
  } catch (error) {
    console.warn(
      'Could not create the Android envelope alert channel; using the default notification channel.',
      error,
    )
    return { usingDefaultChannel: true }
  }
}

/** Read the current permission without prompting. */
export async function getBudgetAlertPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false

  try {
    return isPermissionGranted(await Notifications.getPermissionsAsync())
  } catch (error) {
    console.error('Could not read notification permission.', error)
    return false
  }
}

/** Ask for permission — only call this from a user gesture. */
export async function requestBudgetAlertPermission(): Promise<BudgetAlertPermission> {
  if (Platform.OS === 'web') {
    return { granted: false, usingDefaultAndroidChannel: false }
  }

  const channel = await ensureAndroidChannel()
  let permissions = await Notifications.getPermissionsAsync()

  if (!isPermissionGranted(permissions)) {
    permissions = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: false,
        allowSound: false,
      },
    })
  }

  return {
    granted: isPermissionGranted(permissions),
    usingDefaultAndroidChannel: channel.usingDefaultChannel,
  }
}

export async function setBudgetAlertSettings(
  userId: string,
  enabled: boolean,
): Promise<{ saved: boolean; usingDefaultAndroidChannel: boolean }> {
  if (Platform.OS === 'web') {
    return { saved: false, usingDefaultAndroidChannel: false }
  }

  let usingDefaultAndroidChannel = false

  if (enabled) {
    const permission = await requestBudgetAlertPermission()
    if (!permission.granted) {
      return {
        saved: false,
        usingDefaultAndroidChannel: permission.usingDefaultAndroidChannel,
      }
    }
    usingDefaultAndroidChannel = permission.usingDefaultAndroidChannel
  }

  await AsyncStorage.setItem(settingsKey(userId), JSON.stringify({ enabled }))

  return { saved: true, usingDefaultAndroidChannel }
}

async function sendThresholdAlert({
  userId,
  category,
  threshold,
  spentMinor,
  limitMinor,
  format,
}: {
  userId: string
  category: string
  threshold: 80 | 100
  spentMinor: number
  limitMinor: number
  format: (minor: number) => string
}): Promise<void> {
  const channel = await ensureAndroidChannel()
  const difference = Math.abs(limitMinor - spentMinor)
  const body =
    threshold === 80
      ? `You have used ${format(spentMinor)} of ${format(limitMinor)}. ${format(difference)} left in this envelope.`
      : spentMinor > limitMinor
        ? `You have used ${format(spentMinor)} of ${format(limitMinor)} — ${format(difference)} over for this month.`
        : `You have reached the ${format(limitMinor)} limit for this envelope.`

  const trigger =
    Platform.OS === 'android' && channel.channelId
      ? {
          type: SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: 1,
          channelId: channel.channelId,
        }
      : null

  await Notifications.scheduleNotificationAsync({
    content: {
      title:
        threshold === 80
          ? `The ${category} envelope is nearly full`
          : `The ${category} envelope is full`,
      body,
      data: {
        type: BUDGET_ALERT_TYPE,
        userId,
        category,
        threshold,
      },
    },
    trigger,
  })
}

interface EvaluateBudgetAlertsInput {
  userId: string
  year: number
  month: number
  entries: Transaction[]
  envelopes: BudgetEnvelope[]
  convert: (minor: number, from?: string) => number
  format: (minor: number) => string
}

/**
 * Serialise evaluations so two quick cache updates cannot both read the old
 * thresholds and announce the same crossing twice.
 */
let evaluationQueue: Promise<void> = Promise.resolve()

export function evaluateBudgetAlerts(
  input: EvaluateBudgetAlertsInput,
): Promise<void> {
  const run = evaluationQueue.then(() => evaluateBudgetAlertsNow(input))
  evaluationQueue = run.catch(() => undefined)
  return run
}

/**
 * Compare cached spending with each envelope and announce any newly crossed
 * threshold. The first evaluation of a month is silent: it records the current
 * levels so the app does not announce a threshold that was crossed before this
 * feature (or this month's record) existed.
 */
async function evaluateBudgetAlertsNow({
  userId,
  year,
  month,
  entries,
  envelopes,
  convert,
  format,
}: EvaluateBudgetAlertsInput): Promise<void> {
  if (Platform.OS === 'web' || envelopes.length === 0) return

  const settings = await getBudgetAlertSettings(userId)
  if (!settings.enabled) return

  const granted = await getBudgetAlertPermission()
  if (!granted) return

  const { state, exists } = await readBudgetAlertState(userId, year, month)
  const progress = budgetProgressList(entries, envelopes, convert)
  const nextState: BudgetAlertState = {}
  const alerts: {
    category: string
    threshold: 80 | 100
    spentMinor: number
    limitMinor: number
  }[] = []

  for (const envelope of progress) {
    const previous = state[envelope.category]
    const nextThresholds = {
      at80: previous?.at80 ?? false,
      at100: previous?.at100 ?? false,
    }

    if (envelope.ratio >= 1) {
      if (exists && !nextThresholds.at100) {
        alerts.push({
          category: envelope.category,
          threshold: 100,
          spentMinor: envelope.spentMinor,
          limitMinor: envelope.limitMinor,
        })
      }
      nextThresholds.at80 = true
      nextThresholds.at100 = true
    } else if (envelope.ratio >= 0.8) {
      if (exists && !nextThresholds.at80) {
        alerts.push({
          category: envelope.category,
          threshold: 80,
          spentMinor: envelope.spentMinor,
          limitMinor: envelope.limitMinor,
        })
      }
      nextThresholds.at80 = true
    } else {
      // Spend can fall again if an entry is deleted or a limit is raised, so
      // clear the flags and let a future crossing speak once more.
      nextThresholds.at80 = false
      nextThresholds.at100 = false
    }

    nextState[envelope.category] = nextThresholds
  }

  await writeBudgetAlertState(userId, year, month, nextState)

  for (const alert of alerts) {
    try {
      await sendThresholdAlert({
        userId,
        category: alert.category,
        threshold: alert.threshold,
        spentMinor: alert.spentMinor,
        limitMinor: alert.limitMinor,
        format,
      })
    } catch (error) {
      console.error(
        `Could not send the ${alert.threshold}% envelope alert for ${alert.category}.`,
        error,
      )
    }
  }
}

/**
 * Silently record the current level when a limit is created or changed, so a
 * limit set below today's spending does not immediately fire an alert. Future
 * crossings still alert normally.
 */
export async function primeBudgetAlertBaseline({
  userId,
  year,
  month,
  entries,
  envelopes,
  convert,
}: Omit<EvaluateBudgetAlertsInput, 'format'>): Promise<void> {
  if (Platform.OS === 'web') return

  const totals = expenseTotalsByCategory(entries, convert)
  const nextState: BudgetAlertState = {}

  for (const envelope of envelopes) {
    const limitMinor = convert(envelope.limitMinor, envelope.currency)
    const spentMinor = totals.get(envelope.category) ?? 0
    const ratio = limitMinor > 0 ? spentMinor / limitMinor : 0

    nextState[envelope.category] = {
      at80: ratio >= 0.8,
      at100: ratio >= 1,
    }
  }

  await writeBudgetAlertState(userId, year, month, nextState)
}
