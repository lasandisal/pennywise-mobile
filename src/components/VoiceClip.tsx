/**
 * VoiceClip — native speech recognition for Pennywise.
 *
 * Uses expo-speech-recognition to dictate a transaction, then confirm it in the
 * pin form. Speech stays on the device; only the transcript is sent to the same
 * draft parser the receipt clip uses, so a misheard “fifteen hundred” is never
 * pinned unseen.
 *
 * Flow: click Speak → recording shows → Pause / Resume / Stop → review the
 * transcript → Turn into entry. You can also type instead of speaking. Nothing is
 * sent until you press “Turn into entry”.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition'

import { ApiError, api } from '../api/client'
import { useCurrency } from '../context/CurrencyContext'
import type { ReceiptDraft } from '../types'
import { InkButton, PaperCard, StickyNote } from './ui'
import { colors, fonts, spacing } from '../theme/native'

type RecordState = 'idle' | 'recording' | 'paused'

export function VoiceClip({ onParsed }: { onParsed: (draft: ReceiptDraft) => void }) {
  const { display, options } = useCurrency()
  const [available, setAvailable] = useState<boolean | null>(null)
  const [mocked, setMocked] = useState(false)
  const [recordState, setRecordState] = useState<RecordState>('idle')
  const [reading, setReading] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [written, setWritten] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState<ReceiptDraft | null>(null)

  const sessionText = useRef('')

  const isSupported = (code: string) => code.toUpperCase() in options

  // Check whether voice recognition is configured on the backend.
  useEffect(() => {
    let cancelled = false

    api
      .voiceStatus()
      .then((response) => {
        if (cancelled) return
        setAvailable(response.data.configured)
        setMocked(Boolean(response.data.mocked))
      })
      .catch(() => {
        if (!cancelled) setAvailable(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  // Check native speech recognition availability on mount (synchronous in SDK 58).
  useEffect(() => {
    let cancelled = false

    const isAvailable = ExpoSpeechRecognitionModule.isRecognitionAvailable()
    if (!cancelled && !isAvailable) {
      setError('This device does not support speech recognition. Type instead.')
    }

    return () => {
      cancelled = true
    }
  }, [])

  // Listen for final speech results.
  useSpeechRecognitionEvent('result', (event) => {
    const text = event.results[0]?.transcript ?? ''
    sessionText.current = text
    setTranscript(text)
    setRecordState('idle')
  })

  // Listen for speech recognition errors.
  useSpeechRecognitionEvent('error', (event: any) => {
    console.warn('Speech recognition error:', error)
    setRecordState('idle')
    if (event.error === 'not-allowed') {
      setError('Microphone access was denied. Type instead.')
    } else if (event.error === 'no-speech') {
      setError("I didn't hear anything. Try speaking louder, or type instead.")
    } else if (event.error === 'audio-capture') {
      setError('No microphone found. Plug one in, or type instead.')
    } else if (event.error === 'service-not-allowed') {
      setError('Speech recognition is not allowed on this page. Type instead.')
    } else if (event.error === 'aborted') {
      // User stopped it — expected, no error message.
      setRecordState('idle')
    } else {
      setError('Listening failed. Type the sentence instead.')
      setRecordState('idle')
    }
  })

  // Listen for when recognition starts.
  useSpeechRecognitionEvent('speechstart', () => {
    setRecordState('recording')
  })

  // Listen for when recognition ends.
  useSpeechRecognitionEvent('speechend', () => {
    setRecordState('idle')
  })

  const startListening = useCallback(async () => {
    try {
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync()
      if (permission.status !== 'granted') {
        setError('Microphone access was denied. Type instead.')
        setRecordState('idle')
        return
      }

      setError(null)
      setDraft(null)
      setTranscript('')
      sessionText.current = ''
      setRecordState('recording')

      ExpoSpeechRecognitionModule.start({
        lang: 'en-US',
      })
    } catch {
      setError('Could not start the microphone. Type the sentence instead.')
      setRecordState('idle')
    }
  }, [])

  const stopListening = useCallback(async () => {
    try {
      ExpoSpeechRecognitionModule.stop()
    } catch {
      /* already stopped */
    }
    setRecordState('idle')
  }, [])

  const clearTranscript = useCallback(() => {
    stopListening()
    setTranscript('')
    setWritten('')
    setDraft(null)
    setError(null)
    sessionText.current = ''
    setRecordState('idle')
  }, [stopListening])

  const parseTranscript = useCallback(
    async (spoken: string) => {
      const trimmed = spoken.trim()

      if (!trimmed) {
        setError('Say or write something first.')
        return
      }

      setError(null)
      setReading(true)

      try {
        const result = await api.parseVoice({
          transcript: trimmed,
          asOf: new Date().toISOString(),
          locale: 'en-US',
        })

        setDraft(result.data)
        onParsed(result.data)
      } catch (caught) {
        setError(
          caught instanceof ApiError
            ? caught.message
            : 'That dictation could not be understood. Try again.',
        )
      } finally {
        setReading(false)
      }
    },
    [onParsed],
  )

  const spokenOrWritten = transcript.trim() || written.trim()

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.parchment }}
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
    >
      <StatusBar barStyle="auto" />

      <PaperCard
        tilt={-0.4}
        tape="rust"
        tapePosition="top-left"
        tapeLabel="wax seal"
        style={{ padding: spacing.lg }}
      >
        <Text style={{
          fontFamily: fonts.systemDisplay,
          fontSize: 18,
          fontWeight: 'bold',
          color: colors.ink,
        }}>
          Speak it in
        </Text>

        <Text style={{ marginTop: 4, fontFamily: fonts.systemHand, fontSize: 16, color: colors.dustyText }}>
          Say it naturally — “I spent 1,500 rupees on dinner last night”
        </Text>

        {mocked ? (
          <StickyNote label="demo mode" tone="warn">
            No model is connected, so readings are made up. Set OPENAI_API_KEY to
            switch it on.
          </StickyNote>
        ) : null}

        {/* ── recording controls ── */}
        <View style={{ marginTop: spacing.lg }}>
          {recordState === 'idle' && (
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <InkButton
                onPress={startListening}
                disabled={reading || available === false}
              >
                Speak
              </InkButton>
              <Text style={{
                fontSize: 12,
                color: `${colors.inkSoft}b3`,
                fontFamily: fonts.systemHand,
              }}>
                {available === false
                  ? 'Microphone unavailable — type instead'
                  : 'Tap to start speaking'}
              </Text>
            </View>
          )}

          {recordState === 'recording' && (
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Text style={{
                fontSize: 16,
                color: colors.rustText,
                fontFamily: fonts.systemHand,
              }}>
                ● recording…
              </Text>
              <InkButton onPress={stopListening} disabled={reading}>
                Stop
              </InkButton>
            </View>
          )}

          {recordState === 'paused' && (
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Text style={{ fontSize: 16, color: colors.inkSoft, fontFamily: fonts.systemHand }}>
                Paused
              </Text>
              <InkButton onPress={startListening} disabled={reading}>
                Resume
              </InkButton>
              <InkButton onPress={stopListening} disabled={reading}>
                Stop
              </InkButton>
              <InkButton onPress={clearTranscript} disabled={reading}>
                Clear
              </InkButton>
            </View>
          )}
        </View>

        {/* ── transcript / write ── */}
        <View style={{ marginTop: spacing.lg }}>
          <Text style={{
            fontFamily: fonts.systemHand,
            fontSize: 14,
            color: colors.dustyText,
          }}>
            What you said
          </Text>
          <TextInput
            maxLength={1000}
            value={transcript}
            onChangeText={setTranscript}
            placeholder="I spent 1,500 rupees on dinner last night"
            style={{
              borderBottomWidth: 1.5,
              borderColor: `${colors.ink}75`,
              paddingVertical: 8,
              fontSize: 14,
              color: colors.ink,
              fontFamily: fonts.systemBody,
              minHeight: 100,
              textAlignVertical: 'top',
            }}
            placeholderTextColor={`${colors.inkSoft}88`}
            editable={!reading}
            multiline
          />

          <Text style={{ marginTop: spacing.sm, fontSize: 12, color: `${colors.inkSoft}b3`, fontFamily: fonts.systemHand }}>
            Or type it instead:
          </Text>
          <TextInput
            maxLength={1000}
            value={written}
            onChangeText={setWritten}
            placeholder="Type the sentence…"
            style={{
              borderBottomWidth: 1.5,
              borderColor: `${colors.ink}75`,
              paddingVertical: 8,
              fontSize: 14,
              color: colors.ink,
              fontFamily: fonts.systemBody,
              minHeight: 60,
              textAlignVertical: 'top',
            }}
            placeholderTextColor={`${colors.inkSoft}88`}
            editable={!reading}
            multiline
          />
        </View>

        <View style={{ marginTop: spacing.lg, flexDirection: 'row', gap: spacing.sm }}>
          <InkButton
            onPress={() => void parseTranscript(spokenOrWritten)}
            disabled={reading || available === false || !spokenOrWritten}
          >
            {reading ? 'Reading…' : 'Turn into entry'}
          </InkButton>
        </View>

        {available === false ? (
          <StickyNote label="not set up yet" tone="warn">
            Dictation needs an OPENAI_API_KEY in the backend&apos;s .env, or RECEIPT_MOCK=true
            for a walkthrough with made-up readings.
          </StickyNote>
        ) : null}

        {error ? (
          <StickyNote label="could not hear it" tone="warn">{error}</StickyNote>
        ) : null}

        {draft && !isSupported(draft.currency) ? (
          <StickyNote label="currency not supported" tone="warn">
            Pennywise cannot store {draft.currency} yet, so the form has been set to
            {display}. Check the amount before pinning it.
          </StickyNote>
        ) : draft ? (
          <StickyNote label={draft.mocked ? 'demo reading' : 'heard you'} tone="info">
            {draft.mocked
              ? 'DEMO reading — check the form, then pin it.'
              : 'Draft filled in beside — check it before pinning.'}
          </StickyNote>
        ) : null}

        {draft && !draft.confident ? (
          <StickyNote label="amount not found" tone="warn">
            The amount could not be heard clearly, so it has been left blank for you to fill in.
          </StickyNote>
        ) : null}
      </PaperCard>
    </ScrollView>
  )
}
