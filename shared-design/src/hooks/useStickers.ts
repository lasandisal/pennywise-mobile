/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from 'react'

import { api } from '../api/client'
import type { Sticker } from '../types'

/** Reloads the scrapbook stamps whenever the ledger or vault changes. */
export function useStickers(revision: string) {
  const [stickers, setStickers] = useState<Sticker[]>([])

  useEffect(() => {
    let cancelled = false
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone

    api
      .listStickers(timeZone)
      .then((envelope) => {
        if (!cancelled) setStickers(envelope.items)
      })
      .catch(() => {
        if (!cancelled) setStickers([])
      })

    return () => {
      cancelled = true
    }
  }, [revision])

  return stickers
}
