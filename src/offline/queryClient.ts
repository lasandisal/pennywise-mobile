import AsyncStorage from '@react-native-async-storage/async-storage'
import NetInfo from '@react-native-community/netinfo'
import {
  QueryClient,
  onlineManager,
  type Mutation,
  type Query,
} from '@tanstack/react-query'
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'

import { ApiError, api } from '@/api/client'
import { monthBounds, toIsoDayEnd, toIsoDayStart } from '@/utils/formatDate'
import { registerTransactionMutationDefaults } from '@/offline/transactions'

const CACHE_VERSION = 'pennywise-offline-v1'
export const CACHE_STORAGE_KEY = 'pennywise-react-query-cache'
const CACHE_MAX_AGE = Infinity
let networkAvailable = true
let sessionAvailable = false

onlineManager.setOnline(false)

onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => {
    networkAvailable =
      state.isConnected !== false && state.isInternetReachable !== false
    setOnline(networkAvailable && sessionAvailable)
  }),
)

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: CACHE_MAX_AGE,
      networkMode: 'online',
      retry: (failureCount, error) =>
        error instanceof ApiError && error.isNetworkError
          ? true
          : failureCount < 2,
      refetchOnWindowFocus: false,
    },
    mutations: {
      gcTime: CACHE_MAX_AGE,
    },
  },
})

registerTransactionMutationDefaults(queryClient)

export const queryPersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: CACHE_STORAGE_KEY,
})

function isPersistableQuery(query: Query) {
  const rootKey = query.queryKey[0]
  return (
    (rootKey === 'transactions' ||
      rootKey === 'investments' ||
      rootKey === 'activity' ||
      rootKey === 'offlineSyncNotices') &&
    query.state.status === 'success'
  )
}

function isPausedMutation(mutation: Mutation) {
  return (
    mutation.state.isPaused &&
    mutation.options.mutationKey?.[0] === 'transactions'
  )
}

export const persistOptions = {
  persister: queryPersister,
  maxAge: CACHE_MAX_AGE,
  buster: CACHE_VERSION,
  dehydrateOptions: {
    shouldDehydrateQuery: isPersistableQuery,
    shouldDehydrateMutation: isPausedMutation,
  },
}

export async function clearOfflineData() {
  setOfflineQueueSessionActive(false)
  await queryPersister.removeClient()
  queryClient.clear()
}

export function setOfflineQueueSessionActive(active: boolean) {
  sessionAvailable = active
  onlineManager.setOnline(networkAvailable && sessionAvailable)
}

export function getPendingTransactionWriteState() {
  const pendingWrites = queryClient
    .getMutationCache()
    .getAll()
    .filter(
      (mutation) =>
        mutation.options.mutationKey?.[0] === 'transactions' &&
        mutation.state.status === 'pending',
    )
  return {
    count: pendingWrites.length,
    isSending: pendingWrites.some((mutation) => !mutation.state.isPaused),
    unresolvedFailures:
      queryClient.getQueryData<unknown[]>(['offlineSyncNotices'])?.length ?? 0,
  }
}

export async function resumeOfflineMutations() {
  if (sessionAvailable && networkAvailable) {
    await queryClient.resumePausedMutations()
  }
}

export async function prefetchRecentOfflineData() {
  const now = new Date()
  const monthQueries = Array.from({ length: 3 }, (_, offset) => {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1)
    const year = date.getFullYear()
    const month = date.getMonth() + 1
    const bounds = monthBounds(year, month)
    return queryClient.prefetchQuery({
      queryKey: ['transactions', 'month', year, month],
      queryFn: () =>
        api.transactions({
          from: toIsoDayStart(bounds.from),
          to: toIsoDayEnd(bounds.to),
          limit: 100,
        }),
    })
  })

  await Promise.allSettled([
    ...monthQueries,
    queryClient.prefetchInfiniteQuery({
      queryKey: ['transactions', 'archived'],
      initialPageParam: 1,
      queryFn: ({ pageParam }) =>
        api.transactions({
          archived: true,
          page: pageParam,
          limit: 100,
        }),
      getNextPageParam: (lastPage) =>
        lastPage.pagination.page < lastPage.pagination.totalPages
          ? lastPage.pagination.page + 1
          : undefined,
    }),
    queryClient.prefetchQuery({
      queryKey: ['investments'],
      queryFn: () => api.investments(),
    }),
    queryClient.prefetchQuery({
      queryKey: ['activity'],
      queryFn: () => api.activity({ page: 1, limit: 50 }),
    }),
  ])
}
