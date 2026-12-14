import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, fetchJson } from '@/shared/api'
import type { ReportFormValues, ReviewFormValues } from './schema'
import type { ReactionValue, Report, ReviewTeacher, ReviewTeacherDetail } from './types'

/**
 * Endpointy featury Recenze jsou ve vygenerovaném schématu (docs/api/TeacherControl.Api.json):
 * - GET    /api/reviews/teachers                       → seznam učitelů (`?search=` backend umí, hledá se ale lokálně)
 * - GET    /api/reviews/teachers/{teacherId}           → profil učitele včetně recenzí
 * - POST   /api/reviews/teachers/{teacherId}/reviews   { content } → 201, 409 když už recenzi mám
 * - PUT    /api/reviews/{reviewId}                     { content } → úprava vlastní recenze (403 cizí)
 * - DELETE /api/reviews/{reviewId}                     → smazání vlastní recenze (403 cizí)
 * - PUT    /api/reviews/teachers/{teacherId}/reaction  { value: 1 | -1 } like / dislike
 *
 * Schéma dokumentuje jen úspěšné odpovědi, proto se kontroluje `response.ok` místo `error`.
 */

/** Query key konvence: [featura, typ, ...parametry]. */
const recenzeKeys = {
  all: ['recenze'] as const,
  teachers: () => [...recenzeKeys.all, 'teachers'] as const,
  teacher: (teacherId: number) => [...recenzeKeys.all, 'teacher', teacherId] as const,
  reports: () => [...recenzeKeys.all, 'reports'] as const,
}

export class RecenzeApiError extends Error {
  readonly status: number

  constructor(status: number) {
    super(`API volání skončilo ${status}.`)
    this.name = 'RecenzeApiError'
    this.status = status
  }
}

export function useReviewTeachers() {
  return useQuery({
    queryKey: recenzeKeys.teachers(),
    queryFn: async ({ signal }) => {
      const { data, response } = await api.GET('/api/reviews/teachers', { signal })

      if (!response.ok || data === undefined) {
        throw new RecenzeApiError(response.status)
      }

      return data as ReviewTeacher[]
    },
  })
}

/**
 * Profil učitele. Hook přijímá jen platné ID — kdo ID ještě nemá, komponentu s hookem
 * nevykreslí, takže se do API nikdy nepošle `teacherId = 0`.
 */
export function useReviewTeacher(teacherId: number) {
  return useQuery({
    queryKey: recenzeKeys.teacher(teacherId),
    queryFn: async ({ signal }) => {
      const { data, response } = await api.GET('/api/reviews/teachers/{teacherId}', {
        params: { path: { teacherId } },
        signal,
      })

      if (!response.ok || data === undefined) {
        throw new RecenzeApiError(response.status)
      }

      return data as ReviewTeacherDetail
    },
  })
}

export function useCreateReview(teacherId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (values: ReviewFormValues) => {
      const { response } = await api.POST('/api/reviews/teachers/{teacherId}/reviews', {
        params: { path: { teacherId } },
        body: { content: values.content },
      })

      if (!response.ok) {
        throw new RecenzeApiError(response.status)
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recenzeKeys.all }),
  })
}

interface UpdateReviewInput {
  reviewId: number
  values: ReviewFormValues
}

export function useUpdateReview() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ reviewId, values }: UpdateReviewInput) => {
      const { response } = await api.PUT('/api/reviews/{reviewId}', {
        params: { path: { reviewId } },
        body: { content: values.content },
      })

      if (!response.ok) {
        throw new RecenzeApiError(response.status)
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recenzeKeys.all }),
  })
}

export function useDeleteReview() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (reviewId: number) => {
      const { response } = await api.DELETE('/api/reviews/{reviewId}', {
        params: { path: { reviewId } },
      })

      if (!response.ok) {
        throw new RecenzeApiError(response.status)
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recenzeKeys.all }),
  })
}

interface ReactionInput {
  teacherId: number
  value: ReactionValue
}

export function useSetReaction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ teacherId, value }: ReactionInput) => {
      const { response } = await api.PUT('/api/reviews/teachers/{teacherId}/reaction', {
        params: { path: { teacherId } },
        body: { value },
      })

      if (!response.ok) {
        throw new RecenzeApiError(response.status)
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recenzeKeys.all }),
  })
}

/*
 * Nahlašování recenzí. Endpointy zatím v OpenAPI nejsou, proto dočasně přes `fetchJson`
 * (tvary v types.ts, mocky v mocks.ts). Až je backend dodá, přepsat na `api`.
 * - POST /api/reviews/{reviewId}/report        { reason } → 201 Report
 * - GET  /api/reviews/reports                  → Report[] (jen admin)
 * - PUT  /api/reviews/reports/{reportId}/hide  → Report
 * - PUT  /api/reviews/reports/{reportId}/show  → Report
 * - PUT  /api/reviews/reports/{reportId}/keep  → Report (hlášení zamítnuto, recenze zůstává viditelná
 *                                               a hlášení z přehledu zmizí)
 */

export function useReportReview(reviewId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: ReportFormValues) =>
      fetchJson<Report>(`/reviews/${reviewId}/report`, {
        method: 'POST',
        body: JSON.stringify(values),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recenzeKeys.reports() }),
  })
}

export function useReports() {
  return useQuery({
    queryKey: recenzeKeys.reports(),
    queryFn: () => fetchJson<Report[]>('/reviews/reports'),
  })
}

export function useHideReport(reportId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => fetchJson<Report>(`/reviews/reports/${reportId}/hide`, { method: 'PUT' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recenzeKeys.all }),
  })
}

export function useKeepReport(reportId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => fetchJson<Report>(`/reviews/reports/${reportId}/keep`, { method: 'PUT' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recenzeKeys.all }),
  })
}

export function useUnhideReport(reportId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => fetchJson<Report>(`/reviews/reports/${reportId}/show`, { method: 'PUT' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recenzeKeys.all }),
  })
}
