import { Notifications } from '@mantine/notifications'
import { MantineProvider } from '@mantine/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { HttpResponse, http } from 'msw'
import { afterEach, expect, it, vi } from 'vitest'
import { server } from '@/mocks/server'
import { MockAuthProvider } from '@/shared/auth'
import { theme } from '@/shared/theme'
import { AbstencePage } from './AbstencePage'
import { TeacherAbstenceSection } from './components/TeacherAbstenceSection'
import { resetAbstenceMocks } from './mocks'

/**
 * Testy jedou proti MSW handlerům featury, stejně jako zbytek aplikace. `VITE_API_URL`
 * je v testech nastavené na `http://localhost`, takže openapi-fetch i relativní cesty
 * projdou a handlery je zachytí.
 */

/** Datum, které mocky zapisují k dnešním záznamům (lokální `YYYY-MM-DD`). */
function todayLabel(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const today = `${now.getFullYear()}-${month}-${day}`

  return new Intl.DateTimeFormat('cs-CZ', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  }).format(new Date(`${today}T00:00:00`))
}

/**
 * Otevře kulaté menu v pravém horním rohu profilu a přepne záložku.
 * `hidden: true` je kvůli jsdom: floating-ui nemá rozměry, tak Mantine dropdown schová
 * přes display: none, ale v prohlížeči je vidět. Test potřebuje jen položku kliknout.
 */
async function switchTab(label: 'Zobrazit' | 'Hodnotit') {
  fireEvent.click(await screen.findByRole('button', { name: 'Menu profilu učitele' }))
  fireEvent.click(await screen.findByRole('menuitem', { name: label, hidden: true }))
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })

  return render(
    <MantineProvider theme={theme}>
      <Notifications />
      <QueryClientProvider client={queryClient}>
        <MockAuthProvider>
          <AbstencePage />
        </MockAuthProvider>
      </QueryClientProvider>
    </MantineProvider>,
  )
}

function renderSection(teacherId: number) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })

  return render(
    <MantineProvider theme={theme}>
      <Notifications />
      <QueryClientProvider client={queryClient}>
        <MockAuthProvider>
          <TeacherAbstenceSection teacherId={teacherId} />
        </MockAuthProvider>
      </QueryClientProvider>
    </MantineProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
  sessionStorage.clear()
  // Mocky drží cooldowny ve stavu modulu, mezi testy se musí vrátit na začátek.
  resetAbstenceMocks()
})

it('desktop: vyhledávání + seznam učitelů (jméno, hvězdy, kolečko podle nálady)', async () => {
  renderPage()

  expect(await screen.findByText('Jana Nováková')).toBeTruthy()
  expect(await screen.findByText('Petr Svoboda')).toBeTruthy()
  expect(await screen.findByText('Martin Černý')).toBeTruthy()

  // Nálada 2 → zelená (Dobrá), 4 a 5 → červená (Špatná).
  expect(screen.getAllByLabelText('Nálada učitele: Dobrá nálada').length).toBeGreaterThan(0)
  expect(screen.getAllByLabelText('Nálada učitele: Špatná nálada').length).toBeGreaterThan(0)
})

it('bez výběru netahá detail učitele s ID 0 (ID v databázi začínají na 1)', async () => {
  const zeroDetail = vi.fn(() => HttpResponse.json(null, { status: 404 }))
  server.use(http.get('*/api/abstence/0', zeroDetail))

  renderPage()
  await screen.findByText('Jana Nováková')

  // Detail vedle seznamu je prázdný, dokud uživatel nikoho nevybere.
  expect(screen.queryByText('Profil učitele — zpoždění a nálada')).toBeNull()
  expect(zeroDetail).not.toHaveBeenCalled()
})

it('vyhledávání filtruje seznam podle jména (filtr řeší frontend)', async () => {
  renderPage()
  await screen.findByText('Jana Nováková')

  fireEvent.change(screen.getByLabelText('Vyhledat učitele'), {
    target: { value: 'Svoboda' },
  })

  expect(screen.getByText('Petr Svoboda')).toBeTruthy()
  expect(screen.queryByText('Jana Nováková')).toBeNull()
  expect(screen.queryByText('Martin Černý')).toBeNull()
})

