/**
 * Root layout — a single stack that wraps every route.
 *
 * Auth gating: logged-out users only see the (auth) group (login / register).
 * Once authenticated, they're redirected into the (tabs) group. The check happens
 * here so every route is protected without repeating logic on each screen.
 *
 * Route group prefixes are stripped by Expo Router, so (auth)/login is `/login`
 * and (tabs)/index is `/`.
 */

import { useEffect } from 'react'
import { Stack } from 'expo-router'
import { useRouter, usePathname } from 'expo-router'
import { useAuth } from '@/context/AuthContext'

const AUTH_ROUTES = ['/login', '/register']

export default function RootLayout() {
  const { user, initialising } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  // While we're still restoring the session, render nothing — the splash screen
  // handles the visual. Once we know whether there's a user, route accordingly.
  if (initialising) {
    return null
  }

  const isAuthRoute = AUTH_ROUTES.includes(pathname)

  // Not signed in: only auth routes are allowed; anything else goes to login.
  if (!user && !isAuthRoute) {
    router.replace('/login')
    return null
  }

  // Signed in: auth routes are off-limits; send them to the dashboard.
  if (user && isAuthRoute) {
    router.replace('/')
    return null
  }

  return <Stack />
}
