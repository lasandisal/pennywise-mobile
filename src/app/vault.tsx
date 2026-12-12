import { useState } from 'react'
import { View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'expo-router'

import { api } from '@/api/client'
import { InvestmentForm } from '@/components/InvestmentForm'
import { VaultPage } from '@/components/VaultPage'
import {
  AppText,
  CollapsibleNote,
  InkButton,
  PaperTabs,
  PaperTexture,
  StickyNote,
} from '@/components'
import { useAuth } from '@/context/AuthContext'
import { useConnectionStatus } from '@/hooks/useConnectionStatus'
import { colors, layout, spacing } from '@/theme/native'
import type {
  CreateInvestmentInput,
  Investment,
  UpdateInvestmentInput,
} from '@/types'

type FormMode =
  | { kind: 'create' }
  | { kind: 'edit'; holding: Investment }

type VaultTab = 'active' | 'archived'

function messageFromError(caught: unknown, fallback: string): string {
  return caught instanceof Error ? caught.message : fallback
}

export default function VaultScreen() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const { isOnline, isBannerVisible } = useConnectionStatus()
  const [showArchived, setShowArchived] = useState(false)
  const [formMode, setFormMode] = useState<FormMode | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const offlineWriteMessage =
    'You’re offline. Vault changes are not saved or queued. Reconnect and try again.'

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: showArchived ? ['investments', 'archived'] : ['investments'],
    queryFn: () => api.investments(showArchived),
    enabled: !!user,
  })

  async function invalidateVaultViews(includeTransactions = false) {
    const invalidations = [
      queryClient.invalidateQueries({ queryKey: ['investments'] }),
      queryClient.invalidateQueries({ queryKey: ['activity'] }),
    ]
    if (includeTransactions) {
      invalidations.push(
        queryClient.invalidateQueries({ queryKey: ['transactions'] }),
      )
    }
    await Promise.all(invalidations)
  }

  const createMutation = useMutation<
    { data: Investment },
    Error,
    CreateInvestmentInput
  >({
    networkMode: 'always',
    mutationFn: (input: CreateInvestmentInput) => api.createInvestment(input),
    onSuccess: () => invalidateVaultViews(),
  })
  const updateMutation = useMutation<
    { data: Investment },
    Error,
    { id: string; input: UpdateInvestmentInput }
  >({
    networkMode: 'always',
    mutationFn: ({ id, input }: { id: string; input: UpdateInvestmentInput }) =>
      api.updateInvestment(id, input),
    onSuccess: () => invalidateVaultViews(),
  })
  const deleteMutation = useMutation({
    networkMode: 'always',
    mutationFn: (id: string) => api.deleteInvestment(id),
    onSuccess: async () => {
      await invalidateVaultViews()
      setActionError(null)
      setFeedback('Holding archived. It is no longer included in the active Vault total.')
    },
    onError: (caught) => {
      setActionError(messageFromError(caught, 'Could not archive that holding.'))
    },
  })
  const restoreMutation = useMutation({
    networkMode: 'always',
    mutationFn: (id: string) => api.restoreInvestment(id),
    onSuccess: async () => {
      await invalidateVaultViews()
      setActionError(null)
      setFeedback('Holding restored to your active Vault and totals.')
    },
    onError: (caught) => {
      setActionError(messageFromError(caught, 'Could not restore that holding.'))
    },
  })
  const withdrawMutation = useMutation({
    networkMode: 'always',
    mutationFn: ({
      id,
      input,
    }: {
      id: string
      input: {
        amountMinor: number
        category: string
        description?: string
        date: string
      }
    }) => api.withdrawInvestment(id, input),
    onSuccess: async () => {
      await invalidateVaultViews(true)
      setActionError(null)
      setFeedback('Withdrawal recorded as a Money out expense.')
    },
  })

  const holdings = data?.items ?? []
  const saving =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending ||
    restoreMutation.isPending ||
    withdrawMutation.isPending

  async function saveHolding(input: CreateInvestmentInput): Promise<boolean> {
    if (!isOnline) {
      setActionError(offlineWriteMessage)
      return false
    }

    setActionError(null)
    setFeedback(null)
    try {
      if (formMode?.kind === 'edit') {
        await updateMutation.mutateAsync({ id: formMode.holding._id, input })
        setFeedback('Holding updated.')
      } else {
        await createMutation.mutateAsync(input)
        setFeedback('Holding added to the Vault.')
      }
      setFormMode(null)
      return true
    } catch (caught) {
      setActionError(messageFromError(caught, 'Could not save that holding.'))
      return false
    }
  }

  async function withdraw(
    holding: Investment,
    input: {
      amountMinor: number
      category: string
      description?: string
      date: string
    },
  ): Promise<boolean> {
    if (!isOnline) {
      setActionError(offlineWriteMessage)
      return false
    }

    setActionError(null)
    setFeedback(null)
    try {
      await withdrawMutation.mutateAsync({ id: holding._id, input })
      return true
    } catch (caught) {
      setActionError(
        messageFromError(caught, 'Could not record that withdrawal.'),
      )
      return false
    }
  }

  return (
    <SafeAreaView
      edges={isBannerVisible ? ['left', 'right', 'bottom'] : undefined}
      style={{ flex: 1, backgroundColor: colors.parchment }}
    >
      <PaperTexture opacity={0.7} />

      <View
        style={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.sm,
          paddingBottom: spacing.md,
          borderBottomWidth: 1,
          borderBottomColor: colors.rule,
          alignItems: 'center',
        }}
      >
        <View style={{ ...layout.contentWidth, gap: spacing.sm }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.sm,
            }}
          >
            <View style={{ width: 76, alignItems: 'flex-start' }}>
              <InkButton
                variant="ghost"
                icon="chevron-left"
                onPress={() => {
                  if (formMode) {
                    setActionError(null)
                    setFeedback(null)
                    setFormMode(null)
                  } else {
                    router.back()
                  }
                }}
              >
                Back
              </InkButton>
            </View>

            <View style={{ flex: 1, alignItems: 'center' }}>
              <AppText variant="label" tone="sage">
                {showArchived ? 'Set aside' : 'The journal'}
              </AppText>
              <AppText variant="title" numberOfLines={1} align="center">
                {showArchived ? 'Archived' : 'The Vault'}
              </AppText>
            </View>

            <View style={{ width: 76, alignItems: 'flex-end' }}>
              {formMode || showArchived ? null : (
                <InkButton
                  variant="primary"
                  icon="plus"
                  onPress={() => {
                    if (!isOnline) {
                      setActionError(offlineWriteMessage)
                      return
                    }
                    setActionError(null)
                    setFeedback(null)
                    setFormMode({ kind: 'create' })
                  }}
                  disabled={saving || !isOnline}
                  style={{ paddingHorizontal: spacing.sm }}
                >
                  Add
                </InkButton>
              )}
            </View>
          </View>

          {!formMode ? (
            <PaperTabs
              options={[
                { value: 'active', label: 'Active vault', icon: 'vault' },
                { value: 'archived', label: 'Archived', icon: 'archive' },
              ]}
              value={showArchived ? 'archived' : 'active'}
              onChange={(next: VaultTab) => {
                setShowArchived(next === 'archived')
                setActionError(null)
                setFeedback(null)
              }}
            />
          ) : null}
        </View>
      </View>

      {!isOnline ? (
        <View style={{ ...layout.contentWidth, paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>
          <CollapsibleNote
            label={data ? 'vault view only' : 'vault unavailable offline'}
          >
            {data
              ? 'Saved holdings on this phone are view-only. Adding, editing, archiving, restoring, and withdrawals need an internet connection.'
              : 'This Vault has not been loaded on this phone yet. Connect to the internet to load it; Vault changes are not queued offline.'}
          </CollapsibleNote>
        </View>
      ) : null}

      {error && (isOnline || !data) ? (
        <View style={{ ...layout.contentWidth, paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>
          <StickyNote label="could not open the vault" tone="warn">
            {messageFromError(error, 'Unable to load holdings right now.')}
          </StickyNote>
          {isOnline ? (
            <InkButton onPress={() => void refetch()} style={{ marginTop: spacing.sm }}>
              Try again
            </InkButton>
          ) : null}
        </View>
      ) : null}
      {actionError && !formMode ? (
        <View style={{ ...layout.contentWidth, paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>
          <StickyNote label="vault action failed" tone="warn">
            {actionError}
          </StickyNote>
        </View>
      ) : null}
      {feedback && !formMode ? (
        <View style={{ ...layout.contentWidth, paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>
          <StickyNote label="vault updated">
            {feedback}
          </StickyNote>
        </View>
      ) : null}

      {formMode ? (
        <InvestmentForm
          key={formMode.kind === 'edit' ? formMode.holding._id : 'new-holding'}
          editing={formMode.kind === 'edit' ? formMode.holding : null}
          saving={saving}
          offline={!isOnline}
          error={actionError}
          onSubmit={saveHolding}
          onCancelEdit={() => {
            setActionError(null)
            setFormMode(null)
          }}
        />
      ) : (
        <VaultPage
          key={showArchived ? 'archived' : 'active'}
          holdings={holdings}
          archived={showArchived}
          loading={isLoading}
          loadFailed={!!error}
          offline={!isOnline}
          hasCachedData={data !== undefined}
          saving={saving}
          editingId={null}
          onEdit={(holding) => {
            setActionError(null)
            setFeedback(null)
            setFormMode({ kind: 'edit', holding })
          }}
          onCancelEdit={() => setFormMode(null)}
          onDelete={(holding) => {
            if (!isOnline) {
              setActionError(offlineWriteMessage)
              return
            }
            setActionError(null)
            setFeedback(null)
            deleteMutation.mutate(holding._id)
          }}
          onRestore={(holding) => {
            if (!isOnline) {
              setActionError(offlineWriteMessage)
              return
            }
            setActionError(null)
            setFeedback(null)
            restoreMutation.mutate(holding._id)
          }}
          onWithdraw={withdraw}
        />
      )}
    </SafeAreaView>
  )
}
