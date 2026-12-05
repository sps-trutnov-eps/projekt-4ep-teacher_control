import { useQuery } from '@tanstack/react-query'
import { fetchJson } from '@/shared/api'
import type { UserActivityResponse } from './types'

/** Query key konvence: [featura, typ, ...parametry]. */
export const userKeys = {
  all: ['user'] as const,
  activity: (userId: string) => [...userKeys.all, 'activity', userId] as const,
}

export function useUserActivity(userId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: userKeys.activity(userId ?? 'anonymous'),
    queryFn: ({ signal }) => fetchJson<UserActivityResponse>('/auth/me/activity', { signal }),
    enabled: enabled && Boolean(userId),
  })
}
