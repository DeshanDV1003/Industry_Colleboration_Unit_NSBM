import { useQuery } from '@tanstack/react-query'
import { http } from '@/lib/http'
import type { SystemHealth } from '../types'

const systemApi = {
  health: () => http.get<SystemHealth>('/system/health').then((r) => r.data),
}

/** Refreshes every 30 seconds while the page is open (and visible). */
export function useSystemHealth() {
  return useQuery({ queryKey: ['system', 'health'], queryFn: systemApi.health, refetchInterval: 30_000 })
}
