/**
 * Reset password — enter the code and set a new password.
 */

import { useState } from 'react'
import { Pressable } from 'react-native'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useRouter, useLocalSearchParams } from 'expo-router'

import { api } from '@/api/client'
import { useOnline } from '@/hooks/useOnline'
import { AppText, AuthShell, InkButton, StickyNote, TextField } from '@/components'
import { spacing } from '@/theme/native'

const schema = z
  .object({
    email: z.string().email('Enter a valid email address.'),
    code: z.string().length(6, 'Enter the 6-digit code.'),
    password: z.string().min(8, 'Your password must be at least 8 characters.'),
    confirmPassword: z.string().min(8, 'Please confirm your password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })

type FormData = z.infer<typeof schema>

interface ResetPasswordScreenParams {
  email?: string
}

export default function ResetPasswordScreen() {
  const router = useRouter()
  const isOnline = useOnline()
  const { email: emailParam } = useLocalSearchParams() as ResetPasswordScreenParams

  const [sending, setSending] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: emailParam ?? '',
      code: '',
      password: '',
      confirmPassword: '',
    },
  })

  const onSubmit = async (data: FormData) => {
    setSending(true)
    setNotice(null)

    try {
      const response = await api.resetPassword(data.email, data.code, data.password)
      setNotice(response.message)
      setTimeout(() => {
        void router.replace('/login')
      }, 1500)
    } catch (caught) {
      setNotice(
        caught instanceof Error ? caught.message : 'The code could not be accepted.',
      )
    } finally {
      setSending(false)
    }
  }

  return (
    <AuthShell
      title="Set a new password"
      subtitle="a fresh key for the same ledger"
      tape="rose"
    >
      {!isOnline ? (
        <StickyNote label="offline" tone="warn">
          Resetting your password needs an internet connection.
        </StickyNote>
      ) : null}
      {notice ? (
        <StickyNote label="a note from the ledger" tone="info">
          {notice}
        </StickyNote>
      ) : null}

      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Email address"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            placeholder="ada@example.com"
            icon="user"
            error={errors.email?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="code"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Six-digit code"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            keyboardType="number-pad"
            maxLength={6}
            placeholder="123456"
            icon="lock"
            error={errors.code?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="New password"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            secureTextEntry
            autoComplete="new-password"
            placeholder="At least 8 characters"
            icon="lock"
            error={errors.password?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="confirmPassword"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Confirm password"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            secureTextEntry
            autoComplete="new-password"
            placeholder="Repeat the new password"
            icon="check"
            error={errors.confirmPassword?.message}
          />
        )}
      />

      <InkButton
        variant="primary"
        icon="restore"
        onPress={() => handleSubmit(onSubmit)()}
        disabled={sending || !isOnline}
      >
        {sending ? 'Resetting…' : 'Reset password'}
      </InkButton>

      <Pressable
        onPress={() => router.replace('/login')}
        accessibilityRole="link"
        style={{ alignSelf: 'center', paddingVertical: spacing.xs }}
      >
        <AppText
          variant="handSmall"
          tone="burgundy"
          style={{ textDecorationLine: 'underline', textDecorationStyle: 'dashed' }}
        >
          back to sign in
        </AppText>
      </Pressable>
    </AuthShell>
  )
}
