/**
 * ReceiptClip — camera receipt capture for Pennywise.
 *
 * Uses expo-camera for live camera capture and expo-image-picker as a gallery
 * fallback. The result only ever pre-fills the pin-a-new-entry form — nothing is
 * saved until the user reviews it and pins it.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { Image, View } from 'react-native'
import { CameraView, useCameraPermissions } from 'expo-camera'
import * as ImagePicker from 'expo-image-picker'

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
import { WashiTape } from './WashiTape'
import { colors, radius, spacing } from '@/theme/native'

/** Rejected before upload, so a huge photo never leaves the device. */
const MAX_IMAGE_BYTES = 4 * 1024 * 1024

interface ReceiptClipProps {
  /** A finished draft pre-fills the pin-a-new-entry form. */
  onParsed: (draft: ReceiptDraft) => void
}

export function ReceiptClip({ onParsed }: ReceiptClipProps) {
  const { suspendAutoLock } = useAppLock()
  const { display, options } = useCurrency()
  const isOnline = useOnline()
  const [cameraPermission, requestCameraPermission] = useCameraPermissions()
  const [cameraReady, setCameraReady] = useState(false)
  const [available, setAvailable] = useState<boolean | null>(null)
  const [mocked, setMocked] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [hint, setHint] = useState('')
  const [reading, setReading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState<ReceiptDraft | null>(null)

  const cameraRef = useRef<CameraView>(null)

  const isSupported = (code: string) => code.toUpperCase() in options
  const logFailure = (stage: string, caught: unknown) => {
    console.error(`[Pennywise][receipt] ${stage} failed`, {
      status: caught instanceof ApiError ? caught.status : undefined,
      requestId: caught instanceof ApiError ? caught.requestId : undefined,
      errorName: caught instanceof Error ? caught.name : undefined,
      message: caught instanceof Error ? caught.message : String(caught),
    })
  }

  useEffect(() => {
    if (!isOnline) return

    let cancelled = false

    api
      .receiptStatus()
      .then((response) => {
        if (cancelled) return
        setAvailable(response.data.configured)
        setMocked(Boolean(response.data.mocked))
        console.info('[Pennywise][receipt] service status loaded', {
          configured: response.data.configured,
          mocked: Boolean(response.data.mocked),
        })
      })
      .catch((caught: unknown) => {
        logFailure('status check', caught)
        if (!cancelled) setAvailable(false)
      })

    return () => {
      cancelled = true
    }
  }, [isOnline])

  const reset = useCallback(() => {
    setPreview(null)
    setDraft(null)
    setError(null)
    setHint('')
  }, [])

  /** Shared handler: validate size, show preview, send to backend parser. */
  const processImage = useCallback(
    async (dataUrl: string, source: 'camera' | 'gallery') => {
      if (!isOnline) {
        setError('Receipt reading requires an internet connection.')
        return
      }
      const fileSize = (dataUrl.length * 3) / 4
      console.info('[Pennywise][receipt] image ready for validation', {
        source,
        approximateImageBytes: Math.round(fileSize),
      })
      if (fileSize > MAX_IMAGE_BYTES) {
        console.error('[Pennywise][receipt] image rejected as too large', {
          source,
          approximateImageBytes: Math.round(fileSize),
          maximumImageBytes: MAX_IMAGE_BYTES,
        })
        setError('That photo is too large. Try a smaller one.')
        return
      }

      setError(null)
      setDraft(null)
      setReading(true)

      let stage = 'prepare image'
      try {
        setPreview(dataUrl)

        stage = 'backend parse'
        const startedAt = Date.now()
        console.info('[Pennywise][receipt] upload and parsing started', {
          source,
          approximateImageBytes: Math.round(fileSize),
          hasHint: Boolean(hint.trim()),
        })
        const result = await api.parseReceipt(dataUrl, hint.trim() || undefined)

        console.info('[Pennywise][receipt] parsing completed', {
          durationMs: Date.now() - startedAt,
          type: result.data.type,
          category: result.data.category,
          currency: result.data.currency,
          confident: result.data.confident,
          mocked: result.data.mocked,
        })
        setDraft(result.data)
        stage = 'form handoff'
        onParsed(result.data)
        console.info('[Pennywise][receipt] draft handed to entry form', {
          type: result.data.type,
          category: result.data.category,
          currency: result.data.currency,
          amountPresent: result.data.amountMinor !== null,
        })
      } catch (caught) {
        logFailure(stage, caught)
        setError(
          stage === 'form handoff'
            ? 'The receipt was read, but its details could not be filled into the entry form.'
            : caught instanceof ApiError
              ? caught.message
              : 'The receipt could not be read. Try a clearer photo.',
        )
      } finally {
        setReading(false)
      }
    },
    [hint, isOnline, onParsed],
  )

  /** Pick an existing photo from the device gallery. */
  const pickFromGallery = useCallback(async () => {
    console.info('[Pennywise][receipt] gallery picker opened')
    const releaseAutoLock = suspendAutoLock()
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync()
      console.info('[Pennywise][receipt] gallery permission result', {
        granted: permissionResult.granted,
        status: permissionResult.status,
      })
      if (!permissionResult.granted) {
        console.warn('[Pennywise][receipt] gallery permission denied')
        setError('Photo library access is required to pick a receipt.')
        return
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: false,
        quality: 0.8,
        base64: true,
      })

      if (result.canceled || !result.assets?.[0]) {
        console.info('[Pennywise][receipt] gallery selection cancelled')
        return
      }

      const asset = result.assets[0]
      console.info('[Pennywise][receipt] gallery image selected', {
        mimeType: asset.mimeType ?? 'image/jpeg',
        reportedBytes: asset.fileSize ?? null,
        width: asset.width,
        height: asset.height,
        hasBase64: Boolean(asset.base64),
      })
      if (!asset.base64) {
        logFailure('gallery image conversion', new Error('Selected image contained no base64 data'))
        setError('Could not read the selected image. Try another photo.')
        return
      }

      const mime = asset.mimeType || 'image/jpeg'
      await processImage(`data:${mime};base64,${asset.base64}`, 'gallery')
    } catch (caught) {
      logFailure('gallery selection', caught)
      setError('Could not choose or read that photo. Try another one.')
    } finally {
      releaseAutoLock()
    }
  }, [processImage, suspendAutoLock])

  /** Capture a photo with the device camera (or request permission first). */
  const capturePhoto = useCallback(async () => {
    console.info('[Pennywise][receipt] camera capture requested', {
      permissionGranted: cameraPermission?.granted === true,
      cameraReady,
    })
    const releaseAutoLock = suspendAutoLock()
    try {
      if (!cameraPermission?.granted) {
        const next = await requestCameraPermission()
        console.info('[Pennywise][receipt] camera permission result', {
          granted: next.granted,
          status: next.status,
          canAskAgain: next.canAskAgain,
        })
        if (!next.granted) {
          console.warn('[Pennywise][receipt] camera permission denied')
          setError('Camera permission is required to take a photo.')
          return
        }
      }

      if (!cameraReady || !cameraRef.current) {
        console.warn('[Pennywise][receipt] camera is not ready', {
          cameraReady,
          cameraRefAvailable: Boolean(cameraRef.current),
        })
        setError('Camera is still warming up. Try again in a moment.')
        return
      }

      console.info('[Pennywise][receipt] taking photo')
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        base64: true,
        skipProcessing: true,
      })

      console.info('[Pennywise][receipt] camera photo captured', {
        width: photo?.width,
        height: photo?.height,
        hasBase64: Boolean(photo?.base64),
      })
      if (!photo?.base64) {
        logFailure('camera image conversion', new Error('Captured photo contained no base64 data'))
        setError('Could not capture the photo. Try again.')
        return
      }

      await processImage(`data:image/jpeg;base64,${photo.base64}`, 'camera')
    } catch (caught) {
      logFailure('camera capture', caught)
      setError('Could not capture the photo. Try again.')
    } finally {
      releaseAutoLock()
    }
  }, [
    cameraPermission?.granted,
    cameraReady,
    processImage,
    requestCameraPermission,
    suspendAutoLock,
  ])

  const cameraGranted = cameraPermission?.granted === true
  const cameraPermanentlyDenied =
    cameraPermission?.status === 'denied' && cameraPermission?.canAskAgain === false

  return (
    <View style={{ gap: spacing.md }}>
      <PaperCard
        tape="rose"
        tapePosition="top-right"
        tapeLabel="receipt"
        style={{ padding: spacing.lg, paddingTop: spacing.xxl, gap: spacing.md }}
      >
        <View style={{ gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Icon name="camera" size={18} color={colors.burgundy} />
            <AppText variant="subtitle">Read a receipt for me</AppText>
          </View>
          <AppText variant="handSmall" tone="muted">
            drop in a photo — a printed receipt or your own handwriting
          </AppText>
        </View>

        {mocked ? (
          <StickyNote label="demo mode" tone="warn">
            No model is connected, so readings are made up. Everything else — upload,
            prefill, saving — is real. Set OPENAI_API_KEY to switch it on.
          </StickyNote>
        ) : null}
        {!isOnline ? (
          <StickyNote label="offline" tone="warn">
            Receipt scanning and reading need an internet connection.
          </StickyNote>
        ) : null}

        {available === false ? (
          <StickyNote label="not set up yet" tone="warn">
            Reading receipts needs an OPENAI_API_KEY in the backend&apos;s .env. Add one and
            restart, or set RECEIPT_MOCK=true to try the flow with made-up readings.
          </StickyNote>
        ) : null}

        {/* Live camera preview when permission is granted */}
        {cameraGranted && available !== false ? (
          <View style={styles.cameraFrame}>
            <CameraView
              ref={cameraRef}
              style={{ flex: 1 }}
              facing="back"
              flash="off"
              mute
              onCameraReady={() => {
                console.info('[Pennywise][receipt] camera is ready')
                setCameraReady(true)
              }}
            />
            <WashiTape colour="sage" position="top-left" width={54} rotate={-4} />
            <WashiTape colour="sage" position="bottom-right" width={54} rotate={-3} />
          </View>
        ) : null}

        {cameraPermanentlyDenied ? (
          <StickyNote label="camera permission needed" tone="warn">
            Pennywise needs camera access to scan receipts. Enable it in your phone
            settings, or use &ldquo;Choose from gallery&rdquo; instead.
          </StickyNote>
        ) : null}

        {/* Capture / choose photo */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          <InkButton
            variant="primary"
            icon="camera"
            onPress={() => void capturePhoto()}
            disabled={!isOnline || reading || available === false || cameraPermanentlyDenied}
            style={{ flexGrow: 1 }}
          >
            {reading
              ? 'Reading…'
              : cameraGranted
                ? 'Take photo'
                : 'Allow camera'}
          </InkButton>

          <InkButton
            icon="archive"
            onPress={() => void pickFromGallery()}
            disabled={!isOnline || reading || available === false}
            style={{ flexGrow: 1 }}
          >
            From gallery
          </InkButton>

          {preview ? (
            <InkButton onPress={reset} disabled={reading}>
              Clear
            </InkButton>
          ) : null}
        </View>

        {/* Optional clue for handwritten or ambiguous receipts */}
        <TextField
          label="Anything to add? (optional)"
          placeholder="Dinner with friends"
          value={hint}
          onChangeText={setHint}
          maxLength={200}
          editable={!reading}
        />

        {preview ? (
          <View style={{ gap: spacing.xs }}>
            <View style={styles.previewFrame}>
              <Image
                source={{ uri: preview }}
                style={{ width: '100%', height: 200 }}
                resizeMode="contain"
              />
              <WashiTape colour="sage" position="top-centre" rotate={-3}>
                {reading ? 'reading…' : draft ? 'read' : 'not yet read'}
              </WashiTape>
            </View>

            <AppText variant="handSmall" tone="muted" align="center">
              {reading
                ? 'Reading the numbers…'
                : draft
                  ? draft.mocked
                    ? 'DEMO reading — check the form, then pin it'
                    : 'Draft filled in — check it before pinning'
                  : 'not read yet'}
            </AppText>
          </View>
        ) : null}

        {error ? (
          <StickyNote label="could not read it" tone="warn">
            {error}
          </StickyNote>
        ) : null}

        {draft && !isSupported(draft.currency) ? (
          <StickyNote label="currency not supported" tone="warn">
            Pennywise cannot store {draft.currency} yet, so the form has been set to{' '}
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

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <AppText variant="caption">nothing is saved until you pin it</AppText>
          <Stamp tone="rose">read only</Stamp>
        </View>
      </PaperCard>
    </View>
  )
}

const styles = {
  cameraFrame: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    overflow: 'hidden' as const,
    aspectRatio: 4 / 3,
    backgroundColor: colors.ink,
    position: 'relative' as const,
  },
  previewFrame: {
    backgroundColor: colors.tea,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden' as const,
    position: 'relative' as const,
  },
}
