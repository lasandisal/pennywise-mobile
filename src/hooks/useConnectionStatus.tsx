import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import NetInfo from '@react-native-community/netinfo'

interface ConnectionStatus {
  isOnline: boolean
  justReconnected: boolean
  isBannerVisible: boolean
}

const ConnectionStatusContext = createContext<ConnectionStatus | null>(null)

export function ConnectionStatusProvider({ children }: { children: ReactNode }) {
  const [isOnline, setIsOnline] = useState(true)
  const [justReconnected, setJustReconnected] = useState(false)
  const wasOnline = useRef(true)

  useEffect(() => {
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined
    const unsubscribe = NetInfo.addEventListener((state) => {
      const online =
        state.isConnected !== false && state.isInternetReachable !== false
      setIsOnline(online)

      if (!online) {
        wasOnline.current = false
        setJustReconnected(false)
        if (reconnectTimer) clearTimeout(reconnectTimer)
        return
      }

      if (!wasOnline.current) {
        wasOnline.current = true
        setJustReconnected(true)
        reconnectTimer = setTimeout(() => {
          setJustReconnected(false)
          reconnectTimer = undefined
        }, 1000)
      }
    })

    return () => {
      unsubscribe()
      if (reconnectTimer) clearTimeout(reconnectTimer)
    }
  }, [])

  const value = {
    isOnline,
    justReconnected,
    isBannerVisible: !isOnline || justReconnected,
  }

  return (
    <ConnectionStatusContext.Provider value={value}>
      {children}
    </ConnectionStatusContext.Provider>
  )
}

export function useConnectionStatus() {
  const status = useContext(ConnectionStatusContext)
  if (!status) {
    throw new Error('useConnectionStatus must be used within ConnectionStatusProvider')
  }
  return status
}
