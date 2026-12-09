/**
 * Verify email — enter the six-digit code sent after registration.
 */

import { useEffect, useState } from 'react'
import { Pressable, View } from 'react-native'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useRouter, useLocalSearchParams } from 'expo-router'

import { api } from '@/api/client'
import { useOnline } from '@/hooks/useOnline'
import { AppText, AuthShell, InkButton, StickyNote, TextField } from '@/components'
import { DashedRule } from '@/components/SectionHeader'
import { spacing } from '@/theme/native'

const schema = z.object({
  email: z.string().email('Enter a valid email address.'),
  code: z.string().length(6, 'Enter the 6-digit code.'),
})

type FormData = z.infer<typeof schema>

export default function VerifyEmailScreen() {
  const router = useRouter()
  const isOnline = useOnline()
  const params = useLocalSearchParams<{ email?: string | string[] }>()
  const emailParam = Array.isArray(params.email) ? params.email[0] : params.email

  const [sending, setSending] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [resendError, setResendError] = useState<string | null>(null)

  const {
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: emailParam ?? '', code: '' },
  })

  useEffect(() => {
    if (emailParam) setValue('email', emailParam)
  }, [emailParam, setValue])

  const onSubmit = async (data: FormData) => {
    setSending(true)
    setNotice(null)

    try {
      const response = await api.verifyEmail(data.email, data.code)
      setNotice(response.message)
      setTimeout(() => {
        void router.replace('/login')
      }, 1500)
    } catch (caught) {
      setNotice(
        caught instanceof Error ? caught.message : 'The code could not be verified.',
      )
    } finally {
      setSending(false)
    }
  }

  const resendCode = async () => {
    setSending(true)
    setNotice(null)
    setResendError(null)

    const email = getValues('email') || emailParam || ''
    if (!email) {
      setNotice('Please enter your email address first.')
      setSending(false)
      return
    }

    try {
      await api.resendVerification(email)
      setNotice('A new code has been sent to your email.')
    } catch (caught) {
      const err = caught as { status?: number; message?: string }
      if (err.status === 404) {
        setResendError(
          'The resend endpoint is not available on the server. Please register again to receive a new code.',
        )
      } else {
        setNotice(err.message || 'Could not resend the code.')
      }
    } finally {
      setSending(false)
    }
  }

  return (
    <AuthShell
      title="Verify your ledger"
      subtitle="one code, then the pages are yours"
      tape="sage"
    >
      {!isOnline ? (
        <StickyNote label="offline" tone="warn">
          Email verification needs an internet connection.
        </StickyNote>
      ) : null}
      {notice ? (
        <StickyNote label="a note from the ledger" tone="info">
          {notice}
        </StickyNote>
      ) : null}
      {resendError ? (
        <StickyNote label="resend failed" tone="warn">
          {resendError}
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

      <InkButton
        variant="primary"
        icon="check"
        onPress={() => handleSubmit(onSubmit)()}
        disabled={sending || !isOnline}
      >
        {sending ? 'Checking…' : 'Confirm code'}
      </InkButton>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm }}>
        <AppText variant="bodySmall" tone="muted">
          Didn&apos;t receive a code?
        </AppText>
        <Pressable
          onPress={() => {
            if (!sending && isOnline) void resendCode()
          }}
          accessibilityRole="button"
          hitSlop={6}
        >
          <AppText
            variant="handSmall"
            tone={sending || !isOnline ? 'faint' : 'burgundy'}
            style={{ textDecorationLine: 'underline', textDecorationStyle: 'dashed' }}
          >
            resend it
          </AppText>
        </Pressable>
      </View>

      <DashedRule />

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
          sign in instead
        </AppText>
      </Pressable>
    </AuthShell>
  )
}
