import { MantineProvider } from '@mantine/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import { MockAuthProvider } from '@/shared/auth'
import { AppRoutes } from './index'

test('domovská stránka zobrazuje jen kartu krále nebo královny dne', async () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  render(
    <MantineProvider>
      <QueryClientProvider client={queryClient}>
        <MockAuthProvider>
          <MemoryRouter initialEntries={['/']}>
            <AppRoutes />
          </MemoryRouter>
        </MockAuthProvider>
      </QueryClientProvider>
    </MantineProvider>,
  )

  expect(await screen.findByRole('heading', { name: 'Král/královna dne' })).toBeDefined()
  expect(screen.queryByText('První položka')).toBeNull()
  expect(screen.queryByRole('heading', { name: 'Učitelské bingo' })).toBeNull()
})
