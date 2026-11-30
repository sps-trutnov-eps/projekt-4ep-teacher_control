import { Notifications } from '@mantine/notifications'
import { MantineProvider } from '@mantine/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { AuthContext, MockAuthProvider, type AuthContextValue } from '@/shared/auth'
import { AbstencePage } from './AbstencePage'
import { TeacherProfilePage } from './TeacherProfilePage'
import type { LateArrivalRecord, Teacher } from './types'

/**
 * Netestujeme přes MSW — openapi-fetch staví `new Request('/api/...')`, což v Node (jsdom
 * nemá fetch) padá na `Invalid URL`. V prohlížeči to funguje. Tady se mockují hooky z `api.ts`
 * (a ApiError/formatRetryAfter se nechají z reálného modulu) a testuje se UI proti návrhu.
 */

const TEACHERS: Teacher[] = [
  {
    teacherId: 1,
    name: 'Jana Nováková',
    photoUrl: null,
    rating: 4.5,
    mood: 1,
    lateArrivalMinutesToday: 0,
  },
  {
    teacherId: 2,
    name: 'Petr Svoboda',
    photoUrl: null,
    rating: 3,
    mood: 4,
    lateArrivalMinutesToday: 15,
  },
  {
    teacherId: 4,
    name: 'Martin Černý',
    photoUrl: null,
    rating: 2,
    mood: 5,
    lateArrivalMinutesToday: 25,
  },
]

const LATE_ARRIVALS: LateArrivalRecord[] = [{ date: '2026-11-30', minutes: 15 }]

const useTeachers = vi.fn().mockReturnValue({ data: TEACHERS, isPending: false, isError: false })
const useLateArrivals = vi.fn().mockReturnValue({
  data: LATE_ARRIVALS,
  isPending: false,
  isError: false,
})
const useTeacher = vi.fn().mockImplementation((id: number) => ({
  data: TEACHERS.find((teacher) => teacher.teacherId === id),
  isPending: false,
  isError: false,
}))
const submitLateArrivalMock = vi.fn()
const useSubmitLateArrival = vi.fn().mockReturnValue({
  mutate: submitLateArrivalMock,
  mutateAsync: submitLateArrivalMock,
  isPending: false,
  isError: false,
  error: null,
})
const submitMoodMock = vi.fn()
const useSubmitMood = vi.fn().mockReturnValue({
  mutate: submitMoodMock,
  mutateAsync: submitMoodMock,
  isPending: false,
  isError: false,
  error: null,
})

vi.mock('./api', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useTeachers: () => useTeachers(),
  useTeacher: (id: number) => useTeacher(id),
  useLateArrivals: (id: number) => useLateArrivals(id),
  useSubmitLateArrival: (id: number) => useSubmitLateArrival(id),
  useSubmitMood: (id: number) => useSubmitMood(id),
}))

/**
 * Otevře kulaté menu v pravém horním rohu profilu a přepne záložku.
 * `hidden: true` je kvůli jsdom: floating-ui nemá rozměry, tak Mantine dropdown schová
 * přes display: none, ale v prohlížeči je vidět. Test potřebuje jen položku kliknout.
 */
async function switchTab(label: 'Zobrazit' | 'Hodnotit') {
  fireEvent.click(screen.getByRole('button', { name: 'Menu profilu učitele' }))
  fireEvent.click(await screen.findByRole('menuitem', { name: label, hidden: true }))
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })

  return render(
    <MantineProvider>
      <Notifications />
      <QueryClientProvider client={queryClient}>
        <MockAuthProvider>
          <AbstencePage />
        </MockAuthProvider>
      </QueryClientProvider>
    </MantineProvider>,
  )
}

function renderProfile(teacherId: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })

  return render(
    <MantineProvider>
      <Notifications />
      <QueryClientProvider client={queryClient}>
        <MockAuthProvider>
          <MemoryRouter initialEntries={[`/ucitel/${teacherId}`]}>
            <Routes>
              <Route path="/ucitel/:teacherId" element={<TeacherProfilePage />} />
            </Routes>
          </MemoryRouter>
        </MockAuthProvider>
      </QueryClientProvider>
    </MantineProvider>,
  )
}

beforeAll(() => {
  // jsdom nemá matchMedia ani ResizeObserver; Mantine je potřebuje.
  window.matchMedia =
    window.matchMedia ??
    vi.fn().mockReturnValue({
      matches: false,
      media: '',
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })

  window.ResizeObserver =
    window.ResizeObserver ??
    class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    }
})

afterEach(() => {
  vi.clearAllMocks()
  sessionStorage.clear()
})

