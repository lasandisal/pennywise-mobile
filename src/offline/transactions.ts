import {
  QueryClient,
  type InfiniteData,
} from '@tanstack/react-query'

import { ApiError, api } from '@/api/client'
import type {
  CreateTransactionInput,
  Pagination,
  Transaction,
  UpdateTransactionInput,
} from '@/types'

export interface QueuedCreateVariables {
  input: CreateTransactionInput
  clientId: string
  queued?: boolean
  duplicateCheck: {
    dayStart: string
    dayEnd: string
    allowDuplicate: boolean
  }
}

export interface QueuedUpdateVariables {
  id: string
  clientId?: string
  input: UpdateTransactionInput
  queued?: boolean
}

export interface QueuedDeleteVariables {
  id: string
  clientId?: string
  previous: Transaction
  queued?: boolean
}

export interface QueuedRestoreVariables {
  id: string
  clientId?: string
  previous: Transaction
  fromUndo: boolean
  queued?: boolean
}

interface TransactionPage {
  items: Transaction[]
  pagination?: Pagination
}

export interface OfflineSyncNotice {
  id: string
  kind: 'conflict' | 'rejected'
  message: string
}

type TransactionData = TransactionPage | InfiniteData<TransactionPage>

function isInfiniteData(data: TransactionData): data is InfiniteData<TransactionPage> {
  return 'pages' in data && Array.isArray(data.pages)
}

function mapData(
  data: TransactionData,
  mapItems: (items: Transaction[]) => Transaction[],
): TransactionData {
  if (isInfiniteData(data)) {
    return {
      ...data,
      pages: data.pages.map((page) => ({
        ...page,
        items: mapItems(page.items),
      })),
    }
  }

  return { ...data, items: mapItems(data.items) }
}

function matchesQueryMonth(queryKey: readonly unknown[], transaction: Transaction) {
  if (queryKey[1] !== 'month') return true
  const date = new Date(transaction.date)
  return date.getFullYear() === queryKey[2] && date.getMonth() + 1 === queryKey[3]
}

function updateTransactionCaches(
  queryClient: QueryClient,
  transform: (data: TransactionData, queryKey: readonly unknown[]) => TransactionData,
) {
  for (const [queryKey, data] of queryClient.getQueriesData<TransactionData>({
    queryKey: ['transactions'],
  })) {
    if (!data || queryKey[1] === 'archived') continue
    queryClient.setQueryData(queryKey, transform(data, queryKey))
  }
}

function addTransaction(
  queryClient: QueryClient,
  transaction: Transaction,
) {
  updateTransactionCaches(queryClient, (data, queryKey) => {
    if (!matchesQueryMonth(queryKey, transaction)) return data
    return mapData(data, (items) => {
      const withoutDuplicate = items.filter(
        (item) =>
          item._id !== transaction._id &&
          (!transaction.clientId || item.clientId !== transaction.clientId),
      )
      return [transaction, ...withoutDuplicate]
    })
  })
}

function replaceTransaction(
  queryClient: QueryClient,
  id: string,
  transaction: Transaction,
  clientId?: string,
) {
  updateTransactionCaches(queryClient, (data, queryKey) => {
    const items = isInfiniteData(data)
      ? data.pages.flatMap((page) => page.items)
      : data.items
    const containsTransaction = items.some(
      (item) =>
        item._id === id ||
        (clientId && item.clientId === clientId) ||
        (transaction.clientId && item.clientId === transaction.clientId),
    )
    if (!matchesQueryMonth(queryKey, transaction) && !containsTransaction) {
      return data
    }

    return mapData(data, (cachedItems) => {
      let found = false
      const replaced = cachedItems.flatMap((item) => {
        if (
          item._id !== id &&
          (!clientId || item.clientId !== clientId) &&
          (!transaction.clientId || item.clientId !== transaction.clientId)
        ) {
          return [item]
        }
        found = true
        return matchesQueryMonth(queryKey, transaction)
          ? [{ ...transaction, clientId: transaction.clientId ?? item.clientId }]
          : []
      })
      return found || !matchesQueryMonth(queryKey, transaction)
        ? replaced
        : [transaction, ...replaced]
    })
  })
}

