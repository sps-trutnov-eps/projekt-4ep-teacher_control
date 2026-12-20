import { HttpResponse, http } from 'msw'

/**
 * Mocky pro featuru Abstence — endpointy jsou už ve schématu (docs/api/TeacherControl.Api.json),
 * ale lokálně nemusí backend (ani jeho Postgres) běžet. MSW je defaultně zapnutý ve vývoji
 * (vypne se přes VITE_USE_MOCKS=false), takže featura funguje i bez backendu.
 *
 * Pokryté endpointy:
 * - GET  /api/abstence
 * - GET  /api/abstence/{teacherId}
 * - GET  /api/abstence/{teacherId}/late-arrivals
 * - POST /api/abstence/{teacherId}/late-arrival  { minutes }
 * - POST /api/abstence/{teacherId}/mood          { value: 1–5 }
 */

interface LateArrivalRecord {
  date: string
  minutes: number
}

interface MockTeacher {
  teacherId: number
  name: string
  photoUrl: string | null
  rating: number | null
  mood: number
  lateArrivals: LateArrivalRecord[]
  lastLateArrivalAt: Date | null
  lastMoodAt: Date | null
}

/** Datum ve tvaru, který posílá backend (`DateOnly` → `YYYY-MM-DD`). */
function localDate(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/** Výchozí data mocku; `resetAbstenceMocks()` je vrací před každým testem. */
function createTeachers(): MockTeacher[] {
  return [
    {
      teacherId: 1,
      name: 'Jana Nováková',
      photoUrl: null,
      rating: 4.5,
      mood: 2,
      lateArrivals: [],
      lastLateArrivalAt: null,
      lastMoodAt: null,
    },
    {
      teacherId: 2,
      name: 'Petr Svoboda',
      photoUrl: null,
      rating: 3,
      mood: 4,
      lateArrivals: [{ date: localDate(), minutes: 15 }],
      lastLateArrivalAt: null,
      lastMoodAt: null,
    },
    {
      teacherId: 3,
      name: 'Eva Dvořáková',
      photoUrl: null,
      rating: null,
      mood: 3,
      lateArrivals: [],
      lastLateArrivalAt: null,
      lastMoodAt: null,
    },
    {
      teacherId: 4,
      name: 'Martin Černý',
      photoUrl: null,
      rating: 2,
      mood: 5,
      lateArrivals: [
        { date: localDate(), minutes: 10 },
        { date: localDate(), minutes: 15 },
      ],
      lastLateArrivalAt: null,
      lastMoodAt: null,
    },
  ]
}

let teachers = createTeachers()

/** Testy si mezi sebou musí vrátit data do výchozího stavu, jinak by se táhl cooldown. */
export function resetAbstenceMocks(): void {
  teachers = createTeachers()
}

const COOLDOWN_MS = 30 * 60 * 1000

function toDto(teacher: MockTeacher) {
  const today = localDate()
  const lateArrivalMinutesToday = teacher.lateArrivals
    .filter((record) => record.date === today)
    .reduce((total, record) => total + record.minutes, 0)

  return {
    teacherId: teacher.teacherId,
    name: teacher.name,
    photoUrl: teacher.photoUrl,
    rating: teacher.rating,
    mood: teacher.mood,
    lateArrivalMinutesToday,
  }
}

/**
 * Chování odpovídá backendu: pozdní příchod a nálada mají oddělené 30minutové cooldowny
 * per učitel (429 + Retry-After). Oba typy zápisu se proto můžou uložit i v jednom kroku.
 */
function checkCooldown(
  lastSubmissionAt: Date | null,
  now = Date.now(),
): HttpResponse<string> | null {
  if (lastSubmissionAt !== null && now - lastSubmissionAt.getTime() < COOLDOWN_MS) {
    const retryAfterSeconds = Math.ceil((COOLDOWN_MS - (now - lastSubmissionAt.getTime())) / 1000)
    return HttpResponse.json('A submission for this teacher was made less than 30 minutes ago.', {
      status: 429,
      headers: { 'Retry-After': String(retryAfterSeconds) },
    })
  }

  return null
}

function findTeacher(teacherId: string | readonly string[] | undefined): MockTeacher | undefined {
  return teachers.find((candidate) => candidate.teacherId === Number(teacherId))
}

export const abstenceHandlers = [
  http.get('*/api/abstence', () => HttpResponse.json(teachers.map(toDto))),

  http.get('*/api/abstence/:teacherId/late-arrivals', ({ params }) => {
    const teacher = findTeacher(params.teacherId)

    return teacher === undefined
      ? new HttpResponse(null, { status: 404 })
      : HttpResponse.json(teacher.lateArrivals)
  }),

  http.get('*/api/abstence/:teacherId', ({ params }) => {
    const teacher = findTeacher(params.teacherId)

    return teacher === undefined
      ? new HttpResponse(null, { status: 404 })
      : HttpResponse.json(toDto(teacher))
  }),

  http.post('*/api/abstence/:teacherId/late-arrival', async ({ request, params }) => {
    const teacher = findTeacher(params.teacherId)

    if (teacher === undefined) {
      return new HttpResponse(null, { status: 404 })
    }

    const cooldown = checkCooldown(teacher.lastLateArrivalAt)
    if (cooldown !== null) {
      return cooldown
    }

    const body = (await request.json()) as { minutes?: unknown }
    if (
      typeof body.minutes !== 'number' ||
      !Number.isInteger(body.minutes) ||
      body.minutes < 1 ||
      body.minutes > 480
    ) {
      return HttpResponse.json('Minutes must be between 1 and 480.', { status: 400 })
    }

    teacher.lateArrivals.push({ date: localDate(), minutes: body.minutes })
    teacher.lastLateArrivalAt = new Date()

    return HttpResponse.json(toDto(teacher))
  }),

  http.post('*/api/abstence/:teacherId/mood', async ({ request, params }) => {
    const teacher = findTeacher(params.teacherId)

    if (teacher === undefined) {
      return new HttpResponse(null, { status: 404 })
    }

    const cooldown = checkCooldown(teacher.lastMoodAt)
    if (cooldown !== null) {
      return cooldown
    }

    const body = (await request.json()) as { value?: unknown }
    if (typeof body.value !== 'number' || body.value < 1 || body.value > 5) {
      return HttpResponse.json('Value must be between 1 and 5.', { status: 400 })
    }

    teacher.mood = body.value
    teacher.lastMoodAt = new Date()

    return HttpResponse.json(toDto(teacher))
  }),
]
