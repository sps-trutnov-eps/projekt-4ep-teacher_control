import { HttpResponse, http } from 'msw'
import type { User } from '@/shared/auth'
import type { SemesterResults } from './types'

/** Společné vývojové MSW handlery hlasování a výsledků. */
const teachers = [
  { teacherId: 1, name: 'Jana Nováková', photoUrl: null, description: 'Učí matematiku.' },
  { teacherId: 2, name: 'Petr Svoboda', photoUrl: null, description: 'Učí informatiku.' },
  { teacherId: 3, name: 'Eva Dvořáková', photoUrl: null, description: '' },
  { teacherId: 4, name: 'Martin Černý', photoUrl: null, description: 'Učí fyziku.' },
]

const titles = [
  { teacherTitleId: 1, title: 'Nejlepší učitel' },
  { teacherTitleId: 2, title: 'Nejvtipnější učitel' },
  { teacherTitleId: 3, title: 'Nejspravedlivější učitel' },
  { teacherTitleId: 4, title: 'Nejlepší vysvětlování' },
]

/** Vývojová data, nikdy se nepoužívají v produkci. */
const initialVotes = [
  { teacherId: 1, teacherTitleId: 1, count: 12 },
  { teacherId: 2, teacherTitleId: 1, count: 9 },
  { teacherId: 2, teacherTitleId: 2, count: 15 },
  { teacherId: 3, teacherTitleId: 2, count: 15 },
  { teacherId: 4, teacherTitleId: 3, count: 4 },
]

type OtherVote = (typeof initialVotes)[number]
interface MockVote {
  userId: string
  teacherTitleId: number
  teacherId: number
}
interface MockState {
  current: number
  otherVotes: OtherVote[]
  votes: MockVote[]
  history: SemesterResults[]
}

const STORAGE_KEY = 'teacher-control.pololeti.mock-v1'
const SESSION_KEY = 'teacher-control.mock-session-user'

function semesterText(pololeti: number) {
  const year = 2026 + Math.floor(pololeti / 2)
  return `${year}/${year + 1} – ${(pololeti % 2) + 1}. pololetí`
}

function initialState(): MockState {
  return { current: 0, otherVotes: initialVotes, votes: [], history: [] }
}

let memoryState = initialState()

function readState(): MockState {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? (JSON.parse(stored) as MockState) : initialState()
  } catch {
    return memoryState
  }
}

function saveState(state: MockState) {
  memoryState = state
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Testovací mock může běžet i bez localStorage.
  }
}

// Pouze MSW simulace serverové session, stejný klíč jako existující mock přihlášení.
function sessionUser(): User | null {
  try {
    const stored = sessionStorage.getItem(SESSION_KEY)
    return stored ? (JSON.parse(stored) as User) : null
  } catch {
    return null
  }
}

function myVote(state: MockState, user: User, teacherTitleId: number) {
  return state.votes.find(
    (vote) => vote.userId === (user.email ?? user.id) && vote.teacherTitleId === teacherTitleId,
  )
}

function voteCount(state: MockState, teacherId: number, teacherTitleId: number) {
  const others = state.otherVotes
    .filter((vote) => vote.teacherId === teacherId && vote.teacherTitleId === teacherTitleId)
    .reduce((sum, vote) => sum + vote.count, 0)
  const own = state.votes.filter(
    (vote) => vote.teacherId === teacherId && vote.teacherTitleId === teacherTitleId,
  ).length
  return others + own
}

function toCard(teacher: (typeof teachers)[number], state: MockState, user: User) {
  return {
    ...teacher,
    pololeti: state.current,
    pololetiText: semesterText(state.current),
    titles: titles.map((title) => ({
      ...title,
      votes: voteCount(state, teacher.teacherId, title.teacherTitleId),
      myVoteTeacherId: myVote(state, user, title.teacherTitleId)?.teacherId ?? null,
    })),
  }
}

function toOverview(state: MockState, user: User) {
  return {
    pololeti: state.current,
    pololetiText: semesterText(state.current),
    categories: titles.map((title) => {
      const votedTeacher = teachers.find(
        (teacher) => teacher.teacherId === myVote(state, user, title.teacherTitleId)?.teacherId,
      )
      return {
        ...title,
        myVote: votedTeacher
          ? { teacherId: votedTeacher.teacherId, teacherName: votedTeacher.name }
          : null,
      }
    }),
  }
}

function toResults(state: MockState, isClosed: boolean): SemesterResults {
  return {
    pololeti: state.current,
    pololetiText: semesterText(state.current),
    isClosed,
    categories: titles.map((title) => {
      const sorted = teachers
        .map(({ teacherId, name, photoUrl }) => ({
          teacherId,
          name,
          photoUrl,
          votes: voteCount(state, teacherId, title.teacherTitleId),
        }))
        .sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name, 'cs'))
      const ranking = sorted.map((entry) => ({
        ...entry,
        rank: sorted.findIndex((other) => other.votes === entry.votes) + 1,
      }))
      return {
        ...title,
        ranking,
        winnerTeacherIds: isClosed
          ? ranking
              .filter((entry) => entry.rank === 1 && entry.votes > 0)
              .map((entry) => entry.teacherId)
          : [],
      }
    }),
  }
}