function removeTransaction(queryClient: QueryClient, id: string, clientId?: string) {
  updateTransactionCaches(queryClient, (data) =>
    mapData(data, (items) =>
      items.filter(
        (item) => item._id !== id && (!clientId || item.clientId !== clientId),
      ),
    ),
  )
}

function isSameTransaction(
  item: Transaction,
  id: string,
  clientId?: string,
) {
  return item._id === id || (!!clientId && item.clientId === clientId)
}

function adjustPagination(
  pagination: Pagination | undefined,
  amount: number,
): Pagination | undefined {
  if (!pagination) return pagination
  const total = Math.max(0, pagination.total + amount)
  return {
    ...pagination,
    total,
    totalPages: Math.ceil(total / pagination.limit),
  }
}

function addArchivedTransaction(
  queryClient: QueryClient,
  transaction: Transaction,
) {
  const queries = queryClient.getQueriesData<InfiniteData<TransactionPage>>({
    queryKey: ['transactions', 'archived'],
  })
  let updatedCache = false

  for (const [queryKey, data] of queries) {
    if (!data) continue
    updatedCache = true
    const alreadyArchived = data.pages.some((page) =>
      page.items.some((item) =>
        isSameTransaction(item, transaction._id, transaction.clientId),
      ),
    )
    if (alreadyArchived) continue

    const pages = data.pages.map((page, index) => ({
      ...page,
      items: index === 0 ? [transaction, ...page.items] : page.items,
      pagination: adjustPagination(page.pagination, 1),
    }))
    queryClient.setQueryData(queryKey, {
      ...data,
      pages,
    })
  }

  if (!updatedCache) {
    queryClient.setQueryData<InfiniteData<TransactionPage>>(
      ['transactions', 'archived'],
      {
        pages: [
          {
            items: [transaction],
            pagination: { page: 1, limit: 100, total: 1, totalPages: 1 },
          },
        ],
        pageParams: [1],
      },
    )
  }
}

function removeArchivedTransaction(
  queryClient: QueryClient,
  id: string,
  clientId?: string,
) {
  for (const [queryKey, data] of queryClient.getQueriesData<
    InfiniteData<TransactionPage>
  >({ queryKey: ['transactions', 'archived'] })) {
    if (!data) continue
    const exists = data.pages.some((page) =>
      page.items.some((item) => isSameTransaction(item, id, clientId)),
    )
    if (!exists) continue

    queryClient.setQueryData(queryKey, {
      ...data,
      pages: data.pages.map((page) => ({
        ...page,
        items: page.items.filter(
          (item) => !isSameTransaction(item, id, clientId),
        ),
        pagination: adjustPagination(page.pagination, -1),
      })),
    })
  }
}

function findCachedTransaction(
  queryClient: QueryClient,
  id: string,
  clientId?: string,
): Transaction | undefined {
  for (const [, data] of queryClient.getQueriesData<TransactionData>({
    queryKey: ['transactions'],
  })) {
    if (!data) continue
    const pages = isInfiniteData(data) ? data.pages : [data]
    for (const page of pages) {
      const match = page.items.find(
        (item) => item._id === id || (clientId && item.clientId === clientId),
      )
      if (match) return match
    }
  }
  return undefined
}

function getServerId(
  queryClient: QueryClient,
  id: string,
  clientId?: string,
) {
  if (!clientId) return id
  const cachedId = findCachedTransaction(queryClient, id, clientId)?._id
  if (cachedId && !cachedId.startsWith('local:')) return cachedId

  const createdMutation = queryClient
    .getMutationCache()
    .getAll()
    .find((mutation) => {
      const variables = mutation.state.variables
      return (
        mutation.options.mutationKey?.[1] === 'create' &&
        variables &&
        typeof variables === 'object' &&
        'clientId' in variables &&
        variables.clientId === clientId
      )
    })
  const result = createdMutation?.state.data as
    | { data?: Transaction }
    | undefined
  return result?.data?._id ?? id
}

