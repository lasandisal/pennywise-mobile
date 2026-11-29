import { useCallback, useEffect, useRef, useState } from 'react'

import { ApiError, api } from '../api/client'
import { useCurrency } from '../context/CurrencyContext'
import type { ReceiptDraft } from '../types'
import { InkButton, PaperCard, StickyNote } from './ui'

interface VoiceClipProps {
  onParsed: (draft: ReceiptDraft) => void
}

interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: { error?: string }) => void) | null
  onend: (() => void) | null
  onstart: (() => void) | null
  start: () => void
  stop: () => void
}

interface SpeechRecognitionEventLike {
  resultIndex: number
  results: ArrayLike<{
    isFinal: boolean
    0: { transcript: string }
  }>
}

function getSpeechCtor(): (new () => SpeechRecognitionLike) | null {
  const candidate = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike
    webkitSpeechRecognition?: new () => SpeechRecognitionLike
  }
  return candidate.SpeechRecognition ?? candidate.webkitSpeechRecognition ?? null
}

type RecordState = 'idle' | 'recording' | 'paused'

/**
 * A wax-seal microphone: dictate a transaction, then confirm it in the pin form.
 *
 * Speech stays in the browser. Only the transcript is sent to the same draft parser
 * the receipt clip uses, so a misheard "fifteen hundred" is never pinned unseen.
 *
 * Flow: click Speak → recording shows → Pause / Resume / Stop → review the transcript
 * → Turn into entry. You can also type instead of speaking. Nothing is sent until you
 * press "Turn into entry".
 *
 * Browser notes: the Web Speech API only works on localhost/HTTPS, and only in
 * Chrome/Edge/Safari. Firefox does not support it — type instead.
 */
