'use no memo';

/**
 * QuickAddWidget — a small vintage page on the Android home screen.
 *
 * The whole card is one tap target. It opens `pennywise://new?source=widget`,
 * which the root navigator replays after sign-in and after the ledger seal is
 * opened, so a cold start still lands on the entry form.
 */

import React from 'react'
import { FlexWidget, TextWidget } from 'react-native-android-widget'

import { colors } from '@/theme/colors'

const QUICK_ADD_URL = 'pennywise://new?source=widget'

export function QuickAddWidget() {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: QUICK_ADD_URL }}
      accessibilityLabel="Pin an entry in Pennywise"
      style={{
        width: 'match_parent',
        height: 'match_parent',
        backgroundColor: colors.cream,
        backgroundGradient: {
          from: colors.cream,
          to: colors.roseTint,
          orientation: 'TL_BR',
        },
        borderRadius: 18,
        borderWidth: 1,
        borderColor: colors.rose,
        padding: 12,
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <FlexWidget
        style={{
          width: 'match_parent',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <TextWidget
          text="PENNYWISE"
          allowFontScaling={false}
          maxLines={1}
          style={{
            fontSize: 8,
            letterSpacing: 1.8,
            fontWeight: 'bold',
            color: colors.burgundy,
          }}
        />
        <TextWidget
          text="DAILY LEDGER"
          allowFontScaling={false}
          maxLines={1}
          style={{
            fontSize: 7,
            letterSpacing: 1,
            color: colors.coffee,
          }}
        />
      </FlexWidget>

      <FlexWidget
        style={{
          width: 'match_parent',
          flexDirection: 'row',
          alignItems: 'center',
          flexGap: 11,
        }}
      >
        <FlexWidget
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: colors.burgundy,
            borderWidth: 2,
            borderColor: colors.cream,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <TextWidget
            text="+"
            allowFontScaling={false}
            style={{
              fontSize: 27,
              lineHeight: 29,
              fontFamily: 'serif',
              fontWeight: 'bold',
              color: colors.cream,
            }}
          />
        </FlexWidget>

        <FlexWidget
          style={{
            flex: 1,
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <TextWidget
            text="Pin an entry"
            allowFontScaling={false}
            maxLines={1}
            truncate="END"
            style={{
              fontSize: 17,
              fontFamily: 'serif',
              fontWeight: 'bold',
              color: colors.ink,
            }}
          />
          <TextWidget
            text="Open a fresh page"
            allowFontScaling={false}
            maxLines={1}
            style={{
              fontSize: 10,
              color: colors.inkMuted,
            }}
          />
        </FlexWidget>
      </FlexWidget>

      <FlexWidget
        style={{
          width: 'match_parent',
          borderTopWidth: 1,
          borderTopColor: colors.rule,
          paddingTop: 7,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <TextWidget
          text="a small note, kept safely"
          allowFontScaling={false}
          maxLines={1}
          style={{
            fontSize: 8,
            fontFamily: 'serif',
            fontStyle: 'italic',
            color: colors.coffee,
          }}
        />
        <TextWidget
          text="›"
          allowFontScaling={false}
          style={{
            fontSize: 16,
            color: colors.burgundy,
          }}
        />
      </FlexWidget>
    </FlexWidget>
  )
}
