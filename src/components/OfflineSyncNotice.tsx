import { Pressable, View } from 'react-native'
import { useQuery, useQueryClient } from '@tanstack/react-query'

import type { OfflineSyncNotice as OfflineSyncNoticeData } from '@/offline/transactions'
import { colors, fonts, spacing } from '@/theme/native'

import { AppText } from './AppText'
import { StickyNote } from './StickyNote'

const NOTICE_QUERY_KEY = ['offlineSyncNotices']

export function OfflineSyncNotice() {
  const queryClient = useQueryClient()
  const { data: notices = [] } = useQuery<OfflineSyncNoticeData[]>({
    queryKey: NOTICE_QUERY_KEY,
    queryFn: async () => [],
    enabled: false,
    staleTime: Infinity,
    gcTime: Infinity,
  })

  const notice = notices[notices.length - 1]
  if (!notice) return null

  return (
    <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.sm, gap: spacing.xs }}>
      <StickyNote
        label={
          notice.kind === 'conflict'
            ? 'entry changed elsewhere'
            : 'offline change not synced'
        }
        tone="warn"
      >
        {notice.message}
        {notices.length > 1
          ? ` (${notices.length - 1} other change${notices.length === 2 ? '' : 's'} also need attention.)`
          : ''}
      </StickyNote>
      <Pressable
        onPress={() =>
          queryClient.setQueryData<OfflineSyncNoticeData[]>(
            NOTICE_QUERY_KEY,
            (current = []) => current.filter((item) => item.id !== notice.id),
          )
        }
        accessibilityRole="button"
        style={{ alignSelf: 'flex-end', paddingHorizontal: spacing.sm }}
      >
        <AppText
          variant="caption"
          style={{
            color: colors.burgundy,
            fontFamily: fonts.bodySemi,
            textDecorationLine: 'underline',
          }}
        >
          Dismiss
        </AppText>
      </Pressable>
    </View>
  )
}
