import { useEffect, useState } from 'react'
import { onlineManager } from '@tanstack/react-query'

export function useOnline() {
  const [isOnline, setIsOnline] = useState(onlineManager.isOnline())

  useEffect(
    () => onlineManager.subscribe((online) => setIsOnline(online)),
    [],
  )

  return isOnline
}
