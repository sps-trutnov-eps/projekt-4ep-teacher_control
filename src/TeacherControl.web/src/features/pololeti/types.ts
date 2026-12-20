import type { components } from '@/shared/api'

/**
 * Tvary z API se neopisují ručně — mapují se ze schématu generovaného `pnpm gen:api`
 * (zdroj: docs/api/TeacherControl.Api.json, featura Pololeti).
 */

type PololetiTeacherDto = components['schemas']['PololetiTeacherDto']
type TeacherCardDto = components['schemas']['TeacherCardDto']
type TitleVotesDto = components['schemas']['TitleVotesDto']

/** Backend serializuje čísla jako JSON number; ve schématu mají kvůli strict OpenAPI i string tvar. */
type AsNumber<T> = T extends string | number ? number : T

/** Položka seznamu učitelů (z backend DTO PololetiTeacherDto). */
export interface PololetiTeacher {
  teacherId: AsNumber<PololetiTeacherDto['teacherId']>
  name: PololetiTeacherDto['name']
  photoUrl: PololetiTeacherDto['photoUrl']
}

/** Titul s počtem hlasů pro daného učitele (z backend DTO TitleVotesDto). */
export interface TitleVotes {
  teacherTitleId: AsNumber<TitleVotesDto['teacherTitleId']>
  title: TitleVotesDto['title']
  votes: AsNumber<TitleVotesDto['votes']>
  /** Učitel, kterému přihlášený uživatel o tento titul hlasuje. Null = ještě nehlasoval. */
  myVoteTeacherId: AsNumber<TitleVotesDto['myVoteTeacherId']>
}

/** Karta učitele včetně stavu hlasování v aktuálním pololetí (z backend DTO TeacherCardDto). */
export interface TeacherCard {
  teacherId: AsNumber<TeacherCardDto['teacherId']>
  name: TeacherCardDto['name']
  photoUrl: TeacherCardDto['photoUrl']
  description: TeacherCardDto['description']
  pololeti: AsNumber<TeacherCardDto['pololeti']>
  pololetiText: TeacherCardDto['pololetiText']
  titles: TitleVotes[]
}

/**
 * Přehled kategorií a toho, kde přihlášený žák hlasoval. Endpoint `GET /api/pololeti/categories`
 * zatím není v OpenAPI (návrh tvaru čeká na potvrzení s backendem), proto je tvar popsaný ručně
 * a volá se přes `fetchJson`. Až bude ve schématu, tenhle typ zahodit.
 */
export interface CategoryOverviewItem {
  teacherTitleId: number
  title: string
  /** Učitel, kterému žák v kategorii hlasoval. Null = ještě nehlasoval. */
  myVote: { teacherId: number; teacherName: string } | null
}

export interface PololetiOverview {
  pololeti: number
  pololetiText: string
  categories: CategoryOverviewItem[]
}

// Dočasné DTO pro D4.3: endpointy ještě nejsou v OpenAPI.
export interface Semester {
  pololeti: number
  pololetiText: string
  isClosed: boolean
}

export interface RankingEntry {
  teacherId: number
  name: string
  photoUrl: string | null
  votes: number
  rank: number
}

export interface CategoryResult {
  teacherTitleId: number
  title: string
  ranking: RankingEntry[]
  winnerTeacherIds: number[]
}

export interface SemesterResults extends Semester {
  categories: CategoryResult[]
}

export interface TeacherAward {
  teacherTitleId: number
  title: string
  pololeti: number
  pololetiText: string
}

export interface CloseSemesterResponse {
  closedPololeti: number
  currentPololeti: number
}
