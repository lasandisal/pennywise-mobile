/**
 * Bottom tab navigator — the journal's section tabs.
 *
 * Five tabs: Today, Ledger, Charts, Activity and Settings. Each tab is a labelled
 * paper index tab; the active one is inked in burgundy with a small hand-drawn
 * underline. Auth gating is handled at root via Stack.Protected.
 */

import { Tabs } from 'expo-router'
import { StyleSheet, View, type ColorValue } from 'react-native'
import { colors, fonts } from '@/theme/native'
import { Icon, type IconName } from '@/components/Icons'

function TabIcon({
  name,
  color,
  focused,
}: {
  name: IconName
  color: ColorValue
  focused: boolean
}) {
  return (
    <View style={styles.iconWrap}>
      <Icon name={name} size={21} color={String(color)} strokeWidth={focused ? 1.9 : 1.6} />
      {focused ? <View style={styles.activeMark} /> : null}
    </View>
  )
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarStyle: {
          backgroundColor: colors.cream,
          borderTopWidth: 1,
          borderTopColor: colors.ruleStrong,
          borderStyle: 'dashed',
          height: 72,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarIconStyle: {
          marginBottom: 1,
        },
        tabBarLabelStyle: {
          fontFamily: fonts.bodySemi,
          fontSize: 9.5,
          letterSpacing: 0.7,
        },
        tabBarItemStyle: {
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
        },
        tabBarActiveTintColor: colors.burgundy,
        tabBarInactiveTintColor: colors.inkMuted,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Today',
          tabBarLabel: 'TODAY',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="book" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="transactions"
        options={{
          title: 'Ledger',
          tabBarLabel: 'LEDGER',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="receipt" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="charts"
        options={{
          title: 'Charts',
          tabBarLabel: 'CHARTS',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="pie" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="activity"
        options={{
          title: 'Activity',
          tabBarLabel: 'ACTIVITY',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="clock" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarLabel: 'SETTINGS',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="settings" color={color} focused={focused} />
          ),
        }}
      />
    </Tabs>
  )
}

const styles = StyleSheet.create({
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 24,
  },
  activeMark: {
    position: 'absolute',
    bottom: -3,
    width: 14,
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.burgundy,
    opacity: 0.7,
  },
})
