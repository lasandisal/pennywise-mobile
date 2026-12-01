/**
 * Bottom tab navigator — the main app's shell.
 *
 * Four tabs: Dashboard (home), Ledger (transactions), Activity, Settings.
 * Each tab is a stack so screens can push details without leaving the tab.
 * Styled to match the web app's left sidebar navigation.
 */

import { Tabs } from 'expo-router'
import { Text } from 'react-native'
import { useRouter, usePathname } from 'expo-router'
import { useAuth } from '@/context/AuthContext'
import { colors, fonts } from '@/theme/native'

/** Signed-out screens that must not be bounced back to login. */
const AUTH_ROUTES = [
  '/login',
  '/register',
  '/verify-email',
  '/forgot-password',
  '/reset-password',
]

export default function TabsLayout() {
  const { user, initialising } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  const isAuthRoute = AUTH_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  )

  if (initialising) {
    return null
  }

  if (!user && !isAuthRoute) {
    router.replace('/login')
    return null
  }

  if (user && isAuthRoute) {
    router.replace('/')
    return null
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarStyle: {
          backgroundColor: colors.parchment,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          height: 60,
          paddingBottom: 8,
        },
        tabBarItemStyle: {
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
        },
        tabBarActiveTintColor: colors.rust,
        tabBarInactiveTintColor: colors.inkSoft,
      }}
    >
      <Tabs.Screen
        name="(tabs)/index"
        options={{
          title: 'Dashboard',
          tabBarLabel: 'Dashboard',
        }}
      />
      <Tabs.Screen
        name="(tabs)/transactions"
        options={{
          title: 'Ledger',
          tabBarLabel: 'Ledger',
        }}
      />
      <Tabs.Screen
        name="(tabs)/activity"
        options={{
          title: 'Activity',
          tabBarLabel: 'Activity',
        }}
      />
      <Tabs.Screen
        name="(tabs)/settings"
        options={{
          title: 'Settings',
          tabBarLabel: 'Settings',
        }}
      />
    </Tabs>
  )
}
