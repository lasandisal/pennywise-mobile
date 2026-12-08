/**
 * Register screen — "start your own ledger".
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
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useRouter } from 'expo-router'

import { useAuth } from '@/context/AuthContext'
import { useOnline } from '@/hooks/useOnline'
import { PaperCard, InkButton, StickyNote } from '@/components'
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

  // const {
  //   register,
  //   handleSubmit,
  //   formState: { errors },
  // } = useForm<FormData>({
  //   resolver: zodResolver(schema),
  // })

  const {
  control,
  handleSubmit,
  formState: { errors },
} = useForm<FormData>({
  resolver: zodResolver(schema),
  defaultValues: {
    name: '',
    email: '',
    password: '',
  },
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
              start your own ledger
            </Text>
          </View>

          <PaperCard style={{ padding: spacing.lg, gap: spacing.md }}>
            {!isOnline ? (
              <StickyNote label="offline" tone="warn">
                Creating an account requires an internet connection.
              </StickyNote>
            ) : null}
            {error ? (
              <StickyNote label="it did not work" tone="warn">
                {error}
              </StickyNote>
            ) : null}

            <View style={{ gap: spacing.md }}>
              <View style={{ gap: spacing.sm }}>
                <Text style={{
                  fontFamily: fonts.systemHand,
                  fontSize: 16,
                  color: colors.dustyText,
                }}>
                  what should we call you?
                </Text>
                {/* <TextInput
                  {...register('name')}
                  autoComplete="name"
                  placeholder="Ada Ledger"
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
                /> */}

                <Controller
  control={control}
  name="name"
  render={({ field: { onChange, onBlur, value } }) => (
    <TextInput
      value={value}
      onChangeText={onChange}
      onBlur={onBlur}
      autoComplete="name"
      placeholder="Ada Ledger"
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
                {errors.name && (
                  <Text style={{
                    fontFamily: fonts.systemHand,
                    fontSize: 12,
                    color: colors.rustText,
                    marginTop: 2,
                  }}>
                    {errors.name.message}
                  </Text>
                )}
              </View>

              <View style={{ gap: spacing.sm }}>
                <Text style={{
                  fontFamily: fonts.systemHand,
                  fontSize: 16,
                  color: colors.dustyText,
                }}>
                  your email
                </Text>
                {/* <TextInput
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
                /> */}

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
                {/* <TextInput
                  {...register('password')}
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
                /> */}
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
                onPress={() => handleSubmit(onSubmit)()}
                disabled={signingInLocal || !isOnline}
              >
                {signingInLocal ? '…' : 'Create account'}
              </InkButton>
            </View>

            <View style={{ marginTop: spacing.lg, gap: spacing.sm, alignItems: 'center' }}>
              <Text style={{
                fontSize: 13,
                color: colors.inkSoft,
                textAlign: 'center',
              }}>
                already keeping a ledger?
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
