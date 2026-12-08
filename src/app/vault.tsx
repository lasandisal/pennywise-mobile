import { useState } from 'react'
import {
  Pressable,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'expo-router'

import { api } from '@/api/client'
import { InvestmentForm } from '@/components/InvestmentForm'
import { VaultPage } from '@/components/VaultPage'
import { InkButton, StickyNote } from '@/components'
import { useAuth } from '@/context/AuthContext'
import { useConnectionStatus } from '@/hooks/useConnectionStatus'
import { colors, fonts, spacing } from '@/theme/native'
import type {
  CreateInvestmentInput,
  Investment,
  UpdateInvestmentInput,
} from '@/types'

type FormMode =
  | { kind: 'create' }
  | { kind: 'edit'; holding: Investment }

function messageFromError(caught: unknown, fallback: string): string {
  return caught instanceof Error ? caught.message : fallback
}

export default function VaultScreen() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const { isBannerVisible } = useConnectionStatus()
  const [showArchived, setShowArchived] = useState(false)
  const [formMode, setFormMode] = useState<FormMode | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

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
    mutationFn: (input: CreateInvestmentInput) => api.createInvestment(input),
    onSuccess: () => invalidateVaultViews(),
  })
  const updateMutation = useMutation<
    { data: Investment },
    Error,
    { id: string; input: UpdateInvestmentInput }
  >({
    mutationFn: ({ id, input }: { id: string; input: UpdateInvestmentInput }) =>
      api.updateInvestment(id, input),
    onSuccess: () => invalidateVaultViews(),
  })
  const deleteMutation = useMutation({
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
      <View
        style={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.sm,
          paddingBottom: spacing.md,
          borderBottomWidth: 1,
          borderBottomColor: `${colors.ink}20`,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <TouchableOpacity
            onPress={() => {
              if (formMode) {
                setActionError(null)
                setFeedback(null)
                setFormMode(null)
              } else {
                router.back()
              }
            }}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={{ paddingVertical: spacing.sm, paddingRight: spacing.md }}
          >
            <Text
              style={{
                fontFamily: fonts.systemBody,
                fontSize: 15,
                color: colors.sageText,
              }}
            >
              ‹ Back
            </Text>
          </TouchableOpacity>
          <Text
            style={{
              fontFamily: fonts.systemDisplay,
              fontSize: 24,
              fontWeight: 'bold',
              color: colors.ink,
            }}
          >
            {showArchived ? 'Archived holdings' : 'The Vault'}
          </Text>
          {formMode || showArchived ? (
            <View style={{ width: 58 }} />
          ) : (
            <InkButton
              variant="primary"
              onPress={() => {
                setActionError(null)
                setFeedback(null)
                setFormMode({ kind: 'create' })
              }}
              disabled={saving}
              style={{ paddingHorizontal: spacing.sm }}
            >
              Add
            </InkButton>
          )}
        </View>
        {!formMode ? (
          <View style={{ flexDirection: 'row', gap: spacing.xs, marginTop: spacing.sm }}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: !showArchived }}
              onPress={() => {
                setShowArchived(false)
                setActionError(null)
                setFeedback(null)
              }}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderWidth: 1.5,
                borderStyle: 'dashed',
                borderColor: !showArchived ? colors.rust : `${colors.ink}30`,
                backgroundColor: !showArchived ? `${colors.rust}1a` : colors.cream,
                borderRadius: 2,
              }}
            >
              <Text style={{ fontFamily: fonts.systemHand, fontSize: 15, color: !showArchived ? colors.rustText : colors.inkSoft }}>
                Active Vault
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Archived holdings and restore"
              accessibilityState={{ selected: showArchived }}
              onPress={() => {
                setShowArchived(true)
                setActionError(null)
                setFeedback(null)
              }}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderWidth: 1.5,
                borderStyle: 'dashed',
                borderColor: showArchived ? colors.rust : `${colors.ink}30`,
                backgroundColor: showArchived ? `${colors.rust}1a` : colors.cream,
                borderRadius: 2,
              }}
            >
              <Text style={{ fontFamily: fonts.systemHand, fontSize: 15, color: showArchived ? colors.rustText : colors.inkSoft }}>
                Archived · Restore
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      {error ? (
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>
          <StickyNote label="could not open the vault" tone="warn">
            {messageFromError(error, 'Unable to load holdings right now.')}
          </StickyNote>
          <InkButton onPress={() => void refetch()} style={{ marginTop: spacing.sm }}>
            Try again
          </InkButton>
        </View>
      ) : null}
      {actionError && !formMode ? (
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>
          <StickyNote label="vault action failed" tone="warn">
            {actionError}
          </StickyNote>
        </View>
      ) : null}
      {feedback && !formMode ? (
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>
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
          saving={saving}
          editingId={null}
          onEdit={(holding) => {
            setActionError(null)
            setFeedback(null)
            setFormMode({ kind: 'edit', holding })
          }}
          onCancelEdit={() => setFormMode(null)}
          onDelete={(holding) => {
            setActionError(null)
            setFeedback(null)
            deleteMutation.mutate(holding._id)
          }}
          onRestore={(holding) => {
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