it('detail: kulaté menu v pravém horním rohu nabídne Zobrazit/Hodnotit, Zobrazit ukazuje dnešní zpoždění', async () => {
  renderPage()

  fireEvent.click(await screen.findByText('Petr Svoboda'))

  expect(await screen.findByText('Profil učitele — zpoždění a nálada')).toBeTruthy()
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

  // Historie pozdních příchodů chodí z endpointu přes MSW.
  expect(await screen.findByText('Historie pozdních příchodů')).toBeTruthy()
  expect(await screen.findByText(todayLabel())).toBeTruthy()
  expect(screen.getAllByText('15 min').length).toBeGreaterThan(0)
})

it('Hodnotit: klik na úroveň v metru jen vybere, uloží se až tlačítkem Uložit', async () => {
  renderPage()

  fireEvent.click(await screen.findByText('Petr Svoboda'))
  await switchTab('Hodnotit')

  fireEvent.click(screen.getByRole('button', { name: /Nastavit náladu na 2 z 5/ }))

  // Výběr nálady se zatím nikam neposílá — uživatel může chybu ještě opravit.
  expect(screen.queryByText('Nálada uložena.')).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: 'Uložit' }))

  expect(await screen.findByText('Nálada uložena.')).toBeTruthy()
})

it('Hodnotit: rychlé tlačítko +5 jen vyplní pole, odešle se až Uložit', async () => {
  renderPage()

  fireEvent.click(await screen.findByText('Petr Svoboda'))
  await switchTab('Hodnotit')

  fireEvent.click(screen.getByRole('button', { name: '+5' }))

  expect(screen.queryByText('Zpoždění uloženo.')).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: 'Uložit' }))

  expect(await screen.findByText('Zpoždění uloženo.')).toBeTruthy()
})

it('Hodnotit: Uložit odešle zpoždění i náladu jedním klikem', async () => {
  renderPage()

  fireEvent.click(await screen.findByText('Petr Svoboda'))
  await switchTab('Hodnotit')

  fireEvent.click(screen.getByRole('button', { name: '+15' }))
  fireEvent.click(screen.getByRole('button', { name: /Nastavit náladu na 3 z 5/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Uložit' }))

  expect(await screen.findByText('Zpoždění i nálada uloženy.')).toBeTruthy()
})

it('Hodnotit: bez jakékoli změny se Uložit nic neodešle', async () => {
  renderPage()

  fireEvent.click(await screen.findByText('Petr Svoboda'))
  await switchTab('Hodnotit')

  fireEvent.click(screen.getByRole('button', { name: 'Uložit' }))

  expect(await screen.findByText('Nic se nezměnilo — uprav zpoždění nebo náladu.')).toBeTruthy()
})

it('Hodnotit: custom 0 minut neprojde validací Zod a neodešle se', async () => {
  renderPage()

  fireEvent.click(await screen.findByText('Petr Svoboda'))
  await switchTab('Hodnotit')

  fireEvent.change(screen.getByLabelText('Vlastní zpoždění (minuty)'), {
    target: { value: '0' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Uložit' }))

  expect(await screen.findByText('Zpoždění musí být alespoň 1 minuta.')).toBeTruthy()
})

it('Hodnotit: 429 z cooldownu ukáže, za jak dlouho může zápis zopakovat', async () => {
  renderPage()

  fireEvent.click(await screen.findByText('Eva Dvořáková'))
  await switchTab('Hodnotit')

  fireEvent.click(screen.getByRole('button', { name: '+5' }))
  fireEvent.click(screen.getByRole('button', { name: 'Uložit' }))
  expect(await screen.findByText('Zpoždění uloženo.')).toBeTruthy()

  // Druhý zápis stejného typu do 30 minut backend odmítne (429 + Retry-After).
  fireEvent.click(screen.getByRole('button', { name: '+5' }))
  fireEvent.click(screen.getByRole('button', { name: 'Uložit' }))

  expect(await screen.findByText(/Zápis zpoždění.*30 minutách/)).toBeTruthy()
})

it('sekce profilu ukáže náladu učitele a historii pozdních příchodů', async () => {
  renderSection(2)

  expect(await screen.findByRole('heading', { name: 'Nálada' })).toBeTruthy()
  expect(await screen.findByLabelText('Nálada učitele: Špatná nálada')).toBeTruthy()
  expect(await screen.findByText('Historie pozdních příchodů')).toBeTruthy()
  expect(await screen.findByText(todayLabel())).toBeTruthy()
})

it('tablet/mobil: řádek se rozklikne s detailem (varianta z mobilního návrhu)', async () => {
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

    fireEvent.click(await screen.findByText('Jana Nováková'))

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
