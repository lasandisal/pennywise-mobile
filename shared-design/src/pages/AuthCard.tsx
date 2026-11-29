import { useState, type FormEvent } from 'react'

import { useAuth } from '../context/AuthContext'
import { api, ApiError } from '../api/client'
import { StickyNote, WaxSeal } from '../components/ui'
import { LogoBanner } from '../components/brand/LogoBanner'

interface AuthCardProps {
  mode: 'login' | 'register'
  onSwitch: () => void
}

/** Login and Register share one card; only the fields and the title differ. */
export function AuthCard({ mode, onSwitch }: AuthCardProps) {
  const { login, register, signingIn, error, clearError } = useAuth()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [challenge, setChallenge] = useState<'verify' | 'forgot' | 'reset' | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const isRegister = mode === 'register'

  async function sendForgotCode() {
    try {
      const response = await api.forgotPassword(email)
      setNotice(response.message)
      setChallenge('reset')
    } catch (caught) {
      setNotice(caught instanceof ApiError ? caught.message : 'Could not send the reset code.')
    }
  }

  async function submitChallenge(event: FormEvent) {
    event.preventDefault()
    try {
      if (challenge === 'forgot') {
        await sendForgotCode()
      } else if (challenge === 'verify') {
        const response = await api.verifyEmail({ email, code })
        setNotice(response.message)
        setChallenge(null)
      } else if (challenge === 'reset') {
        const response = await api.resetPassword({ email, code, password })
        setNotice(response.message)
        setChallenge(null)
      }
    } catch (caught) {
      setNotice(caught instanceof ApiError ? caught.message : 'The code could not be accepted.')
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    if (isRegister) {
      const created = await register(name, email, password)
      if (created) {
        setNotice('A verification code was sent to your email.')
        setChallenge('verify')
      }
    } else {
      await login(email, password)
    }
  }

  return (
    <div className="paper vignette min-h-screen">
      <div className="relative z-10 mx-auto grid w-full max-w-5xl gap-4 px-4 py-5 sm:py-8 lg:grid-cols-2 lg:items-stretch lg:gap-0">
        {/* ── the mark, given its own column on a desktop ─── */}
        <div className="double-border overflow-hidden bg-cream/55 lg:order-1 lg:rounded-l-none">
          <LogoBanner className="h-40 sm:h-52 lg:h-full lg:min-h-[34rem]" priority />
        </div>

        {/* ── the form ─────────────────────────────────────── */}
        <div className="double-border bg-cream/70 px-6 py-8 sm:px-10 lg:order-2">
          <header className="text-center">
            <p className="font-hand text-base text-dusty-text sm:text-lg">
              ~ a pocket ledger, kept like a diary ~
            </p>

            <h1 className="waveline mt-2 text-3xl font-black text-ink sm:text-4xl">
              Pennywise
            </h1>

            <p className="mt-3 font-hand text-xl text-rust-text">
              {isRegister ? 'start your own ledger' : 'open your ledger'}
            </p>
          </header>

          {challenge ? (
            <form onSubmit={submitChallenge} className="mt-7 flex flex-col gap-4">
              <p className="font-hand text-lg text-rust-text">
                {challenge === 'verify' ? 'check your email to verify your ledger' : 'reset your password securely'}
              </p>
              <input className="ink-input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="your email" required />
              {challenge !== 'forgot' ? <input className="ink-input" inputMode="numeric" pattern="\d{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value)} placeholder="6-digit code" required /> : null}
              {challenge === 'reset' ? (
                <input className="ink-input" type="password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="new password" required />
              ) : null}
              {notice ? <StickyNote label="a note from the ledger">{notice}</StickyNote> : null}
              <WaxSeal onClick={() => void submitChallenge({ preventDefault: () => {} } as FormEvent)} disabled={signingIn} label={challenge === 'forgot' ? 'Send' : 'Confirm'} title={challenge === 'forgot' ? 'Send reset code' : 'Confirm code'} />
            </form>
          ) : (
          <form onSubmit={handleSubmit} className="mt-7 flex flex-col gap-4">
            {isRegister ? (
              <div>
                <label
                  htmlFor="name"
                  className="mb-1 block font-hand text-lg text-dusty-text"
                >
                  what should we call you?
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder="Ada Ledger"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="ink-input"
                />
              </div>
            ) : null}

            <div>
              <label
                htmlFor="email"
                className="mb-1 block font-hand text-lg text-dusty-text"
              >
                your email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                placeholder="ada@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="ink-input"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1 block font-hand text-lg text-dusty-text"
              >
                your password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                required
                minLength={isRegister ? 8 : 1}
                maxLength={72}
                placeholder="••••••••"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="ink-input"
              />

              {isRegister ? (
                <p className="mt-1 text-xs text-ink-soft/80">
                  at least 8 characters, 72 bytes maximum
                </p>
              ) : null}
            </div>

            {error ? (
              <div role="alert">
                <StickyNote label="it did not work" tone="warn">
                  {error}
                </StickyNote>
              </div>
            ) : null}
            {notice ? <StickyNote label="a note from the ledger">{notice}</StickyNote> : null}

            <div className="mt-1 flex items-center justify-center gap-4">
              <WaxSeal
                onClick={() =>
                  void handleSubmit({ preventDefault: () => {} } as FormEvent)
                }
                disabled={signingIn}
                label={signingIn ? '…' : isRegister ? 'New' : 'Sign in'}
                title={isRegister ? 'Create the account' : 'Sign in'}
              />

            </div>
          </form>
          )}

          <hr className="dotted-rule my-6" />

          <p className="text-center text-sm text-ink-soft">
            {isRegister ? 'already keeping a ledger?' : 'no ledger yet?'}{' '}
            {!isRegister && !challenge ? <button
              type="button"
              onClick={() => {
                clearError()
                onSwitch()
              }}
              className="font-hand text-lg text-rust-text underline decoration-dashed underline-offset-4"
            >
              {isRegister ? 'sign in instead' : 'start one'}
            </button> : null}
          </p>
          {!isRegister && !challenge ? (
            <button type="button" onClick={() => { clearError(); setNotice(null); setChallenge('forgot') }} className="mt-3 block w-full text-center font-hand text-lg text-rust-text underline decoration-dashed underline-offset-4">
              forgot password?
            </button>
          ) : null}

          <p className="mt-4 text-center font-hand text-base text-ink-soft/70">
            Pennywise: small entries, kept faithfully, add up to a story.
          </p>
        </div>
      </div>
    </div>
  )
}