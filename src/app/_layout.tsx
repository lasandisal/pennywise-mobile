/**
 * Root layout — wraps providers and declaratively gates routes with Stack.Protected.
 *
 * Auth gating: logged-out users only see the (auth) group (login / register / etc.).
 * Once authenticated, they see the (tabs) group and modal screens.
 */

import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { useEffect } from 'react'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import {
  PersistQueryClientProvider,
} from '@tanstack/react-query-persist-client'
import { useIsRestoring } from '@tanstack/react-query'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import { CurrencyProvider } from '@/context/CurrencyContext'
import { MonthProvider } from '@/context/MonthContext'
import { colors } from '@/theme/native'
import { OfflineBanner } from '@/components/OfflineBanner'
import { ConnectionStatusProvider, useConnectionStatus } from '@/hooks/useConnectionStatus'
import {
  persistOptions,
  queryClient,
  resumeOfflineMutations,
} from '@/offline/queryClient'

function RootNavigator() {
  const { user, initialising } = useAuth()
  const isRestoringCache = useIsRestoring()
  const { isOnline, justReconnected, isBannerVisible } = useConnectionStatus()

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
      <StatusBar style={isOnline && !justReconnected ? 'dark' : 'light'} />
      {isBannerVisible ? (
        <OfflineBanner mode={isOnline ? 'online' : 'offline'} />
      ) : null}
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!!user}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="vault" />
          <Stack.Screen
            name="new"
            options={{
              presentation: 'modal',
              headerShown: true,
              title: 'Pin a new entry',
              headerStyle: { backgroundColor: colors.parchment },
              headerTintColor: colors.ink,
              headerShadowVisible: false,
            }}
          />
        </Stack.Protected>

        <Stack.Protected guard={!user}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>

      {initialising || isRestoringCache ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={colors.rust} />
        </View>
      ) : null}
    </View>
  )
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={persistOptions}
        onSuccess={resumeOfflineMutations}
      >
        <AuthProvider>
          <CurrencyProvider>
            <MonthProvider>
              <ConnectionStatusProvider>
                <RootNavigator />
              </ConnectionStatusProvider>
            </MonthProvider>
          </CurrencyProvider>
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
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.parchment,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
