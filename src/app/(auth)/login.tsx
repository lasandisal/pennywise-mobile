/**
 * Login screen — "open your ledger".
 *
 * react-hook-form + Zod validation mirrors the backend's Zod rules. On success the
 * access token is stored and the user is redirected to the dashboard.
 */

import { useState, Fragment } from 'react'
import {
  KeyboardAvoidingView,
  ScrollView,
  View,
  Text,
  StatusBar,
  TextInput,
} from 'react-native'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useRouter } from 'expo-router'

import { useAuth } from '@/context/AuthContext'
import { PaperCard, InkButton, StickyNote } from '@/components'
import { colors, fonts, spacing } from '@/theme/native'

const schema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
})

type FormData = z.infer<typeof schema>

export default function LoginScreen() {
  const router = useRouter()
  const { login, signingIn, error } = useAuth()

  const [registering, setRegistering] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    const ok = await login(data.email, data.password)
    if (ok) {
      void router.replace('/')
    }
  }

  return (
    <Fragment>
      <StatusBar barStyle="auto" />
      <KeyboardAvoidingView
        behavior="padding"
        style={{ flex: 1, backgroundColor: colors.parchment }}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            padding: spacing.lg,
          }}
        >
          <View style={{ alignItems: 'center', marginBottom: spacing.xxl }}>
            <Text style={{
              fontFamily: fonts.systemHand,
              fontSize: 16,
              color: colors.dustyText,
              marginBottom: 8,
              textAlign: 'center',
            }}>
              ~ a pocket ledger, kept like a diary ~
            </Text>
            <Text style={{
              fontFamily: fonts.systemDisplay,
              fontSize: 32,
              fontWeight: '900',
              color: colors.ink,
              marginBottom: 8,
              textAlign: 'center',
            }}>
              Pennywise
            </Text>
            <Text style={{
              fontFamily: fonts.systemHand,
              fontSize: 20,
              color: colors.rustText,
              textAlign: 'center',
            }}>
              open your ledger
            </Text>
          </View>

          <PaperCard style={{ padding: spacing.lg, gap: spacing.md }}>
            {error ? (
              <StickyNote label="it did not work" tone="warn">
                {error}
              </StickyNote>
            ) : null}

            <form onSubmit={handleSubmit(onSubmit)} style={{ gap: spacing.md }}>
              <View style={{ gap: spacing.sm }}>
                <Text style={{
                  fontFamily: fonts.systemHand,
                  fontSize: 16,
                  color: colors.dustyText,
                }}>
                  your email
                </Text>
                <TextInput
                  {...register('email')}
                  autoCapitalize="none"
                  autoComplete="email"
                  placeholder="ada@example.com"
                  style={{
                    borderBottomWidth: 1.5,
                    borderColor: `${colors.ink}75`,
                    paddingVertical: 8,
                    fontSize: 16,
                    color: colors.ink,
                    fontFamily: fonts.systemBody,
                    minHeight: 44,
                  }}
                  placeholderTextColor={`${colors.inkSoft}88`}
                />
                {errors.email && (
                  <Text style={{
                    fontFamily: fonts.systemHand,
                    fontSize: 12,
                    color: colors.rustText,
                    marginTop: 2,
                  }}>
                    {errors.email.message}
                  </Text>
                )}
              </View>

              <View style={{ gap: spacing.sm }}>
                <Text style={{
                  fontFamily: fonts.systemHand,
                  fontSize: 16,
                  color: colors.dustyText,
                }}>
                  your password
                </Text>
                <TextInput
                  {...register('password')}
                  secureTextEntry
                  autoComplete="current-password"
                  placeholder="••••••••"
                  style={{
                    borderBottomWidth: 1.5,
                    borderColor: `${colors.ink}75`,
                    paddingVertical: 8,
                    fontSize: 16,
                    color: colors.ink,
                    fontFamily: fonts.systemBody,
                    minHeight: 44,
                  }}
                  placeholderTextColor={`${colors.inkSoft}88`}
                />
                {errors.password && (
                  <Text style={{
                    fontFamily: fonts.systemHand,
                    fontSize: 12,
                    color: colors.rustText,
                    marginTop: 2,
                  }}>
                    {errors.password.message}
                  </Text>
                )}
              </View>

              <InkButton
                variant="primary"
                onPress={() => void handleSubmit(onSubmit)(undefined as any)}
                disabled={signingIn}
              >
                {signingIn ? '…' : 'Sign in'}
              </InkButton>
            </form>

            <View style={{ marginTop: spacing.lg, gap: spacing.sm, alignItems: 'center' }}>
              <Text style={{
                fontSize: 13,
                color: colors.inkSoft,
                textAlign: 'center',
              }}>
                {registering ? 'already keeping a ledger?' : 'no ledger yet?'}
              </Text>
              <Text
                onPress={() => setRegistering(!registering)}
                style={{
                  fontFamily: fonts.systemHand,
                  fontSize: 18,
                  color: colors.rustText,
                  textDecorationLine: 'underline',
                  textDecorationStyle: 'dashed',
                }}
              >
                {registering ? 'sign in instead' : 'start one'}
              </Text>
            </View>

            {!registering && (
              <Text
                onPress={() => {}}
                style={{
                  marginTop: spacing.sm,
                  fontSize: 16,
                  fontFamily: fonts.systemHand,
                  color: colors.rustText,
                  textDecorationLine: 'underline',
                  textDecorationStyle: 'dashed',
                  textAlign: 'center',
                }}
              >
                forgot password?
              </Text>
            )}
          </PaperCard>

          <View style={{ marginTop: spacing.xl, alignItems: 'center' }}>
            <Text style={{
              fontSize: 14,
              fontFamily: fonts.systemHand,
              color: `${colors.inkSoft}b3`,
              textAlign: 'center',
            }}>
              Pennywise: small entries, kept faithfully, add up to a story.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Fragment>
  )
}
