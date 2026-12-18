import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchJson } from '@/shared/api'
import type {
  BingoBoard,
  ClaimDailyBingoWinnerRequest,
  CreateQuoteRequest,
  DailyBingoWinner,
  PendingQuote,
  QuoteFilters,
  TeacherQuote,
  ToggleCellResponse,
  UserBingoStats,
} from './types'

interface BingoTeacher {
  id: string
  name: string
}

/** Query key konvence: [featura, typ, ...parametry]. */
export const bingoKeys = {
  all: ['bingo'] as const,
  board: () => ['bingo', 'board'] as const,
  stats: () => ['bingo', 'stats'] as const,
  dailyWinner: () => ['bingo', 'daily-winner'] as const,
  quotes: (teacherId?: string) =>
    teacherId ? (['bingo', 'quotes', teacherId] as const) : (['bingo', 'quotes'] as const),
  pendingQuotes: () => ['bingo', 'quotes', 'pending'] as const,
  teachers: () => ['bingo', 'teachers'] as const,
}

export function useBingoTeachers() {
  return useQuery({
    queryKey: bingoKeys.teachers(),
    queryFn: () => fetchJson<BingoTeacher[]>('/bingo/teachers'),
  })
}

/**
 * Načte aktuální aktivní bingo desku přihlášeného uživatele.
 */
export function useBingoBoard() {
  return useQuery({
    queryKey: bingoKeys.board(),
    queryFn: () => fetchJson<BingoBoard>('/bingo/board'),
  })
}

/**
 * Vygeneruje novou náhodnou bingo desku.
 */
export function useNewBingoBoard() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (options?: { size?: number; teacherIds?: string[] }) => {
      const targetSize = options?.size ?? 3
      return fetchJson<BingoBoard>('/bingo/board/new', {
        method: 'POST',
        body: JSON.stringify({ size: targetSize, teacherIds: options?.teacherIds }),
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bingoKeys.board() })
    },
  })
}

/**
 * Označí nebo odznačí políčko v bingo desce a přepočítá bingo counter.
 */
export function useToggleBingoCell() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (cellId: string) =>
      fetchJson<ToggleCellResponse>(`/bingo/cells/${encodeURIComponent(cellId)}/toggle`, {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bingoKeys.board() })
      queryClient.invalidateQueries({ queryKey: bingoKeys.stats() })
    },
  })
}

/**
 * Načte seznam všech učitelských hlášek, případně filtrovaných podle teacherId.
 */
export function useTeacherQuotes(filters: QuoteFilters = {}) {
  return useQuery({
    queryKey: bingoKeys.quotes(filters.teacherId),
    queryFn: () =>
      fetchJson<TeacherQuote[]>(
        filters.teacherId
          ? `/bingo/quotes?teacherId=${encodeURIComponent(filters.teacherId)}`
          : '/bingo/quotes',
      ),
  })
}

/**
 * Přidá novou hlášku k danému učiteli.
 */
export function useCreateTeacherQuote() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: CreateQuoteRequest) =>
      fetchJson<TeacherQuote>('/bingo/quotes', {
        method: 'POST',
        body: JSON.stringify(values),
      }),
    onSuccess: () => {
      // Invaliduje všechny dotazy na hlášky (filtrované i celkové)
      queryClient.invalidateQueries({ queryKey: bingoKeys.quotes() })
    },
  })
}

export function usePendingQuotes(enabled = false) {
  return useQuery({
    queryKey: bingoKeys.pendingQuotes(),
    queryFn: () => fetchJson<PendingQuote[]>('/bingo/quotes/pending'),
    enabled,
  })
}

export function useApproveTeacherQuote() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (quoteId: string) =>
      fetchJson<TeacherQuote>(`/bingo/quotes/${encodeURIComponent(quoteId)}/approve`, {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bingoKeys.pendingQuotes() })
      queryClient.invalidateQueries({ queryKey: bingoKeys.quotes() })
      queryClient.invalidateQueries({ queryKey: bingoKeys.teachers() })
    },
  })
}

export function useRejectTeacherQuote() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (quoteId: string) =>
      fetchJson<void>(`/bingo/quotes/${encodeURIComponent(quoteId)}/reject`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bingoKeys.pendingQuotes() })
    },
  })
}

/**
 * Načte statistiky a bingo counter uživatele.
 */
export function useBingoStats() {
  return useQuery({
    queryKey: bingoKeys.stats(),
    queryFn: () => fetchJson<UserBingoStats>('/bingo/stats'),
  })
}

/**
 * Načte vítěze dne. O tom, kdo byl první, rozhoduje server.
 */
export function useDailyBingoWinner() {
  return useQuery({
    queryKey: bingoKeys.dailyWinner(),
    queryFn: () => fetchJson<DailyBingoWinner | null>('/bingo/daily-winner'),
  })
}

/**
 * Pošle serveru žádost o zapsání prvního dnešního binga.
 */
export function useClaimDailyBingoWinner() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: ClaimDailyBingoWinnerRequest) =>
      fetchJson<DailyBingoWinner>('/bingo/daily-winner/claim', {
        method: 'POST',
        body: JSON.stringify(request),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bingoKeys.dailyWinner() })
    },
  })
}
