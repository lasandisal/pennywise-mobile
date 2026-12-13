/**
 * Root layout — loads the journal's three typefaces, then wraps providers and
 * declaratively gates routes with Stack.Protected.
 *
 * Auth gating: logged-out users only see the (auth) group (login / register /
 * etc.). Once authenticated, they see the (tabs) group and modal screens.
 */

import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native'
import { useEffect, useRef, useState } from 'react'
import { router, Stack, usePathname } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import * as Linking from 'expo-linking'
import * as Notifications from 'expo-notifications'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { useIsRestoring } from '@tanstack/react-query'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { useFonts } from 'expo-font'
import { PlayfairDisplay_600SemiBold } from '@expo-google-fonts/playfair-display/600SemiBold'
import { PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display/700Bold'
import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular'
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium'
import { DMSans_600SemiBold } from '@expo-google-fonts/dm-sans/600SemiBold'
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold'
import { Caveat_400Regular } from '@expo-google-fonts/caveat/400Regular'
import { Caveat_600SemiBold } from '@expo-google-fonts/caveat/600SemiBold'

import { AuthProvider, useAuth } from '@/context/AuthContext'
import { AppLockProvider, useAppLock } from '@/context/AppLockContext'
import { CurrencyProvider } from '@/context/CurrencyContext'
import { MonthProvider } from '@/context/MonthContext'
import { colors, fonts, spacing } from '@/theme/native'
import { OfflineBanner } from '@/components/OfflineBanner'
import { OfflineSyncNotice } from '@/components/OfflineSyncNotice'
import { BudgetAlertBridge } from '@/components/BudgetAlertBridge'
import { AppLockScreen } from '@/components/AppLockScreen'
import { ConnectionStatusProvider, useConnectionStatus } from '@/hooks/useConnectionStatus'
import { CoffeeRing } from '@/components/PaperTexture'
import {
  persistOptions,
  queryClient,
  resumeOfflineMutations,
} from '@/offline/queryClient'
import { EVENING_REMINDER_TYPE } from '@/utils/eveningReminder'
import { BUDGET_ALERT_TYPE } from '@/utils/budgetAlerts'

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  })
}

type PendingNotification = {
  type: 'new' | 'budgets'
  userId: string
}

