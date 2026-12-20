import { HttpResponse, http } from 'msw'
import type { TeacherListItem, TeacherDetails } from './types'

const teachers: TeacherListItem[] = [
  {
    id: 1,
    fullName: 'Jan Novák',
    imageUrl: 'https://images.unsplash.com/photo-1591880765528-4f5630af786c?w=160',
    review: 4,
  },
  {
    id: 2,
    fullName: 'Petr Svoboda',
    imageUrl: '',
    review: 5,
  },
  {
    id: 3,
    fullName: 'Marie Dvořáková',
    imageUrl: '',
    review: 0,
  },
]

const profileDefaults = {
  userReviewed: { did: false, rating: 0, link: '' },
  longestLateArrival: { time: 0, date: null, link: '' },
  mood: { content: 3, link: '' },
  bingoOfDay: { exists: false, content: '', link: '' },
}

const awardDefaults = { link: '/pololeti', year: 0 }

const teacherDetails: Record<number, TeacherDetails> = {
  1: {
    ...profileDefaults,
    bio: 'Informace o učitelovi. Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
    abstention: 5,
    binginess: 3,
    awards: [
      {
        ...awardDefaults,
        award: 'Pololetí jenž učitel vyhrál.',
      },
    ],
  },
  2: {
    ...profileDefaults,
    bio: 'Informace o dalším učiteli...',
    abstention: 4,
    binginess: 5,
    awards: [],
  },
  3: {
    ...profileDefaults,
    bio: 'Další popis učitelky...',
    abstention: 3,
    binginess: 2,
    awards: [
      {
        ...awardDefaults,
        award: 'Nejlepší učitel druhého pololetí.',
      },
    ],
  },
}

export const ratingHandlers = [
  // Seznam učitelů pro rating podle GET /api/rating/teachers
  http.get('*/api/rating/teachers', () => HttpResponse.json(teachers)),

  // Detail učitele podle GET /api/rating/teacher/{teacherId}
  // Vrací pouze doplňující údaje (bio, abstention, binginess, awards) bez duplikace dat, která jsou už v paměti
  http.get('*/api/rating/teacher/:teacherId', ({ params }) => {
    const id = Number(params.teacherId)
    const details = teacherDetails[id]
    if (details) {
      return HttpResponse.json(details)
    }
    return new HttpResponse(null, { status: 404 })
  }),

  // Zpětná kompatibilita pro profil endpoint pokud by byl volán
  http.get('*/api/rating/teacher/:teacherId/profile', ({ params }) => {
    const id = Number(params.teacherId)
    const details = teacherDetails[id]
    const teacher = teachers.find((t) => Number(t.id) === id)
    if (details && teacher) {
      return HttpResponse.json({ ...teacher, ...details })
    }
    return new HttpResponse(null, { status: 404 })
  }),
]

