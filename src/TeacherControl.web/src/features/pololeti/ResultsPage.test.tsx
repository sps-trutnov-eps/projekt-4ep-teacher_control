import { MantineProvider } from '@mantine/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { AuthContext, RequireAuth, type AuthContextValue, type User } from '@/shared/auth'
import { fetchJson } from '@/shared/api'
import { theme } from '@/shared/theme'
import { ResultsPage } from './ResultsPage'
import { TeacherAwards } from './components/TeacherAwards'
import type { SemesterResults, TeacherAward } from './types'

const student: User = { id: 'student', displayName: 'Student', roles: ['student'] }
const admin: User = { id: 'admin', displayName: 'Správce', roles: ['admin'] }

function setSession(user: User | null) {
  if (user) sessionStorage.setItem('teacher-control.mock-session-user', JSON.stringify(user))
  else sessionStorage.removeItem('teacher-control.mock-session-user')
}

function renderPage(user: User | null, children: ReactNode = <ResultsPage />) {
  setSession(user)
  const auth: AuthContextValue = {
    user,
    roles: user?.roles ?? [],
    isAuthenticated: user !== null,
    hasRole: (role) => user?.roles.includes(role) ?? false,
    login: async () => {},
    logout: async () => {},
  }
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return render(
    <MantineProvider theme={theme}>
      <QueryClientProvider client={queryClient}>
        <AuthContext value={auth}>
          <MemoryRouter initialEntries={['/pololeti/vysledky']}>
            <Routes>
              <Route path="/pololeti/vysledky" element={<RequireAuth>{children}</RequireAuth>} />
              <Route path="/login" element={<h1>Přihlášení</h1>} />
            </Routes>
          </MemoryRouter>
        </AuthContext>
      </QueryClientProvider>
    </MantineProvider>,
  )
}

beforeEach(() => {
  localStorage.removeItem('teacher-control.pololeti.mock-v1')
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
    configurable: true,
    value: vi.fn(),
  })
})
afterEach(() => {
  cleanup()
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView')
  localStorage.removeItem('teacher-control.pololeti.mock-v1')
  setSession(null)
})

async function closeCurrent() {
  fireEvent.click(await screen.findByRole('button', { name: 'Uzavřít pololetí' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Potvrdit uzavření' }))
  await screen.findByText('Výsledky byly uloženy a nové pololetí je připravené.')
}

test('žák vidí žebříčky a filtr kategorií, ale nemůže uzavřít pololetí', async () => {
  renderPage(student)
  await waitFor(
    () => {
      const ranking = screen.getByRole('region', { name: 'Nejlepší učitel' })
      expect(within(ranking).getByText('Hlasů: 12')).toBeDefined()
      expect(screen.getAllByRole('region')).toHaveLength(4)
    },
    { timeout: 5000 },
  )
  expect(screen.queryByRole('button', { name: 'Uzavřít pololetí' })).toBeNull()
  expect(screen.queryByText('🏆 Vítěz kategorie')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Nejvtipnější učitel' }))
  await waitFor(
    () => {
      expect(screen.queryByRole('region', { name: 'Nejlepší učitel' })).toBeNull()
      expect(screen.getByRole('region', { name: 'Nejvtipnější učitel' })).toBeDefined()
    },
    { timeout: 5000 },
  )
})

test('správce může zrušit potvrzení a poté uzavřít pololetí', async () => {
  renderPage(admin)
  fireEvent.click(await screen.findByRole('button', { name: 'Uzavřít pololetí' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Zrušit' }))
  expect(screen.getByText('Aktuální pololetí')).toBeDefined()
  await closeCurrent()
  const ranking = await screen.findByRole('region', { name: 'Nejlepší učitel' })
  expect(within(ranking).getAllByText('Hlasů: 0')).toHaveLength(4)
  fireEvent.click(screen.getByRole('combobox', { name: 'Vyber pololetí' }))
  fireEvent.click(
    await screen.findByRole('option', { name: '2026/2027 – 1. pololetí – uzavřené', hidden: true }),
  )
  const tied = await screen.findByRole('region', { name: 'Nejvtipnější učitel' })
  expect(await within(tied).findAllByText('🏆 Vítěz kategorie')).toHaveLength(2)
  expect(within(tied).getAllByText('1.')).toHaveLength(2)
  expect(within(tied).getAllByText('3.')).toHaveLength(2)
  expect(screen.getByText('Bez vítěze – žádné hlasy.')).toBeDefined()
  expect(screen.queryByRole('button', { name: 'Uzavřít pololetí' })).toBeNull()
})

test('ocenění obsahuje pouze uzavřená pololetí a přežije nové načtení', async () => {
  const view = renderPage(admin, <TeacherAwards teacherId={1} />)
  expect(await screen.findByText('Zatím bez ocenění')).toBeDefined()
  view.unmount()
  await fetchJson('/pololeti/close', { method: 'POST', body: JSON.stringify({ pololeti: 0 }) })
  const results = renderPage(student, <TeacherAwards teacherId={1} />)
  expect(await screen.findByText('Nejlepší učitel')).toBeDefined()
  expect(screen.getByText('2026/2027 – 1. pololetí')).toBeDefined()
  results.unmount()
  renderPage(student, <TeacherAwards teacherId={999} />)
  expect(await screen.findByText('Ocenění se nepodařilo načíst.')).toBeDefined()
})

test('odhlášený je přesměrován a výsledkové API vrací 401', async () => {
  renderPage(null)
  expect(await screen.findByRole('heading', { name: 'Přihlášení' })).toBeDefined()
  expect(screen.queryByText('Jana Nováková')).toBeNull()
  await expect(fetchJson('/pololeti/results?pololeti=0')).rejects.toThrow('401')
  await expect(fetchJson('/pololeti/semesters')).rejects.toThrow('401')
  await expect(fetchJson('/pololeti/teachers/1/awards')).rejects.toThrow('401')
})

test('mock odmítá uzavření žákem a dvojité uzavření správcem', async () => {
  const close = () =>
    fetchJson('/pololeti/close', { method: 'POST', body: JSON.stringify({ pololeti: 0 }) })
  setSession(student)
  await expect(close()).rejects.toThrow('403')
  setSession(admin)
  await close()
  await expect(close()).rejects.toThrow('409')
  const previous = await fetchJson<SemesterResults>('/pololeti/results?pololeti=0')
  const current = await fetchJson<SemesterResults>('/pololeti/results?pololeti=1')
  expect(previous.isClosed).toBe(true)
  expect(previous.categories[1].winnerTeacherIds).toEqual([3, 2])
  expect(previous.categories[3].winnerTeacherIds).toEqual([])
  expect(
    current.categories.every((category) => category.ranking.every((entry) => entry.votes === 0)),
  ).toBe(true)
  const awards = await fetchJson<TeacherAward[]>('/pololeti/teachers/2/awards')
  expect(awards).toHaveLength(1)
})