function RootNavigator() {
  const { user, initialising } = useAuth()
  const { checking: lockChecking, locked } = useAppLock()
  const isRestoringCache = useIsRestoring()
  const pathname = usePathname()
  const { isOnline, justReconnected, isBannerVisible } = useConnectionStatus()
  const handledNotificationRef = useRef<string | null>(null)
  const [pendingNotification, setPendingNotification] =
    useState<PendingNotification | null>(null)
  const [pendingQuickAdd, setPendingQuickAdd] = useState(false)

  // Capture a tapped notification as soon as the navigator exists. The response
  // is kept pending until the saved session is restored and the ledger seal is
  // open; navigating straight from the response can land behind the lock modal
  // or be lost while auth is still loading.
  useEffect(() => {
    if (Platform.OS === 'web') return

    let active = true
    const handleResponse = (response: Notifications.NotificationResponse) => {
      const notification = response.notification
      const data = notification.request.content.data
      const type = data?.type
      const userId = typeof data?.userId === 'string' ? data.userId : null

      if (
        (type !== EVENING_REMINDER_TYPE && type !== BUDGET_ALERT_TYPE) ||
        !userId ||
        handledNotificationRef.current === notification.request.identifier
      ) {
        return
      }

      handledNotificationRef.current = notification.request.identifier
      setPendingNotification({
        type: type === BUDGET_ALERT_TYPE ? 'budgets' : 'new',
        userId,
      })
      void Notifications.clearLastNotificationResponseAsync().catch((error: unknown) =>
        console.error('Could not clear the handled notification.', error),
      )
    }

    const subscription =
      Notifications.addNotificationResponseReceivedListener(handleResponse)

    // A cold start may already hold the tap response. Read it after the first
    // paint so the native module and the navigator are ready.
    const timer = setTimeout(() => {
      try {
        const response = Notifications.getLastNotificationResponse()
        if (active && response) handleResponse(response)
      } catch (error) {
        console.error('Could not read the opened notification.', error)
      }
    }, 0)

    return () => {
      active = false
      clearTimeout(timer)
      subscription.remove()
    }
  }, [])

  useEffect(() => {
    if (!pendingNotification) return
    if (initialising || isRestoringCache || !user || lockChecking || locked) return

    // Wait a moment after the seal opens so the full-screen lock modal can
    // dismiss before the entry page is pushed.
    const timer = setTimeout(() => {
      const target = pendingNotification
      setPendingNotification(null)

      if (target.userId !== user.id) return

      if (target.type === 'budgets') {
        if (pathname !== '/budgets') router.push('/budgets')
        return
      }

      if (pathname !== '/new') {
        router.push({
          pathname: '/new',
          params: { mode: 'manual' },
        })
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [
    initialising,
    isRestoringCache,
    locked,
    lockChecking,
    pathname,
    pendingNotification,
    user,
  ])

  // The Android home-screen widget asks for a fresh entry by opening
  // `pennywise://new?source=widget`. Expo Router can lose that initial URL while
  // a saved session is still being restored, so keep it pending and replay it
  // after sign-in and after the ledger seal has been opened.
  useEffect(() => {
    if (Platform.OS !== 'android') return

    let active = true
    const handleUrl = (url: string | null) => {
      if (!active || !url) return

      const parsed = Linking.parse(url)
      if (parsed.queryParams?.source !== 'widget') return
      setPendingQuickAdd(true)
    }

    void Linking.getInitialURL()
      .then(handleUrl)
      .catch((error: unknown) =>
        console.error('Could not read the opening link.', error),
      )

    const subscription = Linking.addEventListener('url', ({ url }) => handleUrl(url))
    return () => {
      active = false
      subscription.remove()
    }
  }, [])

  useEffect(() => {
    if (!pendingQuickAdd) return
    if (initialising || !user || lockChecking || locked) return

    // Give Expo Router a moment to handle the warm-start deep link first. If the
    // route is still not the entry form, this replay is the cold-start fallback.
    const timer = setTimeout(() => {
      setPendingQuickAdd(false)
      if (pathname !== '/new') router.push('/new')
    }, 300)

    return () => clearTimeout(timer)
  }, [initialising, locked, lockChecking, pathname, pendingQuickAdd, user])

  useEffect(() => {
    if (!justReconnected) return

    const hasPendingTransactionWrites = queryClient
      .getMutationCache()
      .getAll()
      .some(
        (mutation) =>
          mutation.options.mutationKey?.[0] === 'transactions' &&
          mutation.state.status === 'pending',
      )

    void queryClient.invalidateQueries({ queryKey: ['investments'] })
    if (!hasPendingTransactionWrites) {
      void Promise.all([
        queryClient.invalidateQueries({ queryKey: ['transactions'] }),
        queryClient.invalidateQueries({ queryKey: ['activity'] }),
      ])
    }
  }, [justReconnected])

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      {isBannerVisible ? (
        <OfflineBanner mode={isOnline ? 'online' : 'offline'} />
      ) : null}
      <OfflineSyncNotice />
      <BudgetAlertBridge />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.parchment } }}>
        <Stack.Protected guard={!!user}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="vault" />
          <Stack.Screen name="budgets" />
          <Stack.Screen name="letter" />
          <Stack.Screen
            name="new"
            options={{
              presentation: 'modal',
              headerShown: true,
              title: 'Pin a new entry',
              headerStyle: { backgroundColor: colors.parchment },
              headerTintColor: colors.burgundy,
              headerShadowVisible: false,
              headerTitleStyle: {
                fontFamily: fonts.displaySemi,
                fontSize: 18,
                color: colors.ink,
              },
            }}
          />
        </Stack.Protected>

        <Stack.Protected guard={!user}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>

      {initialising || isRestoringCache || (!!user && lockChecking) ? (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingMark}>
            <CoffeeRing size={76} opacity={0.22} />
            <ActivityIndicator size="small" color={colors.burgundy} />
          </View>
          <Text style={styles.loadingText}>opening your ledger…</Text>
        </View>
      ) : null}

      <AppLockScreen />
    </View>
  )
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
    Caveat_400Regular,
    Caveat_600SemiBold,
  })

  if (!fontsLoaded && !fontError) {
    return (
      <View style={styles.splash}>
        <StatusBar style="dark" />
        <View style={styles.loadingMark}>
          <CoffeeRing size={76} opacity={0.22} />
          <ActivityIndicator size="small" color={colors.burgundy} />
        </View>
        <Text style={styles.loadingText}>opening your ledger…</Text>
      </View>
    )
  }

  return (
    <SafeAreaProvider>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={persistOptions}
        onSuccess={resumeOfflineMutations}
      >
        <AuthProvider>
          <AppLockProvider>
            <CurrencyProvider>
              <MonthProvider>
                <ConnectionStatusProvider>
                  <RootNavigator />
                </ConnectionStatusProvider>
              </MonthProvider>
            </CurrencyProvider>
          </AppLockProvider>
        </AuthProvider>
      </PersistQueryClientProvider>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.parchment,
  },
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    backgroundColor: colors.parchment,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.parchment,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  loadingMark: {
    width: 76,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontFamily: fonts.handBold,
    fontSize: 19,
    color: colors.inkMuted,
  },
})
