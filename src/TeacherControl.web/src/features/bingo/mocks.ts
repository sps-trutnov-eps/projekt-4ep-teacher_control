import { HttpResponse, http } from 'msw'
import type {
  BingoBoard,
  BingoCell,
  ClaimDailyBingoWinnerRequest,
  CreateQuoteRequest,
  DailyBingoWinner,
  PendingQuote,
  TeacherQuote,
  ToggleCellResponse,
  UserBingoStats,
} from './types'

const DEFAULT_GRID_SIZE = 3
type MockTeacherQuote = TeacherQuote & { createdAt?: string }

/**
 * Databáze hlášek učitelů s jejich ID a jmény.
 */
const defaultTeacherQuotes: MockTeacherQuote[] = [
  {
    id: 'q-1',
    teacherId: 't-novak',
    teacherName: 'Mgr. Jan Novák',
    quote: 'Zvoní pro učitele, ne pro vás!',
    createdAt: '2026-09-01T08:00:00.000Z',
  },
  {
    id: 'q-2',
    teacherId: 't-dvorak',
    teacherName: 'Ing. Petr Dvořák',
    quote: 'Tohle byste měli znát už ze základní školy.',
    createdAt: '2026-09-01T08:05:00.000Z',
  },
  {
    id: 'q-3',
    teacherId: 't-svoboda',
    teacherName: 'RNDr. Pavel Svoboda',
    quote: 'Vyndejte si papíry, dáme si rychlou pětiminutovku.',
    createdAt: '2026-09-01T08:10:00.000Z',
  },
  {
    id: 'q-4',
    teacherId: 't-cerna',
    teacherName: 'Mgr. Eva Černá',
    quote: 'Tady se někdo baví a já to nejsem.',
    createdAt: '2026-09-01T08:15:00.000Z',
  },
  {
    id: 'q-5',
    teacherId: 't-vesely',
    teacherName: 'Ing. Martin Veselý',
    quote: 'Kdo to nemá odevzdané včas, má automaticky za 5.',
    createdAt: '2026-09-01T08:20:00.000Z',
  },
  {
    id: 'q-6',
    teacherId: 't-kral',
    teacherName: 'Mgr. Tomáš Král',
    quote: 'Ticho vzadu!',
    createdAt: '2026-09-01T08:25:00.000Z',
  },
  {
    id: 'q-7',
    teacherId: 't-prochazka',
    teacherName: 'Ing. Aleš Procházka',
    quote: 'Příště už zkouším u tabule bez nápovědy.',
    createdAt: '2026-09-01T08:30:00.000Z',
  },
  {
    id: 'q-8',
    teacherId: 't-kucera',
    teacherName: 'Mgr. Jiří Kučera',
    quote: 'Já mám času dost, my to v klidu doženeme o prázdninách.',
    createdAt: '2026-09-01T08:35:00.000Z',
  },
  {
    id: 'q-9',
    teacherId: 't-moravec',
    teacherName: 'Ing. Roman Moravec',
    quote: 'Tohle je přesně ta otázka, která bude u maturity.',
    createdAt: '2026-09-01T08:40:00.000Z',
  },
  {
    id: 'q-10',
    teacherId: 't-horak',
    teacherName: 'Mgr. Libor Horák',
    quote: 'Nezajímá mě, že vám nefunguje počítač.',
    createdAt: '2026-09-01T08:45:00.000Z',
  },
  {
    id: 'q-11',
    teacherId: 't-sedlacek',
    teacherName: 'Ing. David Sedláček',
    quote: 'Smažte někdo tu tabuli, ať můžeme psát.',
    createdAt: '2026-09-01T08:50:00.000Z',
  },
  {
    id: 'q-12',
    teacherId: 't-urban',
    teacherName: 'Mgr. Ondřej Urban',
    quote: 'Dneska jste nějak podezřele potichu, co se děje?',
    createdAt: '2026-09-01T08:55:00.000Z',
  },
  {
    id: 'q-13',
    teacherId: 't-pokorny',
    teacherName: 'Ing. Milan Pokorný',
    quote: 'Kdo nedává pozor, ten to teď vysvětlí celé třídě.',
    createdAt: '2026-09-01T09:00:00.000Z',
  },
  {
    id: 'q-14',
    teacherId: 't-kovar',
    teacherName: 'Mgr. Michal Kovář',
    quote: 'Mě nezajímá, co bylo včera, zajímá mě dnešek.',
    createdAt: '2026-09-01T09:05:00.000Z',
  },
  {
    id: 'q-15',
    teacherId: 't-blaha',
    teacherName: 'Ing. Stanislav Bláha',
    quote: 'Tohle je naprosto triviální úloha na dvě minuty.',
    createdAt: '2026-09-01T09:10:00.000Z',
  },
  {
    id: 'q-16',
    teacherId: 't-valenta',
    teacherName: 'Mgr. Václav Valenta',
    quote: 'Mobil schovej do batohu, nebo ti ho do konce hodiny zabavím.',
    createdAt: '2026-09-01T09:15:00.000Z',
  },
]

