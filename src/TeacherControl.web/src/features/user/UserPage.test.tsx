import { MantineProvider } from '@mantine/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { server } from '@/mocks/server'
import { AuthContext, type AuthContextValue, type User } from '@/shared/auth'
import { theme } from '@/shared/theme'
import { UserPage } from './UserPage'

function renderPage(authOverride?: Partial<AuthContextValue>) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  const defaultUser: User = {
    id: 'u-test',
    displayName: 'Testovací Uživatel',
    email: 'test.uzivatel@spstrutnov.cz',
    roles: ['student'],
  }

  const authValue: AuthContextValue = {
    user: defaultUser,
    isAuthenticated: true,
    roles: ['student'],
    hasRole: (role) => role === 'student',
    login: async () => {},
    logout: async () => {},
    ...authOverride,
  }

  return render(
    <MantineProvider theme={theme}>
      <QueryClientProvider client={queryClient}>
        <AuthContext value={authValue}>
          <MemoryRouter initialEntries={['/user']}>
            <Routes>
              <Route path="/user" element={<UserPage />} />
              <Route path="/login" element={<div>Přihlašovací stránka</div>} />
            </Routes>
          </MemoryRouter>
        </AuthContext>
      </QueryClientProvider>
    </MantineProvider>,
  )
}

describe('UserPage', () => {
  it('zobrazuje údaje uživatele a všechny tři sekce vlastní aktivity', async () => {
    renderPage()

    expect(screen.getAllByText('Testovací Uživatel').length).toBeGreaterThan(0)
    expect(screen.getAllByText('test.uzivatel@spstrutnov.cz').length).toBeGreaterThan(0)
    expect(screen.getByText('Student')).toBeDefined()
    expect(screen.getByText('u-test')).toBeDefined()

    expect(await screen.findByText('Moje recenze')).toBeDefined()
    expect(await screen.findByText('Výborný výklad a férový přístup při zkoušení.')).toBeDefined()

    expect(screen.getByText('Moje hlasy v pololetním hlasování')).toBeDefined()
    expect(screen.getByText('Učitel roku')).toBeDefined()
    expect(screen.getByText('2026/2027 – 1. pololetí')).toBeDefined()

    expect(screen.getByText('Moje hlášky z binga')).toBeDefined()
    expect(screen.getByText('„Fetu je ve světě dost.“')).toBeDefined()
    expect(screen.getByText('Schváleno')).toBeDefined()
    expect(screen.getByText('Čeká na schválení')).toBeDefined()
  })

  it('jinému uživateli nezobrazí aktivitu prvního uživatele', async () => {
    server.use(
      http.get('*/api/auth/me/activity', () =>
        HttpResponse.json({
          reviews: [],
          pololetiVotes: [],
          bingoQuotes: [],
        }),
      ),
    )

    renderPage({
      user: {
        id: 'u-other',
        displayName: 'Jiný Student',
        email: 'jiny.student@spstrutnov.cz',
        roles: ['student'],
      },
    })

    expect(await screen.findByText('Zatím jste nenapsal(a) žádnou recenzi.')).toBeDefined()
    expect(screen.getByText('Zatím jste v pololetním hlasování nehlasoval(a).')).toBeDefined()
    expect(screen.getByText('Zatím nemáte žádné přidané hlášky z binga.')).toBeDefined()
    expect(screen.queryByText('Výborný výklad a férový přístup při zkoušení.')).toBeNull()
  })

  it('vygeneruje školní e-mail i v případě, že uživatel nemá e-mail explicitně nastavený', async () => {
    const userWithoutEmail: User = {
      id: 'u-fallback',
      displayName: 'Jan Svoboda',
      roles: ['teacher'],
    }

    renderPage({
      user: userWithoutEmail,
      isAuthenticated: true,
      roles: ['teacher'],
      hasRole: (r) => r === 'teacher',
    })

    expect(screen.getAllByText('Jan Svoboda').length).toBeGreaterThan(0)
    expect(screen.getAllByText('jan.svoboda@spstrutnov.cz').length).toBeGreaterThan(0)
    expect(screen.getByText('Učitel')).toBeDefined()
    expect(await screen.findByText('Moje recenze')).toBeDefined()
  })

  it('přesměruje nepřihlášeného uživatele na přihlášení', () => {
    renderPage({
      user: null,
      isAuthenticated: false,
      roles: [],
      hasRole: () => false,
    })

    expect(screen.getByText('Přihlašovací stránka')).toBeDefined()
  })

  it('zavolá funkci logout při kliknutí na tlačítko Odhlásit se', async () => {
    let loggedOut = false
    renderPage({
      logout: async () => {
        loggedOut = true
      },
    })

    const logoutButton = screen.getByRole('button', { name: 'Odhlásit se' })
    await act(async () => {
      fireEvent.click(logoutButton)
    })

    expect(loggedOut).toBe(true)
  })
})
