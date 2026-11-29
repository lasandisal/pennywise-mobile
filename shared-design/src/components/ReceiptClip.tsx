import { useCallback, useEffect, useRef, useState } from 'react'

import { ApiError, api } from '../api/client'
import { useCurrency } from '../context/CurrencyContext'
import type { ReceiptDraft } from '../types'
import { InkButton, PaperCard, StickyNote, WashiTape } from './ui'

/** Rejected before upload, so a huge photo never leaves the device. */
const MAX_IMAGE_BYTES = 4 * 1024 * 1024

interface ReceiptClipProps {
  /** A finished draft pre-fills the pin-a-new-entry form. */
  onParsed: (draft: ReceiptDraft) => void
}

/** Reads a File into a data URL, downscaling first so phone photos stay reasonable. */
async function fileToDataUrl(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('That file could not be read.'))
    reader.onload = () => resolve(String(reader.result))
    reader.readAsDataURL(file)
  })

  // Phone cameras produce 4-8 MB files. Downscaling in the browser costs nothing and
  // keeps both the upload and the model's token bill down; receipts are still perfectly
  // legible at 1600px on the long edge.
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image()
    element.onerror = () => reject(new Error('That image could not be opened.'))
    element.onload = () => resolve(element)
    element.src = dataUrl
  })

  const MAX_EDGE = 1600
  const scale = Math.min(1, MAX_EDGE / Math.max(image.width, image.height))

  if (scale === 1 && dataUrl.length < MAX_IMAGE_BYTES * 1.4) {
    return dataUrl
  }

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)

  const context = canvas.getContext('2d')

  if (!context) {
    return dataUrl
  }

  context.drawImage(image, 0, 0, canvas.width, canvas.height)

  return canvas.toDataURL('image/jpeg', 0.85)
}

/**
 * A scrapbook clipping you can drop a receipt or a photo of a handwritten note onto.
 *
 * The result only ever PRE-FILLS the form — nothing is saved until the person looks at
 * it and pins it. A vision model can misread a total, and a ledger should never accept
 * a figure nobody checked.
 */
export function ReceiptClip({ onParsed }: ReceiptClipProps) {
  const { display, options } = useCurrency()
  const [available, setAvailable] = useState<boolean | null>(null)
  const [mocked, setMocked] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [hint, setHint] = useState('')
  const [reading, setReading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState<ReceiptDraft | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  /** Whether Pennywise can actually store this code, not merely recognise it. */
  const isSupported = (code: string) => code.toUpperCase() in options

  useEffect(() => {
    let cancelled = false

    api
      .receiptStatus()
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

  const reset = useCallback(() => {
    setPreview(null)
    setDraft(null)
    setError(null)
    setHint('')
    if (inputRef.current) inputRef.current.value = ''
  }, [])

  async function handleFile(file: File | undefined) {
    if (!file) return

    setError(null)
    setDraft(null)

    if (!file.type.startsWith('image/')) {
      setError('That is not an image. A photo of the receipt works best.')
      return
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setError('That photo is too large. Try a smaller one.')
      return
    }

    try {
      setReading(true)
      const dataUrl = await fileToDataUrl(file)

      setPreview(dataUrl)

      const result = await api.parseReceipt(dataUrl, hint || undefined)

      setDraft(result.data)
      onParsed(result.data)
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'The receipt could not be read. Try a clearer photo.',
      )
    } finally {
      setReading(false)
    }
  }

  // The card is always rendered. Hiding it entirely meant someone could not tell
  // whether the feature was missing, broken, or simply not set up yet.
  return (
    <PaperCard
      tilt={0.6}
      tape="dusty"
      tapePosition="top-right"
      tapeLabel="clipping"
      className="p-4 sm:p-5"
    >
      <h2 className="font-display text-lg font-bold text-ink">
        Read a receipt for me
      </h2>

      <p className="mt-0.5 font-hand text-base text-dusty-text">
        drop in a photo — a printed receipt or your own handwriting
      </p>

      {mocked ? (
        <div className="mt-3">
          <StickyNote label="demo mode" tone="warn">
            No model is connected, so readings are made up. Everything else — upload,
            prefill, saving — is real. Set <b>OPENAI_API_KEY</b> to switch it on.
          </StickyNote>
        </div>
      ) : null}

      {/* The file input is the button, so the system camera opens on a phone. */}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        aria-label="Choose a receipt photo"
        disabled={available === false}
        onChange={(event) => void handleFile(event.target.files?.[0])}
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <InkButton
          onClick={() => inputRef.current?.click()}
          disabled={reading || available === false}
          className="text-sm"
        >
          {reading ? 'Reading…' : 'Choose a photo'}
        </InkButton>

        {preview ? (
          <InkButton onClick={reset} disabled={reading} className="text-sm">
            Clear
          </InkButton>
        ) : null}
      </div>

      {available === false ? (
        <div className="mt-4">
          <StickyNote label="not set up yet" tone="warn">
            Reading receipts needs an <b>OPENAI_API_KEY</b> in the backend&apos;s
            <b> .env</b>. Add one and restart, or set <b>RECEIPT_MOCK=true</b> to try
            the flow with made-up readings.
          </StickyNote>
        </div>
      ) : null}

      {/* An extra clue measurably helps on handwriting, where the pixels are ambiguous. */}
      <div className="mt-3">
        <label htmlFor="receipt-hint" className="mb-1 block font-hand text-base text-dusty-text">
          anything to add? (optional)
        </label>

        <input
          id="receipt-hint"
          type="text"
          maxLength={200}
          placeholder="dinner with friends"
          value={hint}
          onChange={(event) => setHint(event.target.value)}
          className="ink-input text-sm"
        />
      </div>

      {preview ? (
        <figure className="mt-4">
          <div className="polaroid relative overflow-hidden p-2 pt-6">
            <WashiTape colour="sage" position="top-centre" rotate={-3}>
              {reading ? 'reading…' : draft ? 'read' : 'not yet read'}
            </WashiTape>

            <img
              src={preview}
              alt="The receipt you chose"
              className={`max-h-56 w-full object-contain ${
                reading ? 'opacity-60' : ''
              }`}
            />
          </div>

          <figcaption className="mt-1.5 text-center font-hand text-base text-dusty-text">
            {reading
              ? 'reading the numbers…'
              : draft
                ? draft.mocked
                  ? 'DEMO reading — check the form, then pin it'
                  : 'draft filled in beside — check it before pinning'
                : 'not read yet'}
          </figcaption>
        </figure>
      ) : null}

      {error ? (
        <div className="mt-4">
          <StickyNote label="could not read it" tone="warn">
            {error}
          </StickyNote>
        </div>
      ) : null}

      {draft && !isSupported(draft.currency) ? (
        <div className="mt-4">
          <StickyNote label="currency not supported" tone="warn">
            Pennywise cannot store <b>{draft.currency}</b> yet, so the form has been set
            to <b>{display}</b>. Check the amount before pinning it.
          </StickyNote>
        </div>
      ) : draft && draft.currency !== display ? (
        <div className="mt-4">
          <StickyNote label="read from the receipt" tone="info">
            This looks like it was paid in <b>{draft.currency}</b>, so the form is set
            to record it that way while your pages read <b>{display}</b>. Change the
            currency in the form if that is not right.
          </StickyNote>
        </div>
      ) : null}

      {draft && !draft.confident ? (
        <div className="mt-4">
          <StickyNote label="amount not found" tone="warn">
            The amount could not be read from the photo, so it has been left blank for
            you to fill in. Everything else was filled in.
          </StickyNote>
        </div>
      ) : null}
    </PaperCard>
  )
}