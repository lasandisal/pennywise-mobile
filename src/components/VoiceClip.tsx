/**
 * VoiceClip — native speech recognition + natural language entry for Pennywise.
 *
 * Uses expo-speech-recognition when running in a development/production native build,
 * and gracefully falls back to text input in Expo Go or devices without speech
 * recognition so typing a natural sentence still works everywhere.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import type {
  ExpoSpeechRecognitionErrorEvent,
  ExpoSpeechRecognitionResultEvent,
} from 'expo-speech-recognition'

import { ApiError, api } from '@/api/client'
import { useAppLock } from '@/context/AppLockContext'
import { useCurrency } from '@/context/CurrencyContext'
import { useOnline } from '@/hooks/useOnline'
import type { ReceiptDraft } from '@/types'
import { AppText } from './AppText'
import { Icon } from './Icons'
import { InkButton } from './InkButton'
import { PaperCard } from './PaperCard'
import { Stamp } from './Stamp'
import { StickyNote } from './StickyNote'
import { TextField } from './Controls'
import { colors, spacing } from '@/theme/native'

type RecordState = 'idle' | 'recording'
type SpeechModule = typeof import('expo-speech-recognition')['ExpoSpeechRecognitionModule']

function loadSpeechModule(): SpeechModule | null {
  try {
    // Lazy require avoids crashing Expo Go where the native module isn't bundled.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-speech-recognition') as typeof import('expo-speech-recognition')
    return mod.ExpoSpeechRecognitionModule ?? null
  } catch {
    return null
  }
}

const speechModule = loadSpeechModule()

export function VoiceClip({ onParsed }: { onParsed: (draft: ReceiptDraft) => void }) {
  const { suspendAutoLock } = useAppLock()
  const { display, options } = useCurrency()
  const isOnline = useOnline()
  const [available, setAvailable] = useState<boolean | null>(null)
  const [mocked, setMocked] = useState(false)
  const [recordState, setRecordState] = useState<RecordState>('idle')
  const [reading, setReading] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState<ReceiptDraft | null>(null)

  const sessionText = useRef('')
  const speechLockReleaseRef = useRef<(() => void) | null>(null)

  const releaseSpeechLock = useCallback(() => {
    speechLockReleaseRef.current?.()
    speechLockReleaseRef.current = null
  }, [])

  const isSupported = (code: string) => code.toUpperCase() in options
  const logFailure = (stage: string, caught: unknown) => {
    console.error(`[Pennywise][voice] ${stage} failed`, {
      status: caught instanceof ApiError ? caught.status : undefined,
      message: caught instanceof Error ? caught.message : String(caught),
    })
  }

  let nativeAvailable = false
  if (speechModule) {
    try {
      nativeAvailable = speechModule.isRecognitionAvailable()
    } catch {
      nativeAvailable = false
    }
  }

  useEffect(() => {
    if (!isOnline) return

    let cancelled = false

    api
      .voiceStatus()
      .then((response) => {
        if (cancelled) return
        setAvailable(response.data.configured)
        setMocked(Boolean(response.data.mocked))
      })
      .catch((caught: unknown) => {
        logFailure('status check', caught)
        if (!cancelled) setAvailable(false)
      })

    return () => {
      cancelled = true
    }
  }, [isOnline])

  useEffect(() => {
    if (!speechModule) return

    const startSub = speechModule.addListener('start', () => {
      console.info('[Pennywise][voice] speech recognition started')
      setRecordState('recording')
    })

    const endSub = speechModule.addListener('end', () => {
      console.info('[Pennywise][voice] speech recognition ended')
      releaseSpeechLock()
      setRecordState('idle')
    })

    const resultSub = speechModule.addListener(
      'result',
      (event: ExpoSpeechRecognitionResultEvent) => {
        const spoken = event.results[0]?.transcript ?? ''
        const combined = [sessionText.current, spoken].filter(Boolean).join(' ').trim()
        if (event.isFinal) {
          console.info('[Pennywise][voice] final speech result received', {
            transcriptLength: spoken.trim().length,
          })
        }
        setTranscript(combined)
        if (event.isFinal && spoken.trim()) {
          sessionText.current = combined
        }
      },
    )

    const errorSub = speechModule.addListener(
      'error',
      (event: ExpoSpeechRecognitionErrorEvent) => {
        console.error('[Pennywise][voice] speech recognition error', {
          code: event.error,
          message: event.message,
        })
        releaseSpeechLock()
        setRecordState('idle')
        if (event.error === 'no-speech') {
          setError('No speech was detected. Try speaking again or type below.')
        } else if (event.error !== 'aborted') {
          setError(event.message || 'Could not capture speech. Type below instead.')
        }
      },
    )

    return () => {
      startSub.remove()
      endSub.remove()
      resultSub.remove()
      errorSub.remove()
      releaseSpeechLock()
      try {
        speechModule.abort()
      } catch {
        // Already inactive.
      }
    }
  }, [releaseSpeechLock])

  const parseTranscript = useCallback(
    async (spoken: string) => {
      if (!isOnline) {
        setError('Turning speech into an entry requires an internet connection.')
        return
      }
      const trimmed = spoken.trim()

      if (!trimmed) {
        setError('Say or write something first.')
        return
      }

      setError(null)
      setReading(true)

      try {
        console.info('[Pennywise][voice] parsing started', {
          transcriptLength: trimmed.length,
          locale: 'en-US',
        })
        const startedAt = Date.now()
        const result = await api.parseVoice({
          transcript: trimmed,
          asOf: new Date().toISOString(),
          locale: 'en-US',
        })

        console.info('[Pennywise][voice] parsing completed', {
          durationMs: Date.now() - startedAt,
          confident: result.data.confident,
          mocked: result.data.mocked,
        })
        setDraft(result.data)
        onParsed(result.data)
      } catch (caught) {
        logFailure('parsing', caught)
        setError(
          caught instanceof ApiError
            ? caught.message
            : 'That dictation could not be understood. Try again.',
        )
      } finally {
        setReading(false)
      }
    },
    [isOnline, onParsed],
  )

  const startListening = useCallback(async () => {
    if (!speechModule || !nativeAvailable) {
      console.warn('[Pennywise][voice] speech recognition unavailable', {
        moduleLoaded: Boolean(speechModule),
      })
      setError(
        'Microphone dictation requires a development build on a supported device. Type your sentence below instead.',
      )
      return
    }

    // The microphone permission and speech recogniser are system surfaces. Hold
    // the auto-lock until the recogniser ends so returning to the form does not
    // raise the ledger seal over an entry that was already open.
    releaseSpeechLock()
    speechLockReleaseRef.current = suspendAutoLock()

    try {
      const permission = await speechModule.requestPermissionsAsync()
      if (!permission.granted) {
        console.warn('[Pennywise][voice] microphone permission denied')
        setError('Microphone access was denied. Type your sentence below instead.')
        releaseSpeechLock()
        setRecordState('idle')
        return
      }

      setError(null)
      setDraft(null)
      sessionText.current = transcript.trim()
      setRecordState('recording')
      speechModule.start({ lang: 'en-US', interimResults: true })
    } catch (caught) {
      logFailure('starting speech recognition', caught)
      setError('Could not start the microphone. Type your sentence below instead.')
      releaseSpeechLock()
      setRecordState('idle')
    }
  }, [nativeAvailable, releaseSpeechLock, suspendAutoLock, transcript])

  const stopListening = useCallback(() => {
    if (!speechModule) return
    try {
      speechModule.stop()
    } catch {
      // Already stopped.
    }
    releaseSpeechLock()
    setRecordState('idle')
  }, [releaseSpeechLock])

  const clearTranscript = useCallback(() => {
    stopListening()
    setTranscript('')
    setDraft(null)
    setError(null)
    sessionText.current = ''
  }, [stopListening])

  const trimmedText = transcript.trim()

  return (
    <View style={{ gap: spacing.md }}>
      <PaperCard
        tape="sage"
        tapePosition="top-right"
        tapeLabel="dictation"
        style={{ padding: spacing.lg, paddingTop: spacing.xxl, gap: spacing.md }}
      >
        <View style={{ gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Icon name="mic" size={18} color={colors.sageInk} />
            <AppText variant="subtitle">Speak it in</AppText>
          </View>
          <AppText variant="handSmall" tone="muted">
            say it naturally — &ldquo;I spent 1,500 rupees on dinner last night&rdquo;
          </AppText>
        </View>

        {mocked ? (
          <StickyNote label="demo mode" tone="warn">
            No model is connected, so readings are made up. Set OPENAI_API_KEY to
            switch it on.
          </StickyNote>
        ) : null}
        {!isOnline ? (
          <StickyNote label="offline" tone="warn">
            Voice parsing needs an internet connection. Your written transcript stays here.
          </StickyNote>
        ) : null}

        {!nativeAvailable ? (
          <StickyNote label="microphone unavailable here" tone="info">
            {speechModule
              ? 'This device does not support speech recognition. Type your sentence below instead.'
              : 'Live microphone dictation requires a development build (not Expo Go). Type your sentence below to try it now.'}
          </StickyNote>
        ) : null}

        {available === false ? (
          <StickyNote label="not set up yet" tone="warn">
            Dictation needs an OPENAI_API_KEY in the backend&apos;s .env, or RECEIPT_MOCK=true
            for a walkthrough with made-up readings.
          </StickyNote>
        ) : null}

        {/* Recording controls */}
        <View style={styles.recordingRow}>
          {recordState === 'idle' ? (
            <>
              <InkButton
                variant="primary"
                icon="mic"
                onPress={() => void startListening()}
                disabled={reading || available === false || !nativeAvailable}
              >
                Speak
              </InkButton>
              <AppText variant="handSmall" tone="muted" style={{ flexShrink: 1 }}>
                {nativeAvailable ? 'Tap to start speaking' : 'Use the text box below'}
              </AppText>
            </>
          ) : (
            <>
              <View style={styles.liveDot} />
              <AppText variant="handSmall" tone="burgundy" style={{ flex: 1 }}>
                listening…
              </AppText>
              <InkButton onPress={stopListening} disabled={reading}>
                Stop
              </InkButton>
            </>
          )}
        </View>

        {/* Editable transcript / manual sentence box */}
        <TextField
          label="What you said (or type it)"
          maxLength={1000}
          value={transcript}
          onChangeText={(text) => {
            sessionText.current = text
            setTranscript(text)
          }}
          placeholder="I spent 1,500 rupees on dinner last night"
          editable={!reading}
          multiline
        />

        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <InkButton
            variant="primary"
            icon="sparkle"
            onPress={() => void parseTranscript(trimmedText)}
            disabled={!isOnline || reading || available === false || !trimmedText}
            style={{ flex: 1 }}
          >
            {reading ? 'Reading…' : 'Turn into entry'}
          </InkButton>
          {trimmedText ? (
            <InkButton onPress={clearTranscript} disabled={reading}>
              Clear
            </InkButton>
          ) : null}
        </View>

        {error ? (
          <StickyNote label="could not hear it" tone="warn">
            {error}
          </StickyNote>
        ) : null}

        {draft && !isSupported(draft.currency) ? (
          <StickyNote label="currency not supported" tone="warn">
            Pennywise cannot store {draft.currency} yet, so the form has been set to{' '}
            {display}. Check the amount before pinning it.
          </StickyNote>
        ) : draft ? (
          <StickyNote label={draft.mocked ? 'demo reading' : 'heard you'} tone="info">
            {draft.mocked
              ? 'DEMO reading — check the form, then pin it.'
              : 'Draft filled in — check it before pinning.'}
          </StickyNote>
        ) : null}

        {draft && !draft.confident ? (
          <StickyNote label="amount not found" tone="warn">
            The amount could not be heard clearly, so it has been left blank for you to fill in.
          </StickyNote>
        ) : null}

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <AppText variant="caption">nothing is saved until you pin it</AppText>
          <Stamp tone="sage">spoken</Stamp>
        </View>
      </PaperCard>
    </View>
  )
}

const styles = {
  recordingRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    flexWrap: 'wrap' as const,
    gap: spacing.sm,
  },
  liveDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: colors.burgundy,
  },
}
