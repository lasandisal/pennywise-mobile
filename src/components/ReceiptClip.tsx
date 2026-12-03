/**
 * ReceiptClip — camera receipt capture for Pennywise.
 *
 * Uses expo-camera for native camera capture and expo-image-picker as a gallery
 * fallback. The result only ever PRE-FILLS the pin-a-new-entry form — nothing is
 * saved until the person looks at it and pins it. A vision model can misread a
 * total, and a ledger should never accept a figure nobody checked.
 */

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
import { CameraView } from 'expo-camera'
import { Camera } from 'expo-camera'
import * as ImagePicker from 'expo-image-picker'
import { PermissionResponse } from 'expo'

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

export function ReceiptClip({ onParsed }: ReceiptClipProps) {
  const { display, options } = useCurrency()
  const [available, setAvailable] = useState<boolean | null>(null)
  const [mocked, setMocked] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [hint, setHint] = useState('')
  const [reading, setReading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState<ReceiptDraft | null>(null)
  const [cameraPermission, setCameraPermission] = useState<
    PermissionResponse['status'] | null
  >(null)

  const cameraRef = useRef<any>(null)

  /** Whether Pennywise can actually store this code, not merely recognise it. */
  const isSupported = (code: string) => code.toUpperCase() in options

  /** Check whether receipt parsing is configured on the backend. */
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

  /** Request camera permission on mount so the camera button works immediately. */
  useEffect(() => {
    let cancelled = false

    Camera.requestCameraPermissionsAsync().then((permission: PermissionResponse) => {
      if (!cancelled) {
        setCameraPermission(permission.status)
      }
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

  /** Shared handler: validate size, show preview, send to backend parser. */
  const processImage = useCallback(async (dataUrl: string) => {
    const fileSize = (dataUrl.length * 3) / 4
    if (fileSize > MAX_IMAGE_BYTES) {
      setError('That photo is too large. Try a smaller one.')
      return
    }

    setError(null)
    setDraft(null)
    setReading(true)

    try {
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
  }, [hint, onParsed])

  /** Pick an existing photo from the device gallery. */
  const pickFromGallery = useCallback(async () => {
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

    await processImage(`data:image/jpeg;base64,${asset.base64}`)
  }, [])

  /** Capture a photo with the device camera. */
  const capturePhoto = useCallback(async () => {
    if (cameraPermission !== 'granted') {
      setError('Camera permission is required to take a photo.')
      return
    }

    try {
      const photo = await cameraRef.current?.takePictureAsync({
        quality: 0.8,
        base64: true,
        skipProcessing: true,
      })

      if (!photo || !photo.base64) {
        setError('Could not capture the photo. Try again.')
        return
      }

      await processImage(`data:image/jpeg;base64,${photo.base64}`)
    } catch {
      setError('Could not capture the photo. Try again.')
    }
  }, [cameraPermission])

  // The card is always rendered so the user can see whether the feature is
  // missing, broken, or simply not set up yet.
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
        <Text
          style={{
            fontFamily: fonts.systemDisplay,
            fontSize: 18,
            fontWeight: 'bold',
            color: colors.ink,
          }}
        >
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

        {/* ── Capture / choose photo ──────────────────────────── */}
        <View style={{ marginTop: spacing.lg, flexDirection: 'row', gap: spacing.sm }}>
          <InkButton
            onPress={capturePhoto}
            disabled={reading || cameraPermission !== 'granted' || available === false}
          >
            {reading ? 'Reading…' : 'Take photo'}
          </InkButton>

          <InkButton
            onPress={pickFromGallery}
            disabled={reading || available === false}
          >
            Choose from gallery
          </InkButton>

          {preview ? (
            <InkButton onPress={reset} disabled={reading}>
              Clear
            </InkButton>
          ) : null}
        </View>

        {/* Live camera preview — only shown when permission granted. */}
        {cameraPermission === 'granted' && available !== false && (
          <View
            style={{
              marginTop: spacing.lg,
              borderWidth: 1,
              borderColor: `${colors.ink}30`,
              borderRadius: 2,
              overflow: 'hidden',
              aspectRatio: 4 / 3,
            }}
          >
            <CameraView
              ref={cameraRef}
              style={{ flex: 1 }}
              facing="back"
              flash="off"
              mute={true}
            />
          </View>
        )}

        {cameraPermission === 'denied' && (
          <StickyNote label="camera permission needed" tone="warn">
            Pennywise needs camera access to scan receipts. Enable it in your phone
            settings, or use “Choose from gallery” instead.
          </StickyNote>
        )}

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