function unauthorized() {
  return new HttpResponse(null, { status: 401 })
}

export const pololetiHandlers = [
  http.get('*/api/pololeti/semesters', () => {
    if (!sessionUser()) return unauthorized()
    const state = readState()
    return HttpResponse.json([
      { pololeti: state.current, pololetiText: semesterText(state.current), isClosed: false },
      ...state.history
        .map(({ pololeti, pololetiText, isClosed }) => ({ pololeti, pololetiText, isClosed }))
        .reverse(),
    ])
  }),

  http.get('*/api/pololeti/results', ({ request }) => {
    if (!sessionUser()) return unauthorized()
    const raw = new URL(request.url).searchParams.get('pololeti')
    if (raw === null || !/^\d+$/.test(raw)) return new HttpResponse(null, { status: 400 })
    const state = readState()
    const pololeti = Number(raw)
    const results =
      pololeti === state.current
        ? toResults(state, false)
        : state.history.find((item) => item.pololeti === pololeti)
    return results ? HttpResponse.json(results) : new HttpResponse(null, { status: 404 })
  }),

  http.post('*/api/pololeti/close', async ({ request }) => {
    const user = sessionUser()
    if (!user) return unauthorized()
    if (!user.roles.includes('admin')) return new HttpResponse(null, { status: 403 })
    const body = (await request.json()) as { pololeti?: unknown }
    if (typeof body.pololeti !== 'number' || !Number.isInteger(body.pololeti)) {
      return new HttpResponse(null, { status: 400 })
    }
    const state = readState()
    if (state.history.some((item) => item.pololeti === body.pololeti)) {
      return new HttpResponse(null, { status: 409 })
    }
    if (body.pololeti !== state.current) return new HttpResponse(null, { status: 404 })
    const closed = toResults(state, true)
    saveState({
      current: state.current + 1,
      history: [...state.history, closed],
      otherVotes: [],
      votes: [],
    })
    return HttpResponse.json({
      closedPololeti: closed.pololeti,
      currentPololeti: closed.pololeti + 1,
    })
  }),

  http.get('*/api/pololeti/teachers/:teacherId/awards', ({ params }) => {
    if (!sessionUser()) return unauthorized()
    const teacherId = Number(params.teacherId)
    if (!teachers.some((teacher) => teacher.teacherId === teacherId)) {
      return new HttpResponse(null, { status: 404 })
    }
    const awards = readState().history.flatMap((semester) =>
      semester.categories
        .filter((category) => category.winnerTeacherIds.includes(teacherId))
        .map((category) => ({
          teacherTitleId: category.teacherTitleId,
          title: category.title,
          pololeti: semester.pololeti,
          pololetiText: semester.pololetiText,
        })),
    )
    return HttpResponse.json(awards)
  }),

  http.get('*/api/pololeti/categories', () => {
    const user = sessionUser()
    return user ? HttpResponse.json(toOverview(readState(), user)) : unauthorized()
  }),

  // Stávající sdílený seznam používají i testy mimo Pololetí; jeho ochrana patří do D4.1.
  http.get('*/api/pololeti/teachers', () =>
    HttpResponse.json(
      teachers.map(({ teacherId, name, photoUrl }) => ({ teacherId, name, photoUrl })),
    ),
  ),

  http.get('*/api/pololeti/teachers/:teacherId', ({ params }) => {
    const user = sessionUser()
    if (!user) return unauthorized()
    const teacher = teachers.find((candidate) => candidate.teacherId === Number(params.teacherId))
    return teacher
      ? HttpResponse.json(toCard(teacher, readState(), user))
      : new HttpResponse(null, { status: 404 })
  }),

  http.post('*/api/pololeti/teachers/:teacherId/votes', async ({ request, params }) => {
    const user = sessionUser()
    if (!user) return unauthorized()
    const teacher = teachers.find((candidate) => candidate.teacherId === Number(params.teacherId))
    if (!teacher) return new HttpResponse(null, { status: 404 })
    const body = (await request.json()) as { teacherTitleId?: unknown }
    const title = titles.find((candidate) => candidate.teacherTitleId === body.teacherTitleId)
    if (!title) return new HttpResponse(null, { status: 404 })
    const state = readState()
    const userId = user.email ?? user.id
    state.votes = state.votes.filter(
      (vote) => vote.userId !== userId || vote.teacherTitleId !== title.teacherTitleId,
    )
    state.votes.push({ userId, teacherTitleId: title.teacherTitleId, teacherId: teacher.teacherId })
    saveState(state)
    return HttpResponse.json(toCard(teacher, state, user))
  }),
]
