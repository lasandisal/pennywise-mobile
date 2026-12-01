
/**
 * Root layout — a single stack that wraps every route.
 *
 * Auth gating: logged-out users only see the (auth) group (login / register).
 * Once authenticated, they're redirected into the (tabs) group.
 */

import { useEffect } from 'react'
import { Stack, useRouter, usePathname } from 'expo-router'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import { CurrencyProvider } from '@/context/CurrencyContext'

/** Signed-out screens that must not be bounced back to login. */
const AUTH_ROUTES = [
  '/login',
  '/register',
  '/verify-email',
  '/forgot-password',
  '/reset-password',
]

function RootNavigator() {
  const { user, initialising } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  const isAuthRoute = AUTH_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  )

  useEffect(() => {
    if (initialising) return

    if (!user && !isAuthRoute) {
      router.replace('/login')
    } else if (user && isAuthRoute) {
      router.replace('/')
    }
  }, [user, initialising, isAuthRoute, router])

  if (initialising) {
    return null
  }

  if (!user && !isAuthRoute) {
    return null
  }

  if (user && isAuthRoute) {
    return null
  }

  // return <Stack />
  return <Stack screenOptions={{ headerShown: false }} />
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <CurrencyProvider>
        <RootNavigator />
      </CurrencyProvider>
    </AuthProvider>
  )
}
