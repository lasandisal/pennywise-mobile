/**
 * QuickAddWidget — small Android home-screen shortcut for pinning a new entry.
 *
 * Uses only react-native-android-widget primitives (FlexWidget + TextWidget)
 * and opens `pennywise://new` directly via OPEN_URI without sharing app data.
 */

import React from 'react'
import { FlexWidget, TextWidget } from 'react-native-android-widget'

import { colors } from '@/theme/colors'

export function QuickAddWidget() {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: 'pennywise://new' }}
      accessibilityLabel="Pin an entry in Pennywise"
      style={{
        width: 'match_parent',
        height: 'match_parent',
        backgroundColor: colors.parchment,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.rose,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 14,
        paddingVertical: 10,
        flexGap: 10,
      }}
    >
      <FlexWidget
        style={{
          width: 34,
          height: 34,
          borderRadius: 17,
          backgroundColor: colors.roseTint,
          borderWidth: 1,
          borderColor: colors.rose,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <TextWidget
          text="+"
          style={{
            fontSize: 22,
            fontWeight: 'bold',
            color: colors.burgundy,
          }}
        />
      </FlexWidget>

      <FlexWidget
        style={{
          flexDirection: 'column',
          justifyContent: 'center',
        }}
      >
        <TextWidget
          text="Pin an entry"
          maxLines={1}
          truncate="END"
          style={{
            fontSize: 14,
            fontWeight: 'bold',
            color: colors.ink,
          }}
        />
        <TextWidget
          text="Pennywise"
          maxLines={1}
          style={{
            fontSize: 11,
            color: colors.inkMuted,
          }}
        />
      </FlexWidget>
    </FlexWidget>
  )
}
