import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, fetchJson } from '@/shared/api'
import { useAuth } from '@/shared/auth'
import type {
  CloseSemesterResponse,
  PololetiOverview,
  PololetiTeacher,
  Semester,
  SemesterResults,
  TeacherAward,
  TeacherCard,
} from './types'

/**
 * Endpointy featury Pololetí jsou ve vygenerovaném schématu (docs/api/TeacherControl.Api.json):
 * - GET  /api/pololeti/teachers                    → seznam učitelů
 * - GET  /api/pololeti/teachers/{teacherId}        → karta učitele (veřejná, přihlášenému přidá jeho hlasy)
 * - POST /api/pololeti/teachers/{teacherId}/votes  { teacherTitleId } → hlas o titul (jen přihlášený)
 *
 * - GET  /api/pololeti/categories                 → přehled kategorií a mých hlasů (zatím jen mock, není v OpenAPI)
 *
 * Schéma dokumentuje jen 200, ale backend posílá i 401/404/409. Proto se kontroluje
 * `response.ok` místo `error` z klienta.
 */

/** Query key konvence: [featura, typ, ...parametry]. */
const pololetiKeys = {
  all: ['pololeti'] as const,
  overview: () => [...pololetiKeys.all, 'overview'] as const,
  teachers: () => [...pololetiKeys.all, 'teachers'] as const,
  teacher: (teacherId: number) => [...pololetiKeys.all, 'teacher', teacherId] as const,
}

export class ApiError extends Error {
  readonly status: number

  constructor(status: number) {
    super(`API volání skončilo ${status}.`)
    this.name = 'ApiError'
    this.status = status
  }
}

/** `fetchJson` hlásí chybu jen textem „… skončilo 401.“, ze kterého se vytáhne stavový kód. */
function toApiError(error: unknown): unknown {
  const status = error instanceof Error ? /skončilo (\d{3})\./.exec(error.message)?.[1] : undefined

  return status === undefined ? error : new ApiError(Number(status))
}

export function usePololetiOverview() {
  return useQuery({
    queryKey: pololetiKeys.overview(),
    queryFn: async () => {
      try {
        return await fetchJson<PololetiOverview>('/pololeti/categories')
      } catch (error) {
        throw toApiError(error)
      }
    },
  })
}

export function usePololetiTeachers() {
  return useQuery({
    queryKey: pololetiKeys.teachers(),
    queryFn: async ({ signal }) => {
      const { data, response } = await api.GET('/api/pololeti/teachers', { signal })

      if (!response.ok || data === undefined) {
        throw new ApiError(response.status)
      }

      return data as PololetiTeacher[]
    },
  })
}

/** `teacherId` je vždy platné číslo: komponenta ho volá až po výběru učitele, null se do API nikdy nedostane. */
export function usePololetiTeacher(teacherId: number) {
  return useQuery({
    queryKey: pololetiKeys.teacher(teacherId),
    queryFn: async ({ signal }) => {
      const { data, response } = await api.GET('/api/pololeti/teachers/{teacherId}', {
        params: { path: { teacherId } },
        signal,
      })

      if (!response.ok || data === undefined) {
        throw new ApiError(response.status)
      }

      return data as TeacherCard
    },
  })
}

export function useCastVote(teacherId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (teacherTitleId: number) => {
      const { response } = await api.POST('/api/pololeti/teachers/{teacherId}/votes', {
        params: { path: { teacherId } },
        body: { teacherTitleId },
      })

      if (!response.ok) {
        throw new ApiError(response.status)
      }
    },
    // Hlas se může přesunout z jiného učitele, proto se invaliduje celá featura (seznam i všechny karty).
    onSuccess: () => queryClient.invalidateQueries({ queryKey: pololetiKeys.all }),
  })
}

async function resultsRequest<T>(path: string, init?: RequestInit): Promise<T> {
  try {
    return await fetchJson<T>(path, init)
  } catch (error) {
    throw toApiError(error)
  }
}

export function useSemesters() {
  const { user, isAuthenticated } = useAuth()

  return useQuery({
    queryKey: [...pololetiKeys.all, 'semesters', user?.email ?? user?.id],
    queryFn: ({ signal }) => resultsRequest<Semester[]>('/pololeti/semesters', { signal }),
    enabled: isAuthenticated,
    refetchOnMount: 'always',
  })
}

export function useSemesterResults(pololeti: number | undefined) {
  const { user, isAuthenticated } = useAuth()

  return useQuery({
    queryKey: [...pololetiKeys.all, 'results', user?.email ?? user?.id, pololeti],
    queryFn: ({ signal }) => {
      if (pololeti === undefined) throw new Error('Chybí pololetí.')
      return resultsRequest<SemesterResults>(`/pololeti/results?pololeti=${pololeti}`, { signal })
    },
    enabled: isAuthenticated && pololeti !== undefined,
    refetchOnMount: 'always',
  })
}

export function useTeacherAwards(teacherId: number) {
  const { user, isAuthenticated } = useAuth()

  return useQuery({
    queryKey: [...pololetiKeys.all, 'awards', user?.email ?? user?.id, teacherId],
    queryFn: ({ signal }) =>
      resultsRequest<TeacherAward[]>(`/pololeti/teachers/${teacherId}/awards`, { signal }),
    enabled: isAuthenticated,
    refetchOnMount: 'always',
  })
}

export function useCloseSemester() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (pololeti: number) =>
      resultsRequest<CloseSemesterResponse>('/pololeti/close', {
        method: 'POST',
        body: JSON.stringify({ pololeti }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: pololetiKeys.all }),
  })
}
