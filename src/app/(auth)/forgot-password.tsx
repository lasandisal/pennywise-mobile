/**
 * Forgot password screen — send a reset code to the user's email.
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
import { useRouter } from 'expo-router'

import { api } from '@/api/client'
import { useOnline } from '@/hooks/useOnline'
import { PaperCard, InkButton, StickyNote } from '@/components'
import { colors, fonts, spacing } from '@/theme/native'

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
    defaultValues: {
      email: '',
    },
  })

  const onSubmit = async (data: FormData) => {
    setSending(true)
    setNotice(null)

    try {
      const response = await api.forgotPassword(data.email)
      setNotice(response.message)

      // Go to reset password screen with the email pre-filled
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
                reset your password
              </Text>
            </View>

            {/* Forgot password form */}
            <PaperCard
              style={{
                padding: spacing.lg,
                gap: spacing.md,
              }}
            >
              {!isOnline ? (
                <StickyNote label="offline" tone="warn">
                  Password recovery requires an internet connection.
                </StickyNote>
              ) : null}
              {notice ? (
                <StickyNote label="a note from the ledger" tone="info">
                  {notice}
                </StickyNote>
              ) : null}

              <View style={{ gap: spacing.md }}>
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

                <InkButton
                  variant="primary"
                  onPress={() => handleSubmit(onSubmit)()}
                  disabled={sending || !isOnline}
                >
                  {sending ? 'Sending…' : 'Send reset code'}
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
