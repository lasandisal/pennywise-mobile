/**
 * Root layout — loads the journal's three typefaces, then wraps providers and
 * declaratively gates routes with Stack.Protected.
 *
 * Auth gating: logged-out users only see the (auth) group (login / register /
 * etc.). Once authenticated, they see the (tabs) group and modal screens.
 */

import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native'
import { useEffect, useRef } from 'react'
import { router, Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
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

function RootNavigator() {
  const { user, initialising } = useAuth()
  const { checking: lockChecking } = useAppLock()
  const isRestoringCache = useIsRestoring()
  const { isOnline, justReconnected, isBannerVisible } = useConnectionStatus()
  const handledNotificationRef = useRef<string | null>(null)

  useEffect(() => {
    if (Platform.OS === 'web' || initialising || isRestoringCache) return

    let active = true
    const handleResponse = (response: Notifications.NotificationResponse) => {
      const notification = response.notification
      const data = notification.request.content.data
      const type = data?.type

      if (
        (type !== EVENING_REMINDER_TYPE && type !== BUDGET_ALERT_TYPE) ||
        handledNotificationRef.current === notification.request.identifier
      ) {
        return
      }

      handledNotificationRef.current = notification.request.identifier
      if (user && data?.userId === user.id) {
        if (type === BUDGET_ALERT_TYPE) {
          router.push('/budgets')
        } else {
          router.push({
            pathname: '/new',
            params: { mode: 'manual' },
          })
        }
      }
      void Notifications.clearLastNotificationResponseAsync().catch((error: unknown) =>
        console.error('Could not clear the handled notification.', error),
      )
    }

    const subscription =
      Notifications.addNotificationResponseReceivedListener(handleResponse)
    void Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (active && response) handleResponse(response)
      })
      .catch((error: unknown) =>
        console.error('Could not read the opened notification.', error),
      )

    return () => {
      active = false
      subscription.remove()
    }
  }, [initialising, isRestoringCache, user])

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
