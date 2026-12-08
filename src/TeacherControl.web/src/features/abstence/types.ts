import type { components } from '@/shared/api'
import type { Teacher as SharedTeacher } from '@/shared/teachers'

/**
 * Tvary z API se neopisují ručně — mapují se ze schématu generovaného `pnpm gen:api`
 * (zdroj: docs/api/TeacherControl.Api.json, featura Abstence).
 */

export type TeacherAbstenceDto = components['schemas']['TeacherAbstenceDto']
export type LateArrivalRecordDto = components['schemas']['LateArrivalRecordDto']

/** Čísla z API se při mapování převádějí na `number`; schéma je kvůli strict OpenAPI drží i jako string. */
export interface TeacherStats {
  id: number
  rating: number | null
  mood: number
  lateArrivalMinutesToday: number
}

/** Učitel v seznamu / profilu — identita ze shared/teachers, statistiky z Abstence API. */
export interface Teacher extends SharedTeacher, TeacherStats {}

/** Jeden záznam pozdního příchodu z GET /api/abstence/{teacherId}/late-arrivals. */
export interface LateArrivalRecord {
  date: string
  minutes: number
}

export type MoodLevel = 'good' | 'neutral' | 'bad'

/** Tělo POST /api/abstence/{teacherId}/late-arrival. */
export type LateArrivalBody = components['schemas']['SubmitLateArrivalRequest']

/** Tělo POST /api/abstence/{teacherId}/mood — hodnota nálady 1–5. */
export type MoodBody = components['schemas']['SubmitMoodRequest']
