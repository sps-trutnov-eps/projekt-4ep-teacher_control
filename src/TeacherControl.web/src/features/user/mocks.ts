import { HttpResponse, http } from 'msw'
import type { User } from '@/shared/auth'
import type { UserActivityResponse } from './types'

const SESSION_USER_KEY = 'teacher-control.mock-session-user'

const EMPTY_ACTIVITY: UserActivityResponse = {
  reviews: [],
  pololetiVotes: [],
  bingoQuotes: [],
}

const DEFAULT_STUDENT_ACTIVITY: UserActivityResponse = {
  reviews: [
    {
      id: 1,
      teacherId: 1,
      teacherName: 'Mgr. Jan Novák',
      content: 'Výborný výklad a férový přístup při zkoušení.',
      createdAt: '2026-11-10T09:15:00.000Z',
      updatedAt: null,
    },
  ],
  pololetiVotes: [
    {
      teacherTitleId: 1,
      title: 'Učitel roku',
      teacherId: 1,
      teacherName: 'Mgr. Jan Novák',
      pololeti: 0,
      pololetiText: '2026/2027 – 1. pololetí',
      votedOn: '2026-11-12T14:20:00.000Z',
    },
  ],
  bingoQuotes: [
    {
      id: 1,
      teacherId: 3,
      teacherName: 'Jan Šimeček',
      quote: 'Fetu je ve světě dost.',
      approvalStatus: 'approved',
    },
    {
      id: 2,
      teacherId: 8,
      teacherName: 'Jakub Šenkýř',
      quote: 'Tohle bude určitě u maturity.',
      approvalStatus: 'pending',
    },
  ],
}

const MOCK_ACTIVITY_BY_USER: Record<string, UserActivityResponse> = {
  'usr-demo': DEFAULT_STUDENT_ACTIVITY,
  'u-test': DEFAULT_STUDENT_ACTIVITY,
}

function getSessionUser(): User | null {
  try {
    const raw = sessionStorage.getItem(SESSION_USER_KEY)
    return raw ? (JSON.parse(raw) as User) : null
  } catch {
    return null
  }
}

export const userHandlers = [
  http.get('*/api/auth/me/activity', () => {
    const sessionUser = getSessionUser()
    if (!sessionUser) {
      return HttpResponse.json(DEFAULT_STUDENT_ACTIVITY)
    }

    return HttpResponse.json(MOCK_ACTIVITY_BY_USER[sessionUser.id] ?? EMPTY_ACTIVITY)
  }),
]
