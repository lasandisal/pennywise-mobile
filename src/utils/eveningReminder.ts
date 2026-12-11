import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  AndroidImportance,
  IosAuthorizationStatus,
} from 'expo-notifications'
import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'

export const EVENING_REMINDER_TYPE = 'pennywise-evening-entry-reminder'
export const DEFAULT_REMINDER_TIME = '20:30'

export interface EveningReminderSettings {
  enabled: boolean
  time: string
}

export type EveningReminderSaveResult =
  | { saved: false }
  | { saved: true; usingDefaultAndroidChannel: boolean }

const ANDROID_CHANNEL_ID = 'evening-entry-reminders'

interface AndroidChannelSelection {
  channelId?: string
  usingDefaultChannel: boolean
}

function settingsKey(userId: string) {
  return `pennywise.eveningReminder.${userId}`
}

function isValidTime(value: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value)
  return Boolean(match)
}

function isPermissionGranted(
  permissions: Notifications.NotificationPermissionsStatus,
) {
  return (
    permissions.granted ||
    permissions.ios?.status === IosAuthorizationStatus.PROVISIONAL
  )
}

export async function getEveningReminderSettings(
  userId: string,
): Promise<EveningReminderSettings> {
  const stored = await AsyncStorage.getItem(settingsKey(userId))
  if (!stored) return { enabled: false, time: DEFAULT_REMINDER_TIME }

  const parsed: unknown = JSON.parse(stored)
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !('enabled' in parsed) ||
    typeof parsed.enabled !== 'boolean' ||
    !('time' in parsed) ||
    typeof parsed.time !== 'string' ||
    !isValidTime(parsed.time)
  ) {
    throw new Error('The saved evening reminder settings are invalid.')
  }

  return { enabled: parsed.enabled, time: parsed.time }
}

async function ensureAndroidChannel(): Promise<AndroidChannelSelection> {
  if (Platform.OS !== 'android') {
    return { usingDefaultChannel: false }
  }

  try {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'Evening ledger reminder',
      importance: AndroidImportance.DEFAULT,
    })
    return { channelId: ANDROID_CHANNEL_ID, usingDefaultChannel: false }
  } catch (error) {
    console.warn(
      'Could not create the Android reminder channel; using the default notification channel.',
      error,
    )
    return { usingDefaultChannel: true }
  }
}

async function ensurePermission() {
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

  return { granted: isPermissionGranted(permissions), channel }
}

async function getScheduledReminderIds(userId: string) {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync()
  return scheduled
    .filter(
      (notification) =>
        notification.content.data?.type === EVENING_REMINDER_TYPE &&
        notification.content.data?.userId === userId,
    )
    .map((notification) => notification.identifier)
}

async function cancelScheduledReminder(userId: string) {
  const identifiers = await getScheduledReminderIds(userId)
  await Promise.all(
    identifiers.map((identifier) =>
      Notifications.cancelScheduledNotificationAsync(identifier),
    ),
  )
}

async function scheduleReminder(
  userId: string,
  time: string,
  androidChannelId?: string,
): Promise<void> {
  const [hour, minute] = time.split(':').map(Number)
  const previousIds = await getScheduledReminderIds(userId)
  const identifier = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'A little time for today’s entries?',
      body: 'Type an entry, say it, or scan a receipt. You can review everything before saving.',
      data: { type: EVENING_REMINDER_TYPE, userId },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      ...(androidChannelId ? { channelId: androidChannelId } : {}),
    },
  })

  try {
    await Promise.all(
      previousIds.map((previousId) =>
        Notifications.cancelScheduledNotificationAsync(previousId),
      ),
    )
  } catch (error) {
    await Notifications.cancelScheduledNotificationAsync(identifier)
    throw error
  }
}

export async function setEveningReminderSettings(
  userId: string,
  settings: EveningReminderSettings,
): Promise<EveningReminderSaveResult> {
  if (!isValidTime(settings.time)) {
    throw new Error('Choose a valid reminder time.')
  }
  if (Platform.OS === 'web') {
    throw new Error('Evening reminders are available in the Pennywise mobile app.')
  }
  let channel: AndroidChannelSelection = { usingDefaultChannel: false }
  if (settings.enabled) {
    const permission = await ensurePermission()
    if (!permission.granted) return { saved: false }
    channel = permission.channel
  }

  const previous = await getEveningReminderSettings(userId)
  const key = settingsKey(userId)
  await AsyncStorage.setItem(key, JSON.stringify(settings))

  try {
    if (settings.enabled) {
      await scheduleReminder(userId, settings.time, channel.channelId)
    } else {
      await cancelScheduledReminder(userId)
    }
  } catch (error) {
    await AsyncStorage.setItem(key, JSON.stringify(previous))
    throw error
  }

  return {
    saved: true,
    usingDefaultAndroidChannel: settings.enabled && channel.usingDefaultChannel,
  }
}

export async function syncEveningReminder(userId: string): Promise<void> {
  if (Platform.OS === 'web') return

  const settings = await getEveningReminderSettings(userId)
  if (!settings.enabled) {
    await cancelScheduledReminder(userId)
    return
  }

  const channel = await ensureAndroidChannel()
  const permissions = await Notifications.getPermissionsAsync()
  if (!isPermissionGranted(permissions)) {
    await cancelScheduledReminder(userId)
    return
  }

  const scheduled = await Notifications.getAllScheduledNotificationsAsync()
  const matchingReminder = scheduled.some((notification) => {
    const trigger = notification.trigger
    return (
      notification.content.data?.type === EVENING_REMINDER_TYPE &&
      notification.content.data?.userId === userId &&
      trigger !== null &&
      'type' in trigger &&
      trigger.type === Notifications.SchedulableTriggerInputTypes.DAILY &&
      trigger.hour === Number(settings.time.slice(0, 2)) &&
      trigger.minute === Number(settings.time.slice(3, 5))
    )
  })

  if (!matchingReminder) {
    await scheduleReminder(userId, settings.time, channel.channelId)
  }
}

export async function cancelEveningReminders(userId?: string): Promise<void> {
  if (Platform.OS === 'web') return

  const scheduled = await Notifications.getAllScheduledNotificationsAsync()
  const identifiers = scheduled
    .filter(
      (notification) =>
        notification.content.data?.type === EVENING_REMINDER_TYPE &&
        (userId === undefined || notification.content.data?.userId === userId),
    )
    .map((notification) => notification.identifier)

  await Promise.all(
    identifiers.map((identifier) =>
      Notifications.cancelScheduledNotificationAsync(identifier),
    ),
  )
}
