import { MantineProvider } from '@mantine/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import { MockAuthProvider } from '@/shared/auth'
import { theme } from '@/shared/theme'
import { RatingPage } from './RatingPage'
import { TeacherRatingSection } from './components/TeacherRatingSection'

function renderPage(initialEntries: string[] = ['/rating']) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  render(
    <MantineProvider theme={theme}>
      <QueryClientProvider client={queryClient}>
        <MockAuthProvider>
          <MemoryRouter initialEntries={initialEntries}>
            <RatingPage />
          </MemoryRouter>
        </MockAuthProvider>
      </QueryClientProvider>
    </MantineProvider>,
  )
}

function renderSection(teacherId: number) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  render(
    <MantineProvider theme={theme}>
      <QueryClientProvider client={queryClient}>
        <MockAuthProvider>
          <MemoryRouter>
            <TeacherRatingSection teacherId={teacherId} />
          </MemoryRouter>
        </MockAuthProvider>
      </QueryClientProvider>
    </MantineProvider>,
  )
}

test('vykreslí seznam učitelů z API', async () => {
  renderPage(['/rating'])

  expect(await screen.findByText('Jan Novák')).toBeDefined()
  expect(screen.getByAltText('Jan Novák').getAttribute('src')).toBe(
    'https://images.unsplash.com/photo-1591880765528-4f5630af786c?w=160',
  )
})

test('vykreslí detail učitele při zadání ?teacher=1', async () => {
  renderPage(['/rating?teacher=1'])

  expect(await screen.findByText('Hodnocení:')).toBeDefined()
})

test('vykreslí sekci hodnocení pro profil učitele (/ucitel/1)', async () => {
  renderSection(1)

  expect(await screen.findByText('Přehled hodnocení')).toBeDefined()
  expect(screen.getByLabelText('Recenze: 4 z 5')).toBeDefined()
  expect(screen.getByText('Ocenění z pololetí')).toBeDefined()
})
