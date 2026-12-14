import { useQuery } from '@tanstack/react-query'
import { api } from '@/shared/api'

/** Query key konvence: [featura, typ, ...parametry]. */
export const userKeys = {
  all: ['user'] as const,
  activity: (userId: string) => [...userKeys.all, 'activity', userId] as const,
}

export function useUserActivity(userId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: userKeys.activity(userId ?? 'anonymous'),
    queryFn: async ({ signal }) => {
      const { data, error } = await api.GET('/api/auth/me/activity', { signal })

      if (error) {
        throw new Error('Nepodařilo se načíst vaši aktivitu.')
      }

      return data
    },
    enabled: enabled && Boolean(userId),
  })
}
