import { useConnectionStatus } from '@/hooks/useConnectionStatus'

export function useOnline() {
  return useConnectionStatus().isOnline
}