export function VoiceClip({ onParsed }: VoiceClipProps) {
  const { display, options } = useCurrency()
  const [available, setAvailable] = useState<boolean | null>(null)
  const [mocked, setMocked] = useState(false)
  const [recordState, setRecordState] = useState<RecordState>('idle')
  const [reading, setReading] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [written, setWritten] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState<ReceiptDraft | null>(null)

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  /** Text accumulated across pause/resume within one speaking session. */
  const sessionText = useRef('')
  /** True between recognition.start() and onstart() — tells us the mic actually opened. */
  const hasStarted = useRef(false)
  /** True when the user explicitly clicked Pause or Stop. */
  const userStopped = useRef(false)
  const SpeechCtor = getSpeechCtor()

  const isSupported = (code: string) => code.toUpperCase() in options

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
      stopRecognition()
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
          locale: navigator.language,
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

  /** Fully tears down the active recognition, if any. */
  function stopRecognition() {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {
        /* already stopped */
      }
      recognitionRef.current = null
    }
    hasStarted.current = false
    userStopped.current = false
  }

  function buildRecognition(): SpeechRecognitionLike {
    const Ctor = SpeechCtor
    if (!Ctor) throw new Error('Speech recognition not supported')

    const recognition = new Ctor()
    try {
      recognition.lang = navigator.language || 'en-US'
    } catch {
      /* fall back to default */
    }
    recognition.continuous = true
    recognition.interimResults = true

    recognition.onstart = () => {
      hasStarted.current = true
    }

    recognition.onresult = (event) => {
      let interim = ''

      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const piece = event.results[index]

        if (!piece) continue

        if (piece.isFinal) {
          sessionText.current = `${sessionText.current} ${piece[0].transcript}`
            .trim()
            .replace(/\s+/g, ' ')
        } else {
          interim = `${interim} ${piece[0].transcript}`.trim()
        }
      }

      setTranscript(`${sessionText.current} ${interim}`.trim().replace(/\s+/g, ' '))
    }

    recognition.onerror = (event) => {
      stopRecognition()

      if (event.error === 'not-allowed') {
        setError(
          'Microphone access was blocked. Click the blocked-mic icon in the address bar, allow it, then try again — or type instead.',
        )
        setRecordState('idle')
      } else if (event.error === 'no-speech') {
        setError("I didn't hear anything. Try speaking louder, or type instead.")
        setRecordState('idle')
      } else if (event.error === 'audio-capture') {
        setError('No microphone found. Plug one in, or type instead.')
        setRecordState('idle')
      } else if (event.error === 'service-not-allowed') {
        setError('Speech recognition is not allowed on this page. Type instead.')
        setRecordState('idle')
      } else if (event.error === 'aborted') {
        // User stopped it — expected, no error message.
        setRecordState('idle')
      } else {
        setError('Listening failed. Type the sentence instead.')
        setRecordState('idle')
      }
    }

    recognition.onend = () => {
      // The ref is already nulled by stopRecognition() when the user stops.
      // If it's still here, the browser ended recognition on its own.
      if (recognitionRef.current) {
        recognitionRef.current = null
      }

      if (!hasStarted.current) {
        // The browser ended recognition before it ever started listening.
        setRecordState('idle')
        setError(
          "The microphone didn't start. Check that you're on http://localhost:5173 (not a LAN IP), allow microphone access, then try again — or type instead.",
        )
      } else if (!userStopped.current) {
        // Spontaneous end after starting — browser gave up waiting for speech.
        setRecordState('idle')
        setError(
          "The microphone stopped before I could hear anything. Try again, or type instead.",
        )
      }
      // If userStopped is true, the UI already moved to paused/idle optimistically.
      hasStarted.current = false
      userStopped.current = false
    }

    return recognition
  }

  function startFresh() {
    if (!SpeechCtor) {
      setError('This browser cannot listen. Type the sentence instead.')
      return
    }

    stopRecognition()

    setError(null)
    setDraft(null)
    setTranscript('')
    setWritten('')
    sessionText.current = ''
    setRecordState('recording')

    const recognition = buildRecognition()
    recognitionRef.current = recognition

    try {
      recognition.start()
    } catch {
      stopRecognition()
      setRecordState('idle')
      setError('Could not start the microphone. Type the sentence instead.')
    }
  }

  function pauseRecording() {
    if (!recognitionRef.current) return
    userStopped.current = true
    try {
      recognitionRef.current.stop()
    } catch {
      /* already stopped */
    }
    recognitionRef.current = null
    setRecordState('paused')
  }

  function resumeRecording() {
    if (!SpeechCtor) return

    stopRecognition()
    setRecordState('recording')
    // Keep sessionText so the resumed segment appends to what we already have.

    const recognition = buildRecognition()
    recognitionRef.current = recognition

    try {
      recognition.start()
    } catch {
      stopRecognition()
      setRecordState('idle')
      setError('Could not resume the microphone. Type the sentence instead.')
    }
  }

  function stopRecording() {
    if (!recognitionRef.current) return
    userStopped.current = true
    try {
      recognitionRef.current.stop()
    } catch {
      /* already stopped */
    }
    recognitionRef.current = null
    setRecordState('idle')
  }

  function clearTranscript() {
    stopRecognition()
    setTranscript('')
    setWritten('')
    setDraft(null)
    setError(null)
    sessionText.current = ''
    setRecordState('idle')
  }

  const spokenOrWritten = transcript.trim() || written.trim()

  return (
    <PaperCard
      tilt={-0.4}
      tape="rust"
      tapePosition="top-left"
      tapeLabel="wax seal"
      className="p-4 sm:p-5"
    >
      <h2 className="font-display text-lg font-bold text-ink">Speak it in</h2>

      <p className="mt-0.5 font-hand text-base text-dusty-text">
        Say it naturally — “I spent 1,500 rupees on dinner last night”
      </p>

      {mocked ? (
        <div className="mt-3">
          <StickyNote label="demo mode" tone="warn">
            No model is connected, so readings are made up. Set <b>OPENAI_API_KEY</b> to
            switch it on.
          </StickyNote>
        </div>
      ) : null}

      {/* ── recording controls ── */}
      <div className="mt-4">
        {recordState === 'idle' && (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={startFresh}
              disabled={reading || available === false}
              className="wax-seal"
              title="Start speaking"
              aria-label="Start speaking"
            >
              Speak
            </button>
            <span className="text-[0.75rem] text-ink-soft/70 font-hand">
              {available === false
                ? 'microphone unavailable — type instead'
                : 'click to start speaking'}
            </span>
          </div>
        )}

        {recordState === 'recording' && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-hand text-lg text-rust-text animate-pulse">
              ● recording…
            </span>
            <button
              type="button"
              onClick={pauseRecording}
              disabled={reading}
              className="ink-btn text-sm"
              title="Pause recording"
            >
              Pause
            </button>
            <button
              type="button"
              onClick={stopRecording}
              disabled={reading}
              className="ink-btn text-sm ink-btn-primary"
              title="Stop recording"
            >
              Stop
            </button>
          </div>
        )}

        {recordState === 'paused' && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-hand text-lg text-ink-soft">paused</span>
            <button
              type="button"
              onClick={resumeRecording}
              disabled={reading}
              className="ink-btn text-sm"
              title="Resume recording"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={stopRecording}
              disabled={reading}
              className="ink-btn text-sm ink-btn-primary"
              title="Stop recording"
            >
              Stop
            </button>
            <button
              type="button"
              onClick={clearTranscript}
              disabled={reading}
              className="text-[0.75rem] text-ink-soft/70 font-hand underline decoration-dashed underline-offset-2 hover:text-ink"
              title="Clear transcript"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* ── transcript / write ── */}
      <div className="mt-4">
        <div className="flex items-baseline justify-between gap-2">
          <label
            htmlFor="voice-transcript"
            className="mb-1 block font-hand text-base text-dusty-text"
          >
            what you said
          </label>
        </div>

        <textarea
          id="voice-transcript"
          rows={3}
          maxLength={1000}
          value={transcript}
          onChange={(event) => setTranscript(event.target.value)}
          placeholder="I spent 1,500 rupees on dinner last night"
          className="ink-input min-h-[4.5rem] resize-y text-sm"
          disabled={reading}
        />

        <p className="mt-2 text-[0.75rem] text-ink-soft/70 font-hand">
          Or type it instead:
        </p>

        <textarea
          rows={2}
          maxLength={1000}
          value={written}
          onChange={(event) => setWritten(event.target.value)}
          placeholder="Type the sentence…"
          className="ink-input resize-y text-sm"
          disabled={reading}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <InkButton
          onClick={() => void parseTranscript(spokenOrWritten)}
          disabled={reading || available === false || !spokenOrWritten}
          className="text-sm"
        >
          {reading ? 'Reading…' : 'Turn into entry'}
        </InkButton>

        {recordState !== 'idle' && transcript.trim() && (
          <button
            type="button"
            onClick={clearTranscript}
            disabled={reading}
            className="text-[0.75rem] text-ink-soft/70 font-hand underline decoration-dashed underline-offset-2 hover:text-ink"
            title="Clear transcript"
          >
            Clear transcript
          </button>
        )}
      </div>

      {!SpeechCtor ? (
        <div className="mt-4">
          <StickyNote label="no microphone here" tone="info">
            Chrome and Edge can listen. Elsewhere, type the sentence and press “Turn into
            entry”.
          </StickyNote>
        </div>
      ) : null}

      {available === false ? (
        <div className="mt-4">
          <StickyNote label="not set up yet" tone="warn">
            Dictation needs an <b>OPENAI_API_KEY</b> in the backend&apos;s <b> .env</b>, or
            <b>RECEIPT_MOCK=true</b> for a walkthrough with made-up readings.
          </StickyNote>
        </div>
      ) : null}

      {error ? (
        <div className="mt-4">
          <StickyNote label="could not hear it" tone="warn">{error}</StickyNote>
        </div>
      ) : null}

      {draft && !isSupported(draft.currency) ? (
        <div className="mt-4">
          <StickyNote label="currency not supported" tone="warn">
            Pennywise cannot store <b>{draft.currency}</b> yet, so the form has been set
            to <b>{display}</b>. Check the amount before pinning it.
          </StickyNote>
        </div>
      ) : draft ? (
        <div className="mt-4">
          <StickyNote label={draft.mocked ? 'demo reading' : 'heard you'} tone="info">
            {draft.mocked
              ? 'DEMO reading — check the form, then pin it.'
              : 'Draft filled in beside — check it before pinning.'}
          </StickyNote>
        </div>
      ) : null}

      {draft && !draft.confident ? (
        <div className="mt-4">
          <StickyNote label="amount not found" tone="warn">
            The amount could not be heard clearly, so it has been left blank for you to
            fill in.
          </StickyNote>
        </div>
      ) : null}
    </PaperCard>
  )
}