describe('AbstencePage oproti návrhu', () => {
  it('desktop: vyhledávání + seznam učitelů (jméno, hvězdy, kolečko podle nálady)', () => {
    renderPage()

    expect(screen.getByText('Jana Nováková')).toBeTruthy()
    expect(screen.getByText('Petr Svoboda')).toBeTruthy()
    expect(screen.getByText('Martin Černý')).toBeTruthy()

    // Nálada 1 → zelená (Dobrá), 4 a 5 → červená (Špatná).
    expect(screen.getAllByLabelText('Nálada učitele: Dobrá nálada').length).toBeGreaterThan(0)
    expect(screen.getAllByLabelText('Nálada učitele: Špatná nálada').length).toBeGreaterThan(0)
  })

  it('bez výběru netahá detail učitele s ID 0 (ID v databázi začínají na 1)', () => {
    renderPage()

    // Detail vedle seznamu je prázdný, dokud uživatel nikoho nevybere.
    expect(screen.queryByText('Profil učitele — zpoždění a nálada')).toBeNull()
    expect(useTeacher.mock.calls.every(([teacherId]) => teacherId !== 0)).toBe(true)
    expect(useTeacher).toHaveBeenLastCalledWith(null)
  })

  it('vyhledávání filtruje seznam podle jména (filtr řeší frontend)', () => {
    renderPage()

    fireEvent.change(screen.getByLabelText('Vyhledat učitele'), {
      target: { value: 'Svoboda' },
    })

    expect(screen.getByText('Petr Svoboda')).toBeTruthy()
    expect(screen.queryByText('Jana Nováková')).toBeNull()
    expect(screen.queryByText('Martin Černý')).toBeNull()
  })

  it('detail: kulaté menu v pravém horním rohu nabídne Zobrazit/Hodnotit, Zobrazit ukazuje dnešní zpoždění', async () => {
    renderPage()

    fireEvent.click(screen.getByText('Petr Svoboda'))

    expect(screen.getByText('Profil učitele — zpoždění a nálada')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Menu profilu učitele' })).toBeTruthy()

    // Dnešní zpoždění na záložce Zobrazit (text je rozdělený do vnořených elementů).
    expect(screen.getByText(/Dnes nahlášeno/)).toBeTruthy()
    expect(screen.getAllByText('15 min').length).toBeGreaterThan(0)

    // Metr nálady je na Zobrazit jen pro čtení — žádná tlačítka úrovní.
    expect(screen.queryByRole('button', { name: /Nastavit náladu/ })).toBeNull()
    expect(screen.getAllByLabelText('Nálada učitele: Špatná nálada').length).toBeGreaterThan(0)

    // Obě záložky se ukážou až po kliknutí na kulaté tlačítko.
    expect(screen.queryByRole('menuitem', { name: 'Zobrazit', hidden: true })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Menu profilu učitele' }))
    expect(await screen.findByRole('menuitem', { name: 'Zobrazit', hidden: true })).toBeTruthy()
    expect(await screen.findByRole('menuitem', { name: 'Hodnotit', hidden: true })).toBeTruthy()

    fireEvent.click(screen.getByRole('menuitem', { name: 'Hodnotit', hidden: true }))
    expect(await screen.findByRole('button', { name: /Nastavit náladu na 1 z 5/ })).toBeTruthy()

    // Historie pozdních příchodů se tahá z reálného endpointu přes useLateArrivals.
    expect(screen.getByText('Historie pozdních příchodů')).toBeTruthy()
    expect(screen.getByText('30. 11. 2026')).toBeTruthy()
    expect(screen.getAllByText('15 min').length).toBeGreaterThan(0)
    expect(useLateArrivals).toHaveBeenCalledWith(2)
  })

  it('Hodnotit: klik na úroveň v metru jen vybere, uloží se až tlačítkem Uložit', async () => {
    renderPage()

    fireEvent.click(screen.getByText('Petr Svoboda'))
    await switchTab('Hodnotit')

    fireEvent.click(screen.getByRole('button', { name: /Nastavit náladu na 2 z 5/ }))

    // Výběr nálady se zatím nikam neposílá — uživatel může chybu ještě opravit.
    expect(submitMoodMock).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Uložit' }))

    await waitFor(() => {
      expect(submitMoodMock).toHaveBeenCalledWith({ value: 2 })
    })
    // Zpoždění se neměnilo, tak se neposílá (sdílený cooldown by druhé volání odmítlo).
    expect(submitLateArrivalMock).not.toHaveBeenCalled()
  })

  it('Hodnotit: rychlé tlačítko +5 jen vyplní pole, odešle se až Uložit', async () => {
    renderPage()

    fireEvent.click(screen.getByText('Petr Svoboda'))
    await switchTab('Hodnotit')

    fireEvent.click(screen.getByRole('button', { name: '+5' }))

    expect(submitLateArrivalMock).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Uložit' }))

    await waitFor(() => {
      expect(submitLateArrivalMock).toHaveBeenCalledWith({ minutes: 5 })
    })
    // Nálada se nevybrala, tak se neposílá.
    expect(submitMoodMock).not.toHaveBeenCalled()
  })

  it('Hodnotit: Uložit odešle zpoždění i náladu jedním klikem', async () => {
    renderPage()

    fireEvent.click(screen.getByText('Petr Svoboda'))
    await switchTab('Hodnotit')

    fireEvent.click(screen.getByRole('button', { name: '+15' }))
    fireEvent.click(screen.getByRole('button', { name: /Nastavit náladu na 3 z 5/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Uložit' }))

    await waitFor(() => {
      expect(submitLateArrivalMock).toHaveBeenCalledWith({ minutes: 15 })
      expect(submitMoodMock).toHaveBeenCalledWith({ value: 3 })
    })
  })

  it('Hodnotit: bez jakékoli změny se Uložit nic neodešle', async () => {
    renderPage()

    fireEvent.click(screen.getByText('Petr Svoboda'))
    await switchTab('Hodnotit')

    fireEvent.click(screen.getByRole('button', { name: 'Uložit' }))

    await waitFor(() => {
      expect(screen.getByText('Nic se nezměnilo — uprav zpoždění nebo náladu.')).toBeTruthy()
    })
    expect(submitLateArrivalMock).not.toHaveBeenCalled()
    expect(submitMoodMock).not.toHaveBeenCalled()
  })

  it('Hodnotit: custom 0 minut projde validací Zod a neodešle se', async () => {
    renderPage()

    fireEvent.click(screen.getByText('Petr Svoboda'))
    await switchTab('Hodnotit')

    fireEvent.change(screen.getByLabelText('Vlastní zpoždění (minuty)'), {
      target: { value: '0' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Uložit' }))

    await waitFor(() => {
      expect(screen.getByText('Zpoždění musí být alespoň 1 minuta.')).toBeTruthy()
    })
    expect(submitLateArrivalMock).not.toHaveBeenCalled()
    expect(submitMoodMock).not.toHaveBeenCalled()
  })

  it('profil /ucitel/<id> načte učitele i historii a nabídne návrat na seznam', () => {
    renderProfile('2')

    expect(useTeacher).toHaveBeenLastCalledWith(2)
    expect(useLateArrivals).toHaveBeenCalledWith(2)
    expect(screen.getByText('Petr Svoboda')).toBeTruthy()
    expect(screen.getByText('Profil učitele — zpoždění a nálada')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Zpět na seznam učitelů' })).toBeTruthy()
    expect(screen.getByText('Historie pozdních příchodů')).toBeTruthy()
  })

  it('profil /ucitel/<id> s neplatným ID nezavolá API', () => {
    renderProfile('abc')

    expect(screen.getByText('Profil učitele nemá platné ID.')).toBeTruthy()
    expect(useTeacher).toHaveBeenLastCalledWith(null)
    expect(useLateArrivals).not.toHaveBeenCalled()
  })

  it('nepřihlášený uživatel nevidí žádná data o učitelích', () => {
    const unauthenticated: AuthContextValue = {
      user: null,
      isAuthenticated: false,
      roles: [],
      hasRole: () => false,
      login: async () => {},
      logout: async () => {},
    }
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    })

    render(
      <MantineProvider>
        <Notifications />
        <QueryClientProvider client={queryClient}>
          <AuthContext value={unauthenticated}>
            <AbstencePage />
          </AuthContext>
        </QueryClientProvider>
      </MantineProvider>,
    )

    expect(screen.getByText('Pro zobrazení této stránky se musíš přihlásit.')).toBeTruthy()
    expect(screen.queryByText('Jana Nováková')).toBeNull()
    expect(useTeachers).not.toHaveBeenCalled()
  })

  it('mobil: řádek se rozklikne s detailem (varianta z mobilního návrhu)', async () => {
    const original = window.matchMedia
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      media: '',
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })

    try {
      renderPage()

      fireEvent.click(screen.getByText('Jana Nováková'))

      // Po rozkliku se uvnitř řádku objeví detail s metrem a dnešním zpožděním. Vedle může
      // zůstat i desktopový detail, takže obsahů "Dnes nahlášeno" může být víc.
      await waitFor(() => {
        expect(screen.getAllByLabelText('Nálada učitele: Dobrá nálada').length).toBeGreaterThan(0)
        expect(screen.getAllByText(/Dnes nahlášeno/).length).toBeGreaterThan(0)
      })
    } finally {
      window.matchMedia = original
    }
  })
})
