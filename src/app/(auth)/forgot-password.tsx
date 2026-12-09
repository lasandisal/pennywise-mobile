/**
 * Forgot password — send a reset code to the reader's email.
 */

import { useState } from 'react'
import { Pressable } from 'react-native'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useRouter } from 'expo-router'

import { api } from '@/api/client'
import { useOnline } from '@/hooks/useOnline'
import { AppText, AuthShell, InkButton, StickyNote, TextField } from '@/components'
import { spacing } from '@/theme/native'

const schema = z.object({
  email: z.string().email('Enter a valid email address.'),
})

type FormData = z.infer<typeof schema>

export default function ForgotPasswordScreen() {
  const router = useRouter()
  const isOnline = useOnline()
  const [sending, setSending] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  })

  const onSubmit = async (data: FormData) => {
    setSending(true)
    setNotice(null)

    try {
      const response = await api.forgotPassword(data.email)
      setNotice(response.message)

      setTimeout(() => {
        void router.push({
          pathname: '/reset-password',
          params: { email: data.email },
        })
      }, 1500)
    } catch (caught) {
      setNotice(
        caught instanceof Error ? caught.message : 'Could not send the reset code.',
      )
    } finally {
      setSending(false)
    }
  }

  return (
    <AuthShell
      title="Find your way back"
      subtitle="we will post a reset code to your inbox"
      tape="coffee"
    >
      {!isOnline ? (
        <StickyNote label="offline" tone="warn">
          Password recovery needs an internet connection.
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
            hint="Use the address this ledger was opened with."
          />
        )}
      />

      <InkButton
        variant="primary"
        icon="envelope"
        onPress={() => handleSubmit(onSubmit)()}
        disabled={sending || !isOnline}
      >
        {sending ? 'Posting the code…' : 'Send reset code'}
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
