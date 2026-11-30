import { useCallback, useState } from 'react'
import {
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'

import { ApiError, api } from '../api/client'
import { useCurrency } from '../context/CurrencyContext'
import type { ReceiptDraft } from '../types'
import { InkButton, PaperCard, StickyNote } from './ui'
import { colors, fonts, spacing } from '../theme/native'

/**
 * A wax-seal microphone: dictate a transaction, then confirm it in the pin form.
 *
 * Speech recognition on native uses expo-speech-recognition. This screen provides the
 * UI for entering a transcript (spoken or typed) and turning it into a ledger entry.
 */
export function VoiceClip({ onParsed }: { onParsed: (draft: ReceiptDraft) => void }) {
  const { display, options } = useCurrency()
  const [available, setAvailable] = useState<boolean | null>(null)
  const [mocked, setMocked] = useState(false)
  const [reading, setReading] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [written, setWritten] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState<ReceiptDraft | null>(null)

  const isSupported = (code: string) => code.toUpperCase() in options

  useCallback(async () => {
    try {
      const response = await api.voiceStatus()
      setAvailable(response.data.configured)
      setMocked(Boolean(response.data.mocked))
    } catch {
      setAvailable(false)
    }
  }, [])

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

  const handleSpeakPress = () => {
    // Speech recognition integration point — expo-speech-recognition can be wired here
    setError('Speech recognition on native requires expo-speech-recognition setup. Type instead.')
  }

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
          <InkButton onPress={handleSpeakPress} disabled={reading || available === false}>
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
