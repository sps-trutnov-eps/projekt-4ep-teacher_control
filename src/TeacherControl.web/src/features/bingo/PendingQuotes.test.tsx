import { MantineProvider } from '@mantine/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { HttpResponse, http } from 'msw'
import { expect, test } from 'vitest'
import { server } from '@/mocks/server'
import { PendingQuotes } from './PendingQuotes'

test('úspěšně zamítne hlášku při odpovědi 204 bez těla', async () => {
  let quotePending = true
  server.use(
    http.get('*/api/bingo/quotes/pending', () =>
      HttpResponse.json(
        quotePending
          ? [
              {
                id: 'pending-1',
                teacherId: '1',
                teacherName: 'Jana Nováková',
                quote: 'Testovací čekající hláška.',
              },
            ]
          : [],
      ),
    ),
    http.post('*/api/bingo/quotes/:quoteId/reject', () => {
      quotePending = false
      return new HttpResponse(null, { status: 204 })
    }),
  )

  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <MantineProvider>
      <QueryClientProvider client={queryClient}>
        <PendingQuotes />
      </QueryClientProvider>
    </MantineProvider>,
  )

  expect(await screen.findByText('Testovací čekající hláška.')).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: '👎 Zamítnout' }))

  await waitFor(() => {
    expect(screen.queryByText('Testovací čekající hláška.')).toBeNull()
  })
  expect(screen.queryByText('Hlášku se nepodařilo upravit. Zkuste to znovu.')).toBeNull()
})
