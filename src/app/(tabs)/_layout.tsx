/**
 * Bottom tab navigator — the main app's shell.
 *
 * Four tabs: Dashboard (home), Ledger (transactions), Activity, Settings.
 * Each tab is a stack so screens can push details without leaving the tab.
 */

import { Tabs } from 'expo-router'

export default function TabsLayout() {
  return (
    <Tabs>
      <Tabs.Screen name="(tabs)/index" options={{ title: 'Dashboard' }} />
      <Tabs.Screen
        name="(tabs)/transactions"
        options={{ title: 'Ledger' }}
      />
      <Tabs.Screen name="(tabs)/activity" options={{ title: 'Activity' }} />
      <Tabs.Screen name="(tabs)/settings" options={{ title: 'Settings' }} />
    </Tabs>
  )
}
