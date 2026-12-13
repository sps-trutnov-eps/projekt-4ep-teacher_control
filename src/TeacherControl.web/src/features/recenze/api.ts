import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchJson } from '@/shared/api'
import type { ReviewFormValues, ReportFormValues } from './schema'
import type { Review, ReviewTeacher, ReviewTeacherDetail, TeacherReaction, Report } from './types'

const recenzeKeys = {
  all: ['recenze'] as const,
  teachers: () => [...recenzeKeys.all, 'teachers'] as const,
  teacher: (teacherId: number) => [...recenzeKeys.all, 'teacher', teacherId] as const,
  reviews: (teacherId: number) => [...recenzeKeys.all, 'reviews', teacherId] as const,
  reports: () => [...recenzeKeys.all, 'reports'] as const,
}

export function useReviewTeachers() {
  return useQuery({
    queryKey: recenzeKeys.teachers(),
    queryFn: () => fetchJson<ReviewTeacher[]>('/reviews/teachers'),
  })
}

export function useReviewTeacher(teacherId: number | null) {
  return useQuery({
    queryKey: recenzeKeys.teacher(teacherId ?? 0),
    queryFn:
      teacherId === null
        ? skipToken
        : () => fetchJson<ReviewTeacherDetail>(`/reviews/teachers/${teacherId}`),
  })
}

export function useTeacherReviews(teacherId: number) {
  return useQuery({
    queryKey: recenzeKeys.reviews(teacherId),
    queryFn: () => fetchJson<Review[]>(`/reviews/teachers/${teacherId}/reviews`),
  })
}

export function useCreateReview(teacherId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: ReviewFormValues) =>
      fetchJson<Review>(`/reviews/teachers/${teacherId}/reviews`, {
        method: 'POST',
        body: JSON.stringify(values),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recenzeKeys.all }),
  })
}

export function useUpdateReview(reviewId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: ReviewFormValues) =>
      fetchJson<Review>(`/reviews/${reviewId}`, {
        method: 'PUT',
        body: JSON.stringify(values),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recenzeKeys.all }),
  })
}

export function useDeleteReview(reviewId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () =>
      fetchJson<void>(`/reviews/${reviewId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recenzeKeys.all }),
  })
}

export function useReportReview(reviewId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: ReportFormValues) =>
      fetchJson<Report>(`/reviews/${reviewId}/report`, {
        method: 'POST',
        body: JSON.stringify(values),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recenzeKeys.all }),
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
    mutationFn: () =>
      fetchJson<void>(`/reviews/reports/${reportId}/hide`, {
        method: 'PUT',
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recenzeKeys.all }),
  })
}

export function useUnhideReport(reportId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () =>
      fetchJson<void>(`/reviews/reports/${reportId}/show`, {
        method: 'PUT',
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recenzeKeys.all }),
  })
}

interface ReactionInput {
  teacherId: number
  value: 1 | -1
}

export function useTeacherReaction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ teacherId, value }: ReactionInput) =>
      fetchJson<TeacherReaction>(`/reviews/teachers/${teacherId}/reaction`, {
        method: 'PUT',
        body: JSON.stringify({ value }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recenzeKeys.all }),
  })
}
