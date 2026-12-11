import { Alert, Pressable } from 'react-native'

import { useAuth } from '@/context/AuthContext'
import { spacing } from '@/theme/native'

import { AppText } from './AppText'

export function QueuedChangesRecovery({ visible }: { visible: boolean }) {
  const { discardQueuedChanges } = useAuth()
  if (!visible) return null

  return (
    <Pressable
      onPress={() =>
        Alert.alert(
          'Discard changes not sent to your account?',
          'These changes are saved only on this phone and have not reached your account. Discarding permanently removes them. Entries already saved to your account are not affected.',
          [
            { text: 'Keep my changes', style: 'cancel' },
            {
              text: 'Discard changes on this phone',
              style: 'destructive',
              onPress: () => void discardQueuedChanges(),
            },
          ],
        )
      }
      accessibilityRole="button"
      style={{ alignSelf: 'center', paddingVertical: spacing.xs }}
    >
      <AppText
        variant="handSmall"
        tone="burgundy"
        style={{ textDecorationLine: 'underline', textDecorationStyle: 'dashed' }}
      >
        discard changes saved only on this phone
      </AppText>
    </Pressable>
  )
}