function notifyQueuedFailure(
  queryClient: QueryClient,
  error: unknown,
  queued: boolean | undefined,
  summary: string,
) {
  if (queued === false) return

  const conflict =
    error instanceof ApiError && error.code === 'TRANSACTION_CONFLICT'
  const detail =
    error instanceof Error
      ? error.message
      : 'The server rejected this change.'
  const notice: OfflineSyncNotice = {
    id: `${Date.now()}-${Math.random()}`,
    kind: conflict ? 'conflict' : 'rejected',
    message: conflict
      ? `${summary} changed elsewhere. Your edit was not applied; review the latest entry and reapply your changes.`
      : `${summary} was not synced (${detail}). Your local change was rolled back; review the entry and try again.`,
  }
  queryClient.setQueryData<OfflineSyncNotice[]>(
    ['offlineSyncNotices'],
    (notices = []) => [...notices, notice].slice(-5),
  )
}

export function registerTransactionMutationDefaults(queryClient: QueryClient) {
  const invalidateViews = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['transactions'] }),
      queryClient.invalidateQueries({ queryKey: ['activity'] }),
    ])
  }
  const mutationOptions = {
    networkMode: 'online' as const,
    scope: { id: 'transaction-writes' },
    retry: (failureCount: number, error: unknown) => {
      if (!(error instanceof ApiError)) return false
      return (
        error.status === 401 ||
        error.status === 403 ||
        error.isNetworkError ||
        (error.status !== undefined && error.status >= 500 && failureCount < 2)
      )
    },
  }

  queryClient.setMutationDefaults<
    { data: Transaction },
    Error,
    QueuedCreateVariables,
    void
  >(
    ['transactions', 'create'],
    {
      ...mutationOptions,
      mutationFn: ({ input, clientId, duplicateCheck }) =>
        api.createTransaction({ ...input, clientId }, duplicateCheck),
      onMutate: async ({ input, clientId }) => {
        await queryClient.cancelQueries({ queryKey: ['transactions'] })
        const now = new Date().toISOString()
        addTransaction(queryClient, {
          ...input,
          _id: `local:${clientId}`,
          clientId,
          createdAt: now,
          updatedAt: now,
        })
      },
      onSuccess: (response, variables) => {
        const queuedMutations = queryClient.getMutationCache().getAll()
        const hasQueuedDelete = queuedMutations.some((mutation) => {
          const mutationVariables = mutation.state.variables
          return (
            mutation.options.mutationKey?.[1] === 'delete' &&
            mutation.state.status === 'pending' &&
            mutationVariables &&
            typeof mutationVariables === 'object' &&
            'clientId' in mutationVariables &&
            mutationVariables.clientId === variables.clientId
          )
        })
        if (hasQueuedDelete) return

        const queuedUpdates = queuedMutations
          .filter((mutation) => {
            const mutationVariables = mutation.state.variables
            return (
              mutation.options.mutationKey?.[1] === 'update' &&
              mutation.state.status === 'pending' &&
              mutationVariables &&
              typeof mutationVariables === 'object' &&
              'clientId' in mutationVariables &&
              mutationVariables.clientId === variables.clientId
            )
          })
          .map((mutation) => {
            const mutationVariables = mutation.state.variables as QueuedUpdateVariables
            return mutationVariables.input
          })
        const latestTransaction = queuedUpdates.reduce<Transaction>(
          (transaction, update) => ({ ...transaction, ...update }),
          response.data,
        )
        replaceTransaction(
          queryClient,
          `local:${variables.clientId}`,
          {
            ...latestTransaction,
            clientId: latestTransaction.clientId ?? variables.clientId,
          },
          variables.clientId,
        )
        void invalidateViews()
      },
      onError: (error, variables) => {
        removeTransaction(queryClient, `local:${variables.clientId}`, variables.clientId)
        notifyQueuedFailure(
          queryClient,
          error,
          variables.queued,
          `The ${variables.input.category} entry`,
        )
      },
    },
  )

  queryClient.setMutationDefaults<
    { data: Transaction },
    Error,
    QueuedUpdateVariables,
    { previous?: Transaction }
  >(
    ['transactions', 'update'],
    {
      ...mutationOptions,
      mutationFn: ({ id, clientId, input }) => {
        const current = findCachedTransaction(queryClient, id, clientId)
        if (!current) {
          throw new ApiError(
            'The saved entry is unavailable, so this edit cannot be safely synced.',
          )
        }
        return api.updateTransaction(
          getServerId(queryClient, id, clientId),
          input,
          current.revision ?? 0,
        )
      },
      onMutate: async ({ id, clientId, input }) => {
        await queryClient.cancelQueries({ queryKey: ['transactions'] })
        const previous = findCachedTransaction(queryClient, id, clientId)
        if (previous) {
          replaceTransaction(queryClient, id, { ...previous, ...input }, clientId)
        }
        return { previous }
      },
      onSuccess: (response, variables) => {
        replaceTransaction(
          queryClient,
          variables.id,
          response.data,
          variables.clientId,
        )
        void invalidateViews()
      },
      onError: (error, variables, context) => {
        if (context?.previous) {
          replaceTransaction(
            queryClient,
            variables.id,
            context.previous,
            variables.clientId,
          )
        }
        if (error instanceof ApiError && error.code === 'TRANSACTION_CONFLICT') {
          void invalidateViews()
        }
        notifyQueuedFailure(
          queryClient,
          error,
          variables.queued,
          'Your edit',
        )
      },
    },
  )

  queryClient.setMutationDefaults<void, Error, QueuedDeleteVariables, void>(
    ['transactions', 'delete'],
    {
      ...mutationOptions,
      mutationFn: ({ id, clientId }) =>
        api.deleteTransaction(getServerId(queryClient, id, clientId)),
      onMutate: async ({ id, clientId, previous }) => {
        await queryClient.cancelQueries({ queryKey: ['transactions'] })
        removeTransaction(queryClient, id, clientId)
        addArchivedTransaction(queryClient, {
          ...previous,
          archivedAt: new Date().toISOString(),
        })
      },
      onSuccess: () => {
        void invalidateViews()
      },
      onError: (error, variables) => {
        removeArchivedTransaction(queryClient, variables.id, variables.clientId)
        addTransaction(queryClient, variables.previous)
        notifyQueuedFailure(
          queryClient,
          error,
          variables.queued,
          `Archiving the ${variables.previous.category} entry`,
        )
      },
    },
  )

  queryClient.setMutationDefaults<
    { data: Transaction },
    Error,
    QueuedRestoreVariables,
    void
  >(
    ['transactions', 'restore'],
    {
      ...mutationOptions,
      mutationFn: ({ id, clientId }) =>
        api.restoreTransaction(getServerId(queryClient, id, clientId)),
      onMutate: async ({ id, clientId, previous }) => {
        await queryClient.cancelQueries({ queryKey: ['transactions'] })
        removeArchivedTransaction(queryClient, id, clientId)
        addTransaction(queryClient, { ...previous, archivedAt: null })
      },
      onSuccess: (response, variables) => {
        removeArchivedTransaction(queryClient, variables.id, variables.clientId)
        replaceTransaction(
          queryClient,
          variables.id,
          response.data,
          variables.clientId,
        )
        void invalidateViews()
      },
      onError: (error, variables) => {
        removeTransaction(queryClient, variables.id, variables.clientId)
        addArchivedTransaction(queryClient, variables.previous)
        void invalidateViews()
        notifyQueuedFailure(
          queryClient,
          error,
          variables.queued,
          `Restoring the ${variables.previous.category} entry`,
        )
      },
    },
  )
}
