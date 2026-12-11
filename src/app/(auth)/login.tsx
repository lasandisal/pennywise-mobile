/**
 * Sign in — open your ledger.
 */

import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Pressable, View } from 'react-native'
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
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
})

type FormData = z.infer<typeof schema>

export default function LoginScreen() {
  const router = useRouter()
  const { login, signingIn, error } = useAuth()
  const isOnline = useOnline()

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = async (data: FormData) => {
    const result = await login(data.email, data.password)
    if (result.ok) {
      void router.replace('/')
    } else if (result.needsVerification) {
      void router.push(`/verify-email?email=${encodeURIComponent(data.email)}`)
    }
  }

  return (
    <AuthShell
      title="Open your ledger"
      subtitle="the same pages, waiting where you left them"
      tape="gold"
    >
      {!isOnline ? (
        <StickyNote label="offline" tone="warn">
          Signing in needs an internet connection. Your saved pages stay readable once
          you are back.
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
            autoComplete="current-password"
            placeholder="••••••••"
            icon="lock"
            error={errors.password?.message}
          />
        )}
      />

      <InkButton
        variant="primary"
        icon="key"
        onPress={() => handleSubmit(onSubmit)()}
        disabled={signingIn || !isOnline}
        style={{ marginTop: spacing.xs }}
      >
        {signingIn ? 'Opening…' : 'Sign in'}
      </InkButton>

      <Pressable
        onPress={() => router.push('/forgot-password')}
        accessibilityRole="link"
        style={{ alignSelf: 'center', paddingVertical: spacing.xs }}
      >
        <AppText
          variant="handSmall"
          tone="burgundy"
          style={{ textDecorationLine: 'underline', textDecorationStyle: 'dashed' }}
        >
          forgot your password?
        </AppText>
      </Pressable>

      <DashedRule />

      <View style={{ alignItems: 'center', gap: spacing.xs }}>
        <AppText variant="bodySmall" tone="muted">
          No ledger yet?
        </AppText>
        <Pressable
          onPress={() => router.push('/register')}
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
            Start a new ledger
          </AppText>
        </Pressable>
      </View>
    </AuthShell>
  )
}
