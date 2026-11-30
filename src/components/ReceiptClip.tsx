import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Image,
} from 'react-native'
import * as ImagePicker from 'expo-image-picker'

import { ApiError, api } from '../api/client'
import { useCurrency } from '../context/CurrencyContext'
import type { ReceiptDraft } from '../types'
import { InkButton, PaperCard, StickyNote, WashiTape } from './ui'
import { colors, fonts, spacing } from '../theme/native'

/** Rejected before upload, so a huge photo never leaves the device. */
const MAX_IMAGE_BYTES = 4 * 1024 * 1024

interface ReceiptClipProps {
  /** A finished draft pre-fills the pin-a-new-entry form. */
  onParsed: (draft: ReceiptDraft) => void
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
  }, [])

  async function pickImage() {
    // Request camera roll permission
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (permissionResult.granted !== true) {
      setError('Photo library access is required to pick a receipt.')
      return
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: false,
      aspect: [4, 3],
      quality: 0.8,
      base64: true,
    })

    if (result.canceled || !result.assets?.[0]) return

    const asset = result.assets[0]
    if (!asset.base64) return

    const fileSize = (asset.base64.length * 3) / 4
    if (fileSize > MAX_IMAGE_BYTES) {
      setError('That photo is too large. Try a smaller one.')
      return
    }

    setError(null)
    setDraft(null)
    setReading(true)

    try {
      setPreview(`data:image/jpeg;base64,${asset.base64}`)

      const result = await api.parseReceipt(
        `data:image/jpeg;base64,${asset.base64}`,
        hint || undefined,
      )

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
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.parchment }}
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
    >
      <StatusBar barStyle="auto" />

      <PaperCard
        tilt={0.6}
        tape="dusty"
        tapePosition="top-right"
        tapeLabel="clipping"
        style={{ padding: spacing.lg }}
      >
        <Text style={{
          fontFamily: fonts.systemDisplay,
          fontSize: 18,
          fontWeight: 'bold',
          color: colors.ink,
        }}>
          Read a receipt for me
        </Text>

        <Text style={{ marginTop: 4, fontFamily: fonts.systemHand, fontSize: 16, color: colors.dustyText }}>
          Drop in a photo — a printed receipt or your own handwriting
        </Text>

        {mocked ? (
          <StickyNote label="demo mode" tone="warn">
            No model is connected, so readings are made up. Everything else — upload,
            prefill, saving — is real. Set OPENAI_API_KEY to switch it on.
          </StickyNote>
        ) : null}

        {/* The button triggers the image picker, which opens the system camera or gallery on a phone. */}
        <View style={{ marginTop: spacing.lg, flexDirection: 'row', gap: spacing.sm }}>
          <InkButton
            onPress={pickImage}
            disabled={reading || available === false}
          >
            {reading ? 'Reading…' : 'Choose a photo'}
          </InkButton>

          {preview ? (
            <InkButton onPress={reset} disabled={reading}>
              Clear
            </InkButton>
          ) : null}
        </View>

        {available === false ? (
          <StickyNote label="not set up yet" tone="warn">
  Reading receipts needs an OPENAI_API_KEY in the backend&apos;s .env. Add one and
  restart, or set RECEIPT_MOCK=true to try the flow with made-up readings.
</StickyNote>
        ) : null}

        {/* An extra clue measurably helps on handwriting, where the pixels are ambiguous. */}
        <View style={{ marginTop: spacing.lg }}>
          <Text style={{
            fontFamily: fonts.systemHand,
            fontSize: 14,
            color: colors.dustyText,
          }}>
            Anything to add? (optional)
          </Text>
          <TextInput
            id="receipt-hint"
            placeholder="Dinner with friends"
            value={hint}
            onChangeText={setHint}
            style={{
              borderBottomWidth: 1.5,
              borderColor: `${colors.ink}75`,
              paddingVertical: 8,
              fontSize: 14,
              color: colors.ink,
              fontFamily: fonts.systemBody,
              minHeight: 44,
            }}
            placeholderTextColor={`${colors.inkSoft}88`}
            maxLength={200}
          />
        </View>

        {preview ? (
          <View style={{ marginTop: spacing.lg }}>
            <View
              style={{
                backgroundColor: '#ece0c4',
                borderRadius: 2,
                overflow: 'hidden',
                marginBottom: spacing.sm,
              }}
            >
              <Image
                source={{ uri: preview }}
                style={{ width: '100%', height: 200 }}
                resizeMode="contain"
              />
              <WashiTape colour="sage" position="top-centre" rotate={-3}>
                {reading ? 'reading…' : draft ? 'read' : 'not yet read'}
              </WashiTape>
            </View>

            <Text style={{
              fontFamily: fonts.systemHand,
              fontSize: 14,
              color: colors.dustyText,
              textAlign: 'center',
            }}>
              {reading
                ? 'Reading the numbers…'
                : draft
                ? draft.mocked
                  ? 'DEMO reading — check the form, then pin it'
                  : 'Draft filled in beside — check it before pinning'
                : 'not read yet'}
            </Text>
          </View>
        ) : null}

        {error ? (
          <StickyNote label="could not read it" tone="warn">
            {error}
          </StickyNote>
        ) : null}

        {draft && !isSupported(draft.currency) ? (
          <StickyNote label="currency not supported" tone="warn">
            Pennywise cannot store {draft.currency} yet, so the form has been set to
            {display}. Check the amount before pinning it.
          </StickyNote>
        ) : draft && draft.currency !== display ? (
          <StickyNote label="read from the receipt" tone="info">
            This looks like it was paid in {draft.currency}, so the form is set to record
            it that way while your pages read {display}. Change the currency in the form
            if that is not right.
          </StickyNote>
        ) : null}

        {draft && !draft.confident ? (
          <StickyNote label="amount not found" tone="warn">
            The amount could not be read from the photo, so it has been left blank for you
            to fill in. Everything else was filled in.
          </StickyNote>
        ) : null}
      </PaperCard>
    </ScrollView>
  )
}
