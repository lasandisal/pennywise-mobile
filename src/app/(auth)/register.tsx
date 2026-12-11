/**
 * Register — start your own ledger.
 *
 * react-hook-form + Zod validation mirrors the backend's Zod rules. On success the
 * access token is stored and the user is sent to email verification.
 */

import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useRouter } from 'expo-router'

import { useAuth } from '@/context/AuthContext'
import { useOnline } from '@/hooks/useOnline'
import {
  AppText,
  AuthShell,
  InkButton,
  QueuedChangesRecovery,
  StickyNote,
  TextField,
} from '@/components'
import { DashedRule } from '@/components/SectionHeader'
import { colors, fonts, spacing } from '@/theme/native'

const schema = z.object({
  name: z.string().min(2, 'Your name must be at least 2 characters.'),
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(8, 'Your password must be at least 8 characters.'),
})

type FormData = z.infer<typeof schema>

export default function RegisterScreen() {
  const router = useRouter()
  const { register: createAccount, error } = useAuth()
  const isOnline = useOnline()
  const [signingInLocal, setSigningInLocal] = useState(false)

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', password: '' },
  })

  const onSubmit = async (data: FormData) => {
    setSigningInLocal(true)
    const ok = await createAccount(data.name, data.email, data.password)
    setSigningInLocal(false)
    if (ok) {
      void router.push({
        pathname: '/verify-email',
        params: { email: data.email },
      })
    }
  }

  return (
    <AuthShell
      title="Start your ledger"
      subtitle="a fresh page, a name, and the first entry"
      tape="sage"
    >
      {!isOnline ? (
        <StickyNote label="offline" tone="warn">
          Creating an account needs an internet connection.
        </StickyNote>
      ) : null}
      {error ? (
        <StickyNote label="that did not work" tone="warn">
          {error}
        </StickyNote>
      ) : null}
      <QueuedChangesRecovery visible={error?.includes('unsynced changes') ?? false} />

      <Controller
        control={control}
        name="name"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="What should we call you?"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            autoComplete="name"
            placeholder="Ada Ledger"
            icon="pen"
            error={errors.name?.message}
          />
        )}
      />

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
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Password"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            secureTextEntry
            autoComplete="new-password"
            placeholder="At least 8 characters"
            icon="lock"
            hint="Eight characters or more keeps the ledger secure."
            error={errors.password?.message}
          />
        )}
      />

      <InkButton
        variant="primary"
        icon="pen"
        onPress={() => handleSubmit(onSubmit)()}
        disabled={signingInLocal || !isOnline}
        style={{ marginTop: spacing.xs }}
      >
        {signingInLocal ? 'Making your pages…' : 'Create account'}
      </InkButton>

      <DashedRule />

      <View style={{ alignItems: 'center', gap: spacing.xs }}>
        <AppText variant="bodySmall" tone="muted">
          Already keeping a ledger?
        </AppText>
        <Pressable
          onPress={() => router.replace('/login')}
          accessibilityRole="link"
          style={{
            borderWidth: 1,
            borderColor: colors.rule,
            backgroundColor: colors.parchment,
            paddingVertical: spacing.sm,
            paddingHorizontal: spacing.xl,
            borderRadius: 3,
          }}
        >
          <AppText
            variant="bodySmall"
            style={{ fontFamily: fonts.bodySemi, color: colors.burgundy }}
          >
            Sign in instead
          </AppText>
        </Pressable>
      </View>
    </AuthShell>
  )
}
