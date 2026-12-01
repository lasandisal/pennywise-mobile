
import { Fragment } from 'react'
import {
  KeyboardAvoidingView,
  ScrollView,
  View,
  Text,
  StatusBar,
  TextInput,
  Platform,
  useWindowDimensions,
  TouchableOpacity,
} from 'react-native'
import { useForm, Controller } from 'react-hook-form'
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

  const { width, height } = useWindowDimensions()

  const isShortScreen = height < 700
  const horizontalPadding = Math.max(16, Math.min(width * 0.06, 28))

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: '',
      password: '',
    },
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
            paddingHorizontal: horizontalPadding,
            paddingVertical: isShortScreen ? spacing.lg : spacing.xxxl,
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
                marginBottom: isShortScreen ? spacing.lg : spacing.xxl,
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
                open your ledger
              </Text>
            </View>

            {/* Login form */}
            <PaperCard
              style={{
                padding: spacing.lg,
                gap: spacing.md,
              }}
            >
              {error ? (
                <View style={{ gap: spacing.sm }}>
                  <StickyNote label="it did not work" tone="warn">
                    {error}
                  </StickyNote>
                  <TouchableOpacity
                    onPress={() => (router.push as any)('/verify-email')}
                    style={{
                      alignItems: 'center',
                      marginTop: spacing.sm,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: fonts.systemHand,
                        fontSize: 16,
                        color: colors.rustText,
                        textDecorationLine: 'underline',
                        textDecorationStyle: 'dashed',
                        textAlign: 'center',
                      }}
                    >
                      Verify your email →
                    </Text>
                  </TouchableOpacity>
                </View>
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

                {/* Password */}
                <View style={{ gap: spacing.sm }}>
                  <Text
                    style={{
                      fontFamily: fonts.systemHand,
                      fontSize: 16,
                      color: colors.dustyText,
                    }}
                  >
                    your password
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

                <InkButton
                  variant="primary"
                  onPress={() => handleSubmit(onSubmit)()}
                  disabled={signingIn}
                >
                  {signingIn ? 'Please wait...' : 'Sign in'}
                </InkButton>
              </View>

              {/* Registration navigation */}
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
                  no ledger yet?
                </Text>

                <Text
                  onPress={() => router.push('/register')}
                  style={{
                    fontFamily: fonts.systemHand,
                    fontSize: 18,
                    color: colors.rustText,
                    textDecorationLine: 'underline',
                    textDecorationStyle: 'dashed',
                  }}
                >
                  start one
                </Text>
              </View>

              <Text
                onPress={() => (router.push as any)('/forgot-password')}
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
