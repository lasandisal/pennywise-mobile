/**
 * Root layout — a single stack that wraps every route.
 *
 * Auth gating: logged-out users only see the (auth) group (login / register).
 * Once authenticated, they're redirected into the (tabs) group.
 */

import { Stack } from 'expo-router'
import { AuthProvider } from '@/context/AuthContext'
import { CurrencyProvider } from '@/context/CurrencyContext'

export default function RootLayout() {
  return (
    <AuthProvider>
      <CurrencyProvider>
        <Stack />
      </CurrencyProvider>
    </AuthProvider>
  )
}
