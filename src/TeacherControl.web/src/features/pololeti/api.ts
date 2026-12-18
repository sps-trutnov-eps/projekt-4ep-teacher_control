import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/shared/api'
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
 * - GET  /api/pololeti/categories                 → přehled kategorií a mých hlasů
 * - GET  /api/pololeti/semesters, /results a /teachers/{teacherId}/awards → výsledky a ocenění
 * - POST /api/pololeti/close                      → uzavření pololetí
 *
 * Stav HTTP se čte přímo z response.status, nikoliv z textu chyby.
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

export function usePololetiOverview() {
  return useQuery({
    queryKey: pololetiKeys.overview(),
    queryFn: async ({ signal }) => {
      const { data, response } = await api.GET('/api/pololeti/categories', { signal })
      if (!response.ok || data === undefined) throw new ApiError(response.status)
      return data as PololetiOverview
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

export function useSemesters() {
  const { user, isAuthenticated } = useAuth()

  return useQuery({
    queryKey: [...pololetiKeys.all, 'semesters', user?.email ?? user?.id],
    queryFn: async ({ signal }) => {
      const { data, response } = await api.GET('/api/pololeti/semesters', { signal })
      if (!response.ok || data === undefined) throw new ApiError(response.status)
      return data as Semester[]
    },
    enabled: isAuthenticated,
    refetchOnMount: 'always',
  })
}

export function useSemesterResults(pololeti: number | undefined) {
  const { user, isAuthenticated } = useAuth()

  return useQuery({
    queryKey: [...pololetiKeys.all, 'results', user?.email ?? user?.id, pololeti],
    queryFn: async ({ signal }) => {
      if (pololeti === undefined) throw new Error('Chybí pololetí.')
      const { data, response } = await api.GET('/api/pololeti/results', {
        params: { query: { pololeti } },
        signal,
      })
      if (!response.ok || data === undefined) throw new ApiError(response.status)
      return data as SemesterResults
    },
    enabled: isAuthenticated && pololeti !== undefined,
    refetchOnMount: 'always',
  })
}

export function useTeacherAwards(teacherId: number) {
  const { user, isAuthenticated } = useAuth()

  return useQuery({
    queryKey: [...pololetiKeys.all, 'awards', user?.email ?? user?.id, teacherId],
    queryFn: async ({ signal }) => {
      const { data, response } = await api.GET('/api/pololeti/teachers/{teacherId}/awards', {
        params: { path: { teacherId } },
        signal,
      })
      if (!response.ok || data === undefined) throw new ApiError(response.status)
      return data as TeacherAward[]
    },
    enabled: isAuthenticated,
    refetchOnMount: 'always',
  })
}

export function useCloseSemester() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (pololeti: number) => {
      const { data, response } = await api.POST('/api/pololeti/close', { body: { pololeti } })
      if (!response.ok || data === undefined) throw new ApiError(response.status)
      return data as CloseSemesterResponse
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: pololetiKeys.all }),
  })
}
