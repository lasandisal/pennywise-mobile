/**
 * Bottom tab navigator — the main app's shell.
 *
 * Four tabs: Dashboard (home), Ledger (transactions), Activity, Settings.
 * Each tab is a stack so screens can push details without leaving the tab.
 * Styled to match the web app's left sidebar navigation.
 */

import { Tabs } from 'expo-router'
import { Text } from 'react-native'
import { colors, fonts } from '@/theme/native'

const tabBarLabel = (label: string, focused: boolean) => (
  <Text
    style={{
      color: focused ? colors.rust : colors.inkSoft,
      fontSize: 13,
      fontFamily: fonts.systemHand,
      textAlign: 'center',
    }}
  >
    {label}
  </Text>
)

export default function TabsLayout() {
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
          tabBarLabel: ({ focused }: { focused: boolean }) =>
            tabBarLabel('Dashboard', focused),
        }}
      />
      <Tabs.Screen
        name="(tabs)/transactions"
        options={{
          title: 'Ledger',
          tabBarLabel: ({ focused }: { focused: boolean }) =>
            tabBarLabel('Ledger', focused),
        }}
      />
      <Tabs.Screen
        name="(tabs)/activity"
        options={{
          title: 'Activity',
          tabBarLabel: ({ focused }: { focused: boolean }) =>
            tabBarLabel('Activity', focused),
        }}
      />
      <Tabs.Screen
        name="(tabs)/settings"
        options={{
          title: 'Settings',
          tabBarLabel: ({ focused }: { focused: boolean }) =>
            tabBarLabel('Settings', focused),
        }}
      />
    </Tabs>
  )
}
