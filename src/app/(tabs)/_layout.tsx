/**
 * Bottom tab navigator — the main app's shell.
 *
 * Five tabs: Today (Dashboard), Ledger (Transactions), Charts (Scrapbook),
 * Activity, and Settings. Auth gating is handled at root via Stack.Protected.
 */

import { Tabs } from 'expo-router'
import { StyleSheet, View, type ColorValue } from 'react-native'
import { colors, fonts } from '@/theme/native'

function DashboardIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
  return (
    <View style={iconStyles.grid}>
      <View style={iconStyles.gridRow}>
        <View style={[iconStyles.gridCell, { borderColor: color, backgroundColor: focused ? color : 'transparent' }]} />
        <View style={[iconStyles.gridCell, { borderColor: color }]} />
      </View>
      <View style={iconStyles.gridRow}>
        <View style={[iconStyles.gridCell, { borderColor: color }]} />
        <View style={[iconStyles.gridCell, { borderColor: color, backgroundColor: focused ? color : 'transparent' }]} />
      </View>
    </View>
  )
}

function LedgerIcon({ color }: { color: ColorValue }) {
  return (
    <View style={iconStyles.ledger}>
      <View style={[iconStyles.line, { backgroundColor: color, width: 20 }]} />
      <View style={[iconStyles.line, { backgroundColor: color, width: 20 }]} />
      <View style={[iconStyles.line, { backgroundColor: color, width: 14 }]} />
    </View>
  )
}

function ChartsIcon({ color }: { color: ColorValue }) {
  return (
    <View style={iconStyles.bars}>
      <View style={[iconStyles.bar, { backgroundColor: color, height: 9 }]} />
      <View style={[iconStyles.bar, { backgroundColor: color, height: 17 }]} />
      <View style={[iconStyles.bar, { backgroundColor: color, height: 13 }]} />
    </View>
  )
}

function ActivityIcon({ color }: { color: ColorValue }) {
  return (
    <View style={[iconStyles.clock, { borderColor: color }]}>
      <View style={[iconStyles.clockHandVertical, { backgroundColor: color }]} />
      <View style={[iconStyles.clockHandHorizontal, { backgroundColor: color }]} />
    </View>
  )
}

function SettingsIcon({ color }: { color: ColorValue }) {
  return (
    <View style={iconStyles.sliders}>
      <View style={iconStyles.sliderRow}>
        <View style={[iconStyles.sliderTrack, { backgroundColor: color }]} />
        <View style={[iconStyles.sliderKnob, { backgroundColor: color, left: 4 }]} />
      </View>
      <View style={iconStyles.sliderRow}>
        <View style={[iconStyles.sliderTrack, { backgroundColor: color }]} />
        <View style={[iconStyles.sliderKnob, { backgroundColor: color, right: 4 }]} />
      </View>
      <View style={iconStyles.sliderRow}>
        <View style={[iconStyles.sliderTrack, { backgroundColor: color }]} />
        <View style={[iconStyles.sliderKnob, { backgroundColor: color, left: 8 }]} />
      </View>
    </View>
  )
}

const iconStyles = StyleSheet.create({
  grid: {
    width: 22,
    height: 22,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 3,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 3,
  },
  gridCell: {
    width: 8,
    height: 8,
    borderWidth: 2,
    borderRadius: 2,
  },
  ledger: {
    width: 22,
    height: 22,
    justifyContent: 'center',
    alignItems: 'flex-start',
    gap: 4,
  },
  line: {
    height: 2.5,
    borderRadius: 1.5,
  },
  bars: {
    width: 22,
    height: 22,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 3,
    paddingBottom: 2,
  },
  bar: {
    width: 4.5,
    borderRadius: 1.5,
  },
  clock: {
    width: 21,
    height: 21,
    borderRadius: 10.5,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockHandVertical: {
    position: 'absolute',
    width: 2,
    height: 6,
    top: 4,
    borderRadius: 1,
  },
  clockHandHorizontal: {
    position: 'absolute',
    width: 5,
    height: 2,
    left: 9,
    top: 8.5,
    borderRadius: 1,
  },
  sliders: {
    width: 22,
    height: 22,
    justifyContent: 'center',
    gap: 4,
  },
  sliderRow: {
    height: 4,
    justifyContent: 'center',
  },
  sliderTrack: {
    width: 20,
    height: 2,
    borderRadius: 1,
  },
  sliderKnob: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
  },
})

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
          height: 68,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarIconStyle: {
          marginBottom: 2,
        },
        tabBarLabelStyle: {
          fontFamily: fonts.systemHand,
          fontSize: 12,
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
        name="index"
        options={{
          title: 'Today',
          tabBarLabel: 'Today',
          tabBarIcon: ({ color, focused }) => (
            <DashboardIcon color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="transactions"
        options={{
          title: 'Ledger',
          tabBarLabel: 'Ledger',
          tabBarIcon: ({ color }) => <LedgerIcon color={color} />,
        }}
      />
      <Tabs.Screen
        name="charts"
        options={{
          title: 'Charts',
          tabBarLabel: 'Charts',
          tabBarIcon: ({ color }) => <ChartsIcon color={color} />,
        }}
      />
      <Tabs.Screen
        name="activity"
        options={{
          title: 'Activity',
          tabBarLabel: 'Activity',
          tabBarIcon: ({ color }) => <ActivityIcon color={color} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarLabel: 'Settings',
          tabBarIcon: ({ color }) => <SettingsIcon color={color} />,
        }}
      />
    </Tabs>
  )
}
