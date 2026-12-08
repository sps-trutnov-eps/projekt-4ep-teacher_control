import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/shared/api'
import { useTeacher as useSharedTeacher, useTeachers as useSharedTeachers } from '@/shared/teachers'
import type {
  LateArrivalBody,
  LateArrivalRecord,
  LateArrivalRecordDto,
  MoodBody,
  Teacher,
  TeacherAbstenceDto,
  TeacherStats,
} from './types'

/**
 * Endpointy featury Abstence jsou ve vygenerovaném schématu (docs/api/TeacherControl.Api.json):
 * - GET  /api/abstence                           → statistiky učitelů (nálada, hodnocení, zpoždění)
 * - GET  /api/abstence/{teacherId}               → detail učitele
 * - POST /api/abstence/{teacherId}/late-arrival  { minutes }
 * - POST /api/abstence/{teacherId}/mood          { value: 1–5 }
 *
 * Identitu učitele (id, jméno, fotku) drží shared/teachers, tady se k ní jen přidávají
 * statistiky z Abstence. Schéma zatím dokumentuje jen 200, ale backend posílá i 400/401/404
 * a u zápisů 429 (30minutový cooldown zvlášť pro pozdní příchod a zvlášť pro náladu,
 * hlavička Retry-After). Proto se kontroluje `response.ok` místo `error` z klienta.
 */

/** Query key konvence: [featura, typ, ...parametry]. */
const abstenceKeys = {
  all: ['abstence'] as const,
  list: () => [...abstenceKeys.all, 'teachers'] as const,
  teacher: (teacherId: number) => ['abstence', 'teacher', teacherId] as const,
  lateArrivals: (teacherId: number) => ['abstence', 'late-arrivals', teacherId] as const,
}

export class ApiError extends Error {
  readonly status: number
  readonly retryAfterSeconds: number | null

  constructor(status: number, retryAfterSeconds: number | null = null) {
    super(`API volání skončilo ${status}.`)
    this.name = 'ApiError'
    this.status = status
    this.retryAfterSeconds = retryAfterSeconds
  }
}

/** Retry-After backend posílá ve vteřinách; chybí-li nebo je neplatný, vrátí null. */
function getRetryAfterSeconds(response: Response): number | null {
  const raw = response.headers.get('Retry-After')

  if (raw === null) {
    return null
  }

  const seconds = Number(raw)
  return Number.isFinite(seconds) ? seconds : null
}

/** Text pro uživatele, za jak dlouho si může zápis zopakovat. */
export function formatRetryAfter(retryAfterSeconds: number | null): string {
  if (retryAfterSeconds === null) {
    return 'za chvíli'
  }

  if (retryAfterSeconds < 60) {
    return `za ${retryAfterSeconds} s`
  }

  return `za ${Math.ceil(retryAfterSeconds / 60)} min`
}

/** Převede DTO na čísla — ve schématu mají číselné hodnoty i string tvar. */
function toTeacherStats(dto: TeacherAbstenceDto): TeacherStats {
  return {
    id: Number(dto.teacherId),
    rating: dto.rating === null ? null : Number(dto.rating),
    mood: Number(dto.mood),
    lateArrivalMinutesToday: Number(dto.lateArrivalMinutesToday),
  }
}

function toLateArrivalRecord(dto: LateArrivalRecordDto): LateArrivalRecord {
  return { date: dto.date, minutes: Number(dto.minutes) }
}

function useTeacherStats() {
  return useQuery({
    queryKey: abstenceKeys.list(),
    queryFn: async ({ signal }) => {
      const { data, response } = await api.GET('/api/abstence', { signal })

      if (!response.ok || data === undefined) {
        throw new ApiError(response.status)
      }

      return data.map(toTeacherStats)
    },
  })
}

/** Učitelé se berou ze shared/teachers, statistiky dodá Abstence. */
export function useTeachers() {
  const sharedTeachers = useSharedTeachers()
  const stats = useTeacherStats()

  const statsById = new Map(stats.data?.map((teacher) => [teacher.id, teacher]))
  const data: Teacher[] | undefined = sharedTeachers.data?.flatMap((teacher) => {
    const teacherStats = statsById.get(teacher.id)

    return teacherStats === undefined ? [] : [{ ...teacher, ...teacherStats }]
  })

  return {
    data,
    isPending: sharedTeachers.isPending || stats.isPending,
    isError: sharedTeachers.isError || stats.isError,
  }
}

export function useTeacher(teacherId: number | null) {
  const sharedTeacher = useSharedTeacher(teacherId ?? 0)
  const stats = useQuery({
    queryKey: abstenceKeys.teacher(teacherId ?? 0),
    queryFn: async ({ signal }) => {
      const { data, response } = await api.GET('/api/abstence/{teacherId}', {
        params: { path: { teacherId: teacherId ?? 0 } },
        signal,
      })

      if (!response.ok || data === undefined) {
        throw new ApiError(response.status)
      }

      return toTeacherStats(data)
    },
    enabled: teacherId !== null,
  })

  const data: Teacher | null | undefined =
    sharedTeacher.data === null
      ? null
      : sharedTeacher.data && stats.data
        ? { ...sharedTeacher.data, ...stats.data }
        : undefined

  return {
    data,
    isPending: teacherId !== null && (sharedTeacher.isPending || stats.isPending),
    isError: sharedTeacher.isError || stats.isError,
  }
}

export function useLateArrivals(teacherId: number) {
  return useQuery({
    queryKey: abstenceKeys.lateArrivals(teacherId),
    queryFn: async ({ signal }) => {
      const { data, response } = await api.GET('/api/abstence/{teacherId}/late-arrivals', {
        params: { path: { teacherId } },
        signal,
      })

      if (!response.ok || data === undefined) {
        throw new ApiError(response.status)
      }

      return data.map(toLateArrivalRecord)
    },
  })
}

export function useSubmitLateArrival(teacherId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (values: LateArrivalBody) => {
      const { response } = await api.POST('/api/abstence/{teacherId}/late-arrival', {
        params: { path: { teacherId } },
        body: values,
      })

      if (!response.ok) {
        throw new ApiError(
          response.status,
          response.status === 429 ? getRetryAfterSeconds(response) : null,
        )
      }
    },
    onSuccess: () => {
      // Odpovědí je přepočítaný učitel; invalidace celé featury zvládne seznam i detail najednou.
      queryClient.invalidateQueries({ queryKey: abstenceKeys.all })
    },
  })
}

export function useSubmitMood(teacherId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (values: MoodBody) => {
      const { response } = await api.POST('/api/abstence/{teacherId}/mood', {
        params: { path: { teacherId } },
        body: values,
      })

      if (!response.ok) {
        throw new ApiError(
          response.status,
          response.status === 429 ? getRetryAfterSeconds(response) : null,
        )
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: abstenceKeys.all })
    },
  })
}