interface PersistedBingoState {
  teacherQuotes: MockTeacherQuote[]
  pendingQuotes: PendingQuote[]
  userBoards: [string, BingoBoard][]
  dailyWinner: DailyBingoWinner | null
}

const MOCK_STORAGE_KEY = 'teacher-control.bingo-state'

function readPersistedState(): Partial<PersistedBingoState> {
  const value = localStorage.getItem(MOCK_STORAGE_KEY)
  if (value === null) {
    return {}
  }

  try {
    const parsed: unknown = JSON.parse(value)
    if (typeof parsed !== 'object' || parsed === null) {
      throw new Error('Uložená bingo data nemají platný formát.')
    }

    return parsed as Partial<PersistedBingoState>
  } catch (error) {
    throw new Error('Uložená bingo data se nepodařilo načíst.', { cause: error })
  }
}

const persistedState = readPersistedState()
if (persistedState.teacherQuotes && !Array.isArray(persistedState.teacherQuotes)) {
  throw new Error('Uložený seznam hlášek nemá platný formát.')
}
if (persistedState.userBoards && !Array.isArray(persistedState.userBoards)) {
  throw new Error('Uložené bingo desky nemají platný formát.')
}
let teacherQuotes: MockTeacherQuote[] = persistedState.teacherQuotes ?? defaultTeacherQuotes
let pendingQuotes = persistedState.pendingQuotes ?? []

/**
 * Ukládání bingo desek jednotlivých uživatelů (klíčem je userId).
 */
const userBoards = new Map<string, BingoBoard>(persistedState.userBoards)
let dailyWinner = persistedState.dailyWinner ?? null

function persistState(): void {
  const state: PersistedBingoState = {
    teacherQuotes,
    pendingQuotes,
    userBoards: Array.from(userBoards.entries()),
    dailyWinner,
  }
  localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(state))
}

/**
 * Ukládání statistik a bingo counteru pro uživatele.
 */
const userStats = new Map<string, UserBingoStats>()

function getActiveUserId(): string {
  try {
    return sessionStorage.getItem('teacher-control.mock-user-id') || 'u-teacher'
  } catch {
    return 'u-teacher'
  }
}

function getOrCreateUserStats(userId: string): UserBingoStats {
  let stats = userStats.get(userId)
  if (!stats) {
    stats = {
      userId,
      totalBingos: 0,
      completedBoards: 0,
    }
    userStats.set(userId, stats)
  }
  return stats
}

/**
 * Spočítá počet dokončených řad, sloupců a diagonál na bingo desce.
 */
function calculateBingoCount(cells: BingoCell[], size: number): number {
  if (size < 2 || cells.length !== size * size) {
    return 0
  }

  let bingos = 0

  // Kontrola řad
  for (let r = 0; r < size; r++) {
    const rowCells = cells.filter((c) => Number(c.row) === r)
    if (rowCells.length === size && rowCells.every((c) => c.isMarked)) {
      bingos++
    }
  }

  // Kontrola sloupců
  for (let col = 0; col < size; col++) {
    const colCells = cells.filter((c) => Number(c.col) === col)
    if (colCells.length === size && colCells.every((c) => c.isMarked)) {
      bingos++
    }
  }

  // Hlavní diagonála (0,0), (1,1), (2,2)...
  const mainDiag = cells.filter((c) => Number(c.row) === Number(c.col))
  if (mainDiag.length === size && mainDiag.every((c) => c.isMarked)) {
    bingos++
  }

  // Vedlejší diagonála (0, size-1), (1, size-2)...
  const antiDiag = cells.filter((c) => Number(c.row) + Number(c.col) === size - 1)
  if (antiDiag.length === size && antiDiag.every((c) => c.isMarked)) {
    bingos++
  }

  return bingos
}

