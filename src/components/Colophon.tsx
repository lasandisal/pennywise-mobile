/**
 * Colophon — the small print that closes a page.
 *
 * Copyright and a quiet contact link live at the bottom of Settings and the
 * auth pages, set in the same handwriting as the rest of the journal notes.
 */

import { Linking, Pressable, View } from 'react-native'
import { AppText } from './AppText'
import { colors, spacing } from '../theme/native'

const CONTACT_URL = 'https://lasandisalwathura.me'

export function Colophon({ showTagline = false }: { showTagline?: boolean }) {
  const year = new Date().getFullYear()

  return (
    <View style={{ alignItems: 'center', gap: 2 }}>
      {showTagline ? (
        <>
          <AppText variant="handSmall" tone="faint" align="center">
            Pennywise · a pocket money journal
          </AppText>
          <View
            style={{
              width: 60,
              height: 1,
              backgroundColor: colors.ruleStrong,
              opacity: 0.4,
            }}
          />
          <AppText variant="caption" tone="faint" align="center">
            version 1.0 · kept with care
          </AppText>
        </>
      ) : null}

      <AppText
        variant="caption"
        tone="faint"
        align="center"
        style={{ marginTop: showTagline ? spacing.xxs : 0 }}
      >
        © {year} Pennywise · all rights reserved
      </AppText>

      <Pressable
        onPress={() => {
          void Linking.openURL(CONTACT_URL).catch(() => undefined)
        }}
        accessibilityRole="link"
        accessibilityLabel="Contact the maker at lasandisalwathura.me"
        hitSlop={8}
        style={{ paddingVertical: 2 }}
      >
        <AppText
          variant="handSmall"
          tone="burgundy"
          style={{
            textDecorationLine: 'underline',
            textDecorationStyle: 'dashed',
          }}
        >
          lasandisalwathura.me
        </AppText>
      </Pressable>
    </View>
  )
}
