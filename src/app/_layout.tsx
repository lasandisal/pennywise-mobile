/**
 * Root layout — wraps providers and declaratively gates routes with Stack.Protected.
 *
 * Auth gating: logged-out users only see the (auth) group (login / register / etc.).
 * Once authenticated, they see the (tabs) group and modal screens.
 */

import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { Stack } from 'expo-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import { CurrencyProvider } from '@/context/CurrencyContext'
import { MonthProvider } from '@/context/MonthContext'
import { colors } from '@/theme/native'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
})

function RootNavigator() {
  const { user, initialising } = useAuth()

  return (
    <View style={styles.root}>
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

      {initialising ? (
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
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <CurrencyProvider>
            <MonthProvider>
              <RootNavigator />
            </MonthProvider>
          </CurrencyProvider>
        </AuthProvider>
      </QueryClientProvider>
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
