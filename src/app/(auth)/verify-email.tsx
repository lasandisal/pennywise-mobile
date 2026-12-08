/**
 * Verify email screen — enter the 6-digit code sent after registration.
 */

import { useEffect, useState, Fragment } from 'react'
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
})

type FormData = z.infer<typeof schema>

export default function VerifyEmailScreen() {
  const router = useRouter()
  const isOnline = useOnline()
  const params = useLocalSearchParams<{ email?: string | string[] }>()
  const emailParam = Array.isArray(params.email) ? params.email[0] : params.email

  const [sending, setSending] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const {
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: emailParam ?? '',
      code: '',
    },
  })

  useEffect(() => {
    if (emailParam) {
      setValue('email', emailParam)
    }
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

  const [resendError, setResendError] = useState<string | null>(null)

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
                verify your ledger
              </Text>
            </View>

            {/* Verification form */}
            <PaperCard
              style={{
                padding: spacing.lg,
                gap: spacing.md,
              }}
            >
              {!isOnline ? (
                <StickyNote label="offline" tone="warn">
                  Email verification requires an internet connection.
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

                <InkButton
                  variant="primary"
                  onPress={() => handleSubmit(onSubmit)()}
                  disabled={sending || !isOnline}
                >
                  {sending ? 'Verifying…' : 'Confirm code'}
                </InkButton>

                <View style={{ marginTop: spacing.sm, flexDirection: 'row', gap: spacing.sm, alignItems: 'center' }}>
                  <Text style={{
                    fontSize: 13,
                    color: colors.inkSoft,
                  }}>
                    {`Didn't receive a code?`}
                  </Text>
                  <Text
                    onPress={() => {
                      if (!sending && isOnline) void resendCode()
                    }}
                    style={{
                      fontFamily: fonts.systemHand,
                      fontSize: 16,
                      color: sending || !isOnline ? `${colors.rustText}80` : colors.rustText,
                      textDecorationLine: 'underline',
                      textDecorationStyle: 'dashed',
                    }}
                  >
                    Resend
                  </Text>
                </View>
              </View>

                {resendError ? (
                  <StickyNote label="resend failed" tone="warn">
                    {resendError}
                  </StickyNote>
                ) : null}

              {/* Back to login */}
              <View
                style={{
                  marginTop: spacing.lg,
                  gap: spacing.sm,
                  alignItems: 'center',
                }}
              >
                <Text
                  style={{
                    fontSize: 13,
                    color: colors.inkSoft,
                    textAlign: 'center',
                  }}
                >
                  already have a code?
                </Text>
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