function getLocalDate(): string {
  const today = new Date()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${today.getFullYear()}-${month}-${day}`
}

/**
 * Vygeneruje novou náhodnou desku pro zadaného uživatele.
 */
function createNewBoard(
  userId: string,
  requestedSize = DEFAULT_GRID_SIZE,
  selectedTeacherIds?: string[]
): BingoBoard {
  const size = Math.max(2, Math.min(requestedSize, 6))

  // Zamíchání hlášek
  const eligibleQuotes = selectedTeacherIds
    ? teacherQuotes.filter((quote) => selectedTeacherIds.includes(quote.teacherId))
    : teacherQuotes
  const shuffled = [...eligibleQuotes].sort(() => Math.random() - 0.5)

  const cells: BingoCell[] = []
  let quoteIndex = 0

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const quote =
        shuffled.length > 0
          ? shuffled[quoteIndex % shuffled.length]
          : {
              id: `q-fallback-${quoteIndex}`,
              teacherId: 't-unknown',
              teacherName: 'Učitel',
              quote: `Běžná hláška #${quoteIndex + 1}`,
              createdAt: new Date().toISOString(),
            }

      const randomSuffix = Math.random().toString(36).substring(2, 8)
      cells.push({
        id: `cell-${r}-${c}-${randomSuffix}`,
        row: r,
        col: c,
        quote,
        isMarked: false,
      })
      quoteIndex++
    }
  }

  const board: BingoBoard = {
    id: `board-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    userId,
    gridSize: size,
    cells,
    bingoCount: 0,
    isCompleted: false,
    createdAt: new Date().toISOString(),
  }

  userBoards.set(userId, board)
  persistState()
  return board
}

/**
 * MSW Handlery pro backend Bingo featury:
 * - Správa a generování uživatelských bingo desek
 * - Ukládání a filtrování učitelských hlášek podle Teacher ID
 * - Počítadlo bingo výher (Bingo counter)
 */
export const bingoHandlers = [
  http.get('*/api/bingo/teachers', () => {
    const teachers = new Map(
      teacherQuotes.map((quote) => [quote.teacherId, quote.teacherName] as const),
    )
    return HttpResponse.json(Array.from(teachers, ([id, name]) => ({ id, name })))
  }),
  // 1. Získání aktuální aktivní desky přihlášeného uživatele (pokud nemá, vytvoří se nová)
  http.get('*/api/bingo/board', () => {
    const userId = getActiveUserId()
    let board = userBoards.get(userId)
    if (!board) {
      board = createNewBoard(userId)
    }
    return HttpResponse.json(board)
  }),

  // 2. Vygenerování nové desky pro uživatele
  http.post('*/api/bingo/board/new', async ({ request }: { request: Request }) => {
    const userId = getActiveUserId()
    let size = DEFAULT_GRID_SIZE
    let teacherIds: string[] | undefined

    try {
      const body = (await request.json()) as { size?: number; teacherIds?: string[] }
      if (body && typeof body.size === 'number') {
        size = body.size
      }
      if (Array.isArray(body.teacherIds)) {
        teacherIds = body.teacherIds
      }
    } catch {
      const url = new URL(request.url)
      const sizeParam = url.searchParams.get('size')
      if (sizeParam) {
        const parsed = parseInt(sizeParam, 10)
        if (!Number.isNaN(parsed)) {
          size = parsed
        }
      }
    }

    if (teacherIds && !teacherIds.some((teacherId) => teacherQuotes.some((quote) => quote.teacherId === teacherId))) {
      return HttpResponse.json({ title: 'Vyberte alespoň jednoho učitele', status: 400 }, { status: 400 })
    }

    const newBoard = createNewBoard(userId, size, teacherIds)
    return HttpResponse.json(newBoard, { status: 201 })
  }),

  // 3. Označení / odznačení políčka a přepočet Bingo counteru
  http.post(
    '*/api/bingo/cells/:cellId/toggle',
    ({ params }: { params: { cellId?: string } }) => {
      const rawCellId = params.cellId
      const cellId = Array.isArray(rawCellId) ? rawCellId[0] : rawCellId

      if (!cellId) {
        return HttpResponse.json({ title: 'Chybí ID políčka', status: 400 }, { status: 400 })
      }

      const userId = getActiveUserId()
      const board = userBoards.get(userId)

      if (!board) {
        return HttpResponse.json({ title: 'Deska nenalezena', status: 404 }, { status: 404 })
      }

      const cell = board.cells.find((c) => c.id === cellId)
      if (!cell) {
        return HttpResponse.json({ title: 'Políčko nenalezeno', status: 404 }, { status: 404 })
      }

      // Přepnutí stavu označení
      cell.isMarked = !cell.isMarked

      const previousCount = Number(board.bingoCount)
      const newCount = calculateBingoCount(board.cells, Number(board.gridSize))
      board.bingoCount = newCount

      const stats = getOrCreateUserStats(userId)
      let newBingoAchieved = false

      if (newCount > previousCount) {
        const difference = newCount - previousCount
        stats.totalBingos = Number(stats.totalBingos) + difference
        newBingoAchieved = true
      } else if (newCount < previousCount) {
        const difference = previousCount - newCount
        stats.totalBingos = Math.max(0, Number(stats.totalBingos) - difference)
      }

      if (board.cells.length > 0 && board.cells.every((c) => c.isMarked)) {
        if (!board.isCompleted) {
          board.isCompleted = true
          stats.completedBoards = Number(stats.completedBoards) + 1
        }
      } else {
        if (board.isCompleted) {
          board.isCompleted = false
          stats.completedBoards = Math.max(0, Number(stats.completedBoards) - 1)
        }
      }

      persistState()
      const response: ToggleCellResponse = {
        board,
        newBingoAchieved,
        totalBingos: stats.totalBingos,
      }

      return HttpResponse.json(response)
    }
  ),

  // 4. Seznam učitelských hlášek (s možností filtru podle teacherId)
  http.get('*/api/bingo/quotes', ({ request }: { request: Request }) => {
    const url = new URL(request.url)
    const teacherId = url.searchParams.get('teacherId')

    const filtered = teacherId
      ? teacherQuotes.filter((q) => q.teacherId === teacherId)
      : teacherQuotes

    return HttpResponse.json(filtered)
  }),

  // 5. Přidání nové hlášky pro učitele (Teacher ID -> Quote)
  http.post('*/api/bingo/quotes', async ({ request }: { request: Request }) => {
    let body: Partial<CreateQuoteRequest>
    try {
      body = (await request.json()) as Partial<CreateQuoteRequest>
    } catch {
      return HttpResponse.json({ title: 'Neplatný formát JSON', status: 400 }, { status: 400 })
    }

    if (!body || !body.teacherId?.trim() || !body.quote?.trim() || !body.teacherName?.trim()) {
      return HttpResponse.json(
        { title: 'Chybí povinná pole (teacherId, teacherName, quote)', status: 400 },
        { status: 400 }
      )
    }

    const newQuote: PendingQuote = {
      id: `pending-${pendingQuotes.length + 1}-${Date.now()}`,
      teacherId: body.teacherId.trim(),
      teacherName: body.teacherName.trim(),
      quote: body.quote.trim(),
    }

    pendingQuotes = [...pendingQuotes, newQuote]
    persistState()
    return HttpResponse.json(newQuote, { status: 201 })
  }),

  http.get('*/api/bingo/quotes/pending', () => HttpResponse.json(pendingQuotes)),

  http.post('*/api/bingo/quotes/:quoteId/approve', ({ params }) => {
    const quoteId = Array.isArray(params.quoteId) ? params.quoteId[0] : params.quoteId
    const pending = pendingQuotes.find((quote) => quote.id === quoteId)
    if (!pending) {
      return HttpResponse.json({ title: 'Hláška nebyla nalezena', status: 404 }, { status: 404 })
    }

    const approved: MockTeacherQuote = {
      ...pending,
      createdAt: new Date().toISOString(),
    }
    pendingQuotes = pendingQuotes.filter((quote) => quote.id !== quoteId)
    teacherQuotes = [...teacherQuotes, approved]
    persistState()
    return HttpResponse.json(approved)
  }),

  http.post('*/api/bingo/quotes/:quoteId/reject', ({ params }) => {
    const quoteId = Array.isArray(params.quoteId) ? params.quoteId[0] : params.quoteId
    pendingQuotes = pendingQuotes.filter((quote) => quote.id !== quoteId)
    persistState()
    return new HttpResponse(null, { status: 204 })
  }),

  // 6. Načtení nebo atomické zapsání dnešního krále/královny
  http.get('*/api/bingo/daily-winner', () => {
    return HttpResponse.json(dailyWinner?.date === getLocalDate() ? dailyWinner : null)
  }),

  http.post('*/api/bingo/daily-winner/claim', async ({ request }: { request: Request }) => {
    let body: Partial<ClaimDailyBingoWinnerRequest>
    try {
      body = (await request.json()) as Partial<ClaimDailyBingoWinnerRequest>
    } catch {
      return HttpResponse.json({ title: 'Neplatný formát JSON', status: 400 }, { status: 400 })
    }

    const userId = getActiveUserId()
    const board = userBoards.get(userId)
    if (
      !board ||
      board.id !== body.boardId ||
      Number(board.bingoCount) === 0 ||
      !body.displayName?.trim()
    ) {
      return HttpResponse.json({ title: 'Bingo deska není platná', status: 400 }, { status: 400 })
    }

    const today = getLocalDate()
    if (dailyWinner?.date !== today) {
      dailyWinner = {
        userId,
        displayName: body.displayName.trim(),
        boardId: board.id,
        date: today,
        completedAt: new Date().toISOString(),
      }
      persistState()
    }

    return HttpResponse.json(dailyWinner)
  }),

  // 7. Získání bingo counteru a statistik uživatele
  http.get('*/api/bingo/stats', () => {
    const userId = getActiveUserId()
    const stats = getOrCreateUserStats(userId)
    return HttpResponse.json(stats)
  }),

  // 8. Reset statistik / bingo counteru
  http.post('*/api/bingo/stats/reset', () => {
    const userId = getActiveUserId()
    const stats = getOrCreateUserStats(userId)
    stats.totalBingos = 0
    stats.completedBoards = 0
    return HttpResponse.json(stats)
  }),
]
