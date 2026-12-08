/**
 * Reset password screen — enter the 6-digit code and a new password.
 */

import { useState, Fragment } from 'react'
import {
  KeyboardAvoidingView,
  ScrollView,
  View,
  Text,
  StatusBar,
  TextInput,
  Platform,
} from 'react-native'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useRouter, useLocalSearchParams } from 'expo-router'

import { api } from '@/api/client'
import { useOnline } from '@/hooks/useOnline'
import { PaperCard, InkButton, StickyNote } from '@/components'
import { colors, fonts, spacing } from '@/theme/native'

const schema = z.object({
  email: z.string().email('Enter a valid email address.'),
  code: z.string().length(6, 'Enter the 6-digit code.'),
  password: z.string().min(8, 'Your password must be at least 8 characters.'),
  confirmPassword: z.string().min(8, 'Please confirm your password.'),
}).refine((data) => data.password === data.confirmPassword, {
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
    reset,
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

      // Go to login after success
      setTimeout(() => {
        void (router.replace as any)('/login')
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
    <Fragment>
      <StatusBar barStyle="auto" />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{
          flex: 1,
          backgroundColor: colors.parchment,
        }}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.xxxl,
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 460,
            }}
          >
            {/* Header */}
            <View
              style={{
                alignItems: 'center',
                marginBottom: spacing.xxl,
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.systemHand,
                  fontSize: 16,
                  color: colors.dustyText,
                  marginBottom: 8,
                  textAlign: 'center',
                }}
              >
                ~ a pocket ledger, kept like a diary ~
              </Text>

              <Text
                style={{
                  fontFamily: fonts.systemDisplay,
                  fontSize: 32,
                  fontWeight: '900',
                  color: colors.ink,
                  marginBottom: 8,
                  textAlign: 'center',
                }}
              >
                Pennywise
              </Text>

              <Text
                style={{
                  fontFamily: fonts.systemHand,
                  fontSize: 20,
                  color: colors.rustText,
                  textAlign: 'center',
                }}
              >
                set a new password
              </Text>
            </View>

            {/* Reset password form */}
            <PaperCard
              style={{
                padding: spacing.lg,
                gap: spacing.md,
              }}
            >
              {!isOnline ? (
                <StickyNote label="offline" tone="warn">
                  Resetting your password requires an internet connection.
                </StickyNote>
              ) : null}
              {notice ? (
                <StickyNote label="a note from the ledger" tone="info">
                  {notice}
                </StickyNote>
              ) : null}

              <View style={{ gap: spacing.md }}>
                {/* Email */}
                <View style={{ gap: spacing.sm }}>
                  <Text
                    style={{
                      fontFamily: fonts.systemHand,
                      fontSize: 16,
                      color: colors.dustyText,
                    }}
                  >
                    your email
                  </Text>

                  <Controller
                    control={control}
                    name="email"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <TextInput
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        autoCapitalize="none"
                        autoComplete="email"
                        keyboardType="email-address"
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
                    )}
                  />

                  {errors.email && (
                    <Text
                      style={{
                        fontFamily: fonts.systemHand,
                        fontSize: 12,
                        color: colors.rustText,
                        marginTop: 2,
                      }}
                    >
                      {errors.email.message}
                    </Text>
                  )}
                </View>

                {/* Code */}
                <View style={{ gap: spacing.sm }}>
                  <Text
                    style={{
                      fontFamily: fonts.systemHand,
                      fontSize: 16,
                      color: colors.dustyText,
                    }}
                  >
                    6-digit code
                  </Text>

                  <Controller
                    control={control}
                    name="code"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <TextInput
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        keyboardType="number-pad"
                        maxLength={6}
                        placeholder="123456"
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
                    )}
                  />

                  {errors.code && (
                    <Text
                      style={{
                        fontFamily: fonts.systemHand,
                        fontSize: 12,
                        color: colors.rustText,
                        marginTop: 2,
                      }}
                    >
                      {errors.code.message}
                    </Text>
                  )}
                </View>

                {/* New password */}
                <View style={{ gap: spacing.sm }}>
                  <Text
                    style={{
                      fontFamily: fonts.systemHand,
                      fontSize: 16,
                      color: colors.dustyText,
                    }}
                  >
                    new password
                  </Text>

                  <Controller
                    control={control}
                    name="password"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <TextInput
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        secureTextEntry
                        autoComplete="new-password"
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
                    )}
                  />

                  {errors.password && (
                    <Text
                      style={{
                        fontFamily: fonts.systemHand,
                        fontSize: 12,
                        color: colors.rustText,
                        marginTop: 2,
                      }}
                    >
                      {errors.password.message}
                    </Text>
                  )}
                </View>

                {/* Confirm password */}
                <View style={{ gap: spacing.sm }}>
                  <Text
                    style={{
                      fontFamily: fonts.systemHand,
                      fontSize: 16,
                      color: colors.dustyText,
                    }}
                  >
                    confirm password
                  </Text>

                  <Controller
                    control={control}
                    name="confirmPassword"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <TextInput
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        secureTextEntry
                        autoComplete="new-password"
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
                    )}
                  />

                  {errors.confirmPassword && (
                    <Text
                      style={{
                        fontFamily: fonts.systemHand,
                        fontSize: 12,
                        color: colors.rustText,
                        marginTop: 2,
                      }}
                    >
                      {errors.confirmPassword.message}
                    </Text>
                  )}
                </View>

                <InkButton
                  variant="primary"
                  onPress={() => handleSubmit(onSubmit)()}
                  disabled={sending || !isOnline}
                >
                  {sending ? 'Resetting…' : 'Reset password'}
                </InkButton>
              </View>

              {/* Back to login */}
              <View
                style={{
                  marginTop: spacing.lg,
                  gap: spacing.sm,
                  alignItems: 'center',
                }}
              >
                <Text
                  onPress={() => router.replace('/login')}
                  style={{
                    fontFamily: fonts.systemHand,
                    fontSize: 18,
                    color: colors.rustText,
                    textDecorationLine: 'underline',
                    textDecorationStyle: 'dashed',
                  }}
                >
                  sign in instead
                </Text>
              </View>
            </PaperCard>

            {/* Footer */}
            <View
              style={{
                marginTop: spacing.xl,
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  fontSize: 14,
                  fontFamily: fonts.systemHand,
                  color: `${colors.inkSoft}b3`,
                  textAlign: 'center',
                }}
              >
                Pennywise: small entries, kept faithfully, add up to a story.
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Fragment>
  )
}
