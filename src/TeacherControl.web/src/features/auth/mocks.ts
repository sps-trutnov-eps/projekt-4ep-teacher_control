import { HttpResponse, http } from 'msw'
import type { User } from '@/shared/auth'
import type {
  ConfirmCodeRequest,
  ForgotPasswordRequest,
  LoginRequest,
  ProblemDetails,
  RegisterRequest,
  ResendCodeRequest,
  ResetPasswordRequest,
} from './types'

interface PendingRegistration {
  password: string
  code: string
  createdAt: number
}

// Úložiště pro rozpracované registrace, reset hesla a vytvořené uživatele v MSW
const pendingRegistrations = new Map<string, PendingRegistration>()
const pendingPasswordResets = new Map<string, { code: string; createdAt: number }>()
const registeredUsers = new Map<string, User>()
const registeredPasswords = new Map<string, string>()

const SESSION_USER_KEY = 'teacher-control.mock-session-user'

function getSessionUser(): User | null {
  try {
    const raw = sessionStorage.getItem(SESSION_USER_KEY)
    return raw ? (JSON.parse(raw) as User) : null
  } catch {
    return null
  }
}

function setSessionUser(user: User | null): void {
  try {
    if (user) {
      sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(user))
    } else {
      sessionStorage.removeItem(SESSION_USER_KEY)
    }
  } catch {
    // sessionStorage nedostupné
  }
}

// Výchozí demo kód pro testování ve vývoji
export const MOCK_CONFIRMATION_CODE = '123456'

export const authHandlers = [
  http.post('*/api/auth/register', async ({ request }) => {
    const body = (await request.json()) as RegisterRequest

    const email = body.email?.trim().toLowerCase()
    if (!email || !email.endsWith('@spstrutnov.cz')) {
      const error: ProblemDetails = {
        title: 'Neplatný e-mail',
        detail: 'Registrace je povolena pouze se školním e-mailem @spstrutnov.cz.',
        status: 400,
      }
      return HttpResponse.json(error, { status: 400 })
    }

    if (!body.password || body.password.length < 8) {
      const error: ProblemDetails = {
        title: 'Slabé heslo',
        detail: 'Heslo musí mít alespoň 8 znaků.',
        status: 400,
      }
      return HttpResponse.json(error, { status: 400 })
    }

    // Uložíme čekající registraci s výchozím kódem 123456
    pendingRegistrations.set(email, {
      password: body.password,
      code: MOCK_CONFIRMATION_CODE,
      createdAt: Date.now(),
    })

    console.info(`[MSW Auth] Potvrzovací kód pro ${email} je: ${MOCK_CONFIRMATION_CODE}`)

    return HttpResponse.json({
      message: 'Potvrzovací kód byl odeslán na váš školní e-mail.',
      email,
    })
  }),

  http.post('*/api/auth/confirm-code', async ({ request }) => {
    const body = (await request.json()) as ConfirmCodeRequest
    const email = body.email?.trim().toLowerCase()
    const code = body.code?.trim()

    const pending = email ? pendingRegistrations.get(email) : null

    // Umožňujeme potvrdit buď existující čekající registraci s kódem, nebo univerzální demo kód 123456
    if (!pending && code !== MOCK_CONFIRMATION_CODE) {
      const error: ProblemDetails = {
        title: 'Registrace nenalezena',
        detail: 'Pro tento e-mail nebyla nalezena žádná čekající registrace.',
        status: 400,
      }
      return HttpResponse.json(error, { status: 400 })
    }

    if (code !== MOCK_CONFIRMATION_CODE && pending && pending.code !== code) {
      const error: ProblemDetails = {
        title: 'Neplatný kód',
        detail:
          'Zadaný potvrzovací kód je nesprávný. Zkontrolujte e-mail nebo si nechte poslat nový.',
        status: 400,
      }
      return HttpResponse.json(error, { status: 400 })
    }

    const namePart = email ? email.split('@')[0] : 'student'
    const formattedName = namePart
      .split('.')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ')

    const user: User = {
      id: `usr-${Date.now()}`,
      displayName: formattedName || 'Student',
      email,
      roles: ['student'],
    }

    if (email) {
      if (pending?.password) {
        registeredPasswords.set(email, pending.password)
      }
      registeredUsers.set(email, user)
      pendingRegistrations.delete(email)
    }

    setSessionUser(user)

    return HttpResponse.json({
      message: 'E-mail byl úspěšně ověřen a váš účet byl aktivován.',
      user,
    })
  }),

  http.post('*/api/auth/resend-code', async ({ request }) => {
    const body = (await request.json()) as ResendCodeRequest
    const email = body.email?.trim().toLowerCase()

    if (!email || !email.endsWith('@spstrutnov.cz')) {
      const error: ProblemDetails = {
        title: 'Neplatný e-mail',
        detail: 'Zadejte platný školní e-mail @spstrutnov.cz.',
        status: 400,
      }
      return HttpResponse.json(error, { status: 400 })
    }

    const existing = pendingRegistrations.get(email)
    pendingRegistrations.set(email, {
      password: existing?.password ?? 'MockPassword123',
      code: MOCK_CONFIRMATION_CODE,
      createdAt: Date.now(),
    })

    console.info(`[MSW Auth] Nový potvrzovací kód pro ${email} je: ${MOCK_CONFIRMATION_CODE}`)

    return HttpResponse.json({
      message: 'Nový potvrzovací kód byl odeslán na váš školní e-mail.',
    })
  }),

  http.post('*/api/auth/login', async ({ request }) => {
    const body = (await request.json()) as LoginRequest
    const email = body.email?.trim().toLowerCase()

    if (!email || !email.endsWith('@spstrutnov.cz') || !body.password) {
      const error: ProblemDetails = {
        title: 'Neplatné přihlašovací údaje',
        detail: 'Zadejte platný školní e-mail @spstrutnov.cz a heslo.',
        status: 401,
      }
      return HttpResponse.json(error, { status: 401 })
    }

    const savedPassword = registeredPasswords.get(email)
    if (savedPassword && savedPassword !== body.password) {
      const error: ProblemDetails = {
        title: 'Neplatné přihlašovací údaje',
        detail: 'Neplatný e-mail nebo heslo.',
        status: 401,
      }
      return HttpResponse.json(error, { status: 401 })
    }

    const existing = registeredUsers.get(email)
    const namePart = email.split('@')[0]
    const formattedName = namePart
      .split('.')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ')

    const user: User = existing ?? {
      id: 'usr-demo',
      displayName: formattedName,
      email,
      roles: ['student'],
    }

    setSessionUser(user)

    return HttpResponse.json({
      message: 'Přihlášení proběhlo úspěšně.',
      user,
    })
  }),

  http.post('*/api/auth/logout', () => {
    setSessionUser(null)
    return HttpResponse.json({ success: true })
  }),

  http.get('*/api/auth/me', () => {
    const user = getSessionUser()
    if (!user) {
      return new HttpResponse(null, { status: 401 })
    }
    return HttpResponse.json(user)
  }),

  http.post('*/api/auth/forgot-password', async ({ request }) => {
    const body = (await request.json()) as ForgotPasswordRequest
    const email = body.email?.trim().toLowerCase()

    if (!email || !email.endsWith('@spstrutnov.cz')) {
      const error: ProblemDetails = {
        title: 'Neplatný e-mail',
        detail: 'Zadejte platný školní e-mail @spstrutnov.cz.',
        status: 400,
      }
      return HttpResponse.json(error, { status: 400 })
    }

    pendingPasswordResets.set(email, {
      code: MOCK_CONFIRMATION_CODE,
      createdAt: Date.now(),
    })

    console.info(`[MSW Auth] Kód pro obnovení hesla pro ${email} je: ${MOCK_CONFIRMATION_CODE}`)

    return HttpResponse.json({
      message: 'Pokud účet s tímto e-mailem existuje, byl na něj odeslán kód pro obnovení hesla.',
    })
  }),

  http.post('*/api/auth/reset-password', async ({ request }) => {
    const body = (await request.json()) as ResetPasswordRequest
    const email = body.email?.trim().toLowerCase()
    const code = body.code?.trim()

    if (!email || !email.endsWith('@spstrutnov.cz')) {
      const error: ProblemDetails = {
        title: 'Neplatný e-mail',
        detail: 'Zadejte platný školní e-mail @spstrutnov.cz.',
        status: 400,
      }
      return HttpResponse.json(error, { status: 400 })
    }

    const pending = pendingPasswordResets.get(email)
    if (!pending || (code !== MOCK_CONFIRMATION_CODE && pending.code !== code)) {
      const error: ProblemDetails = {
        title: 'Neplatný kód',
        detail: 'Zadaný kód je nesprávný nebo vypršel.',
        status: 400,
      }
      return HttpResponse.json(error, { status: 400 })
    }

    registeredPasswords.set(email, body.newPassword)
    pendingPasswordResets.delete(email)

    return HttpResponse.json({
      message: 'Heslo bylo úspěšně změněno. Nyní se můžete přihlásit novým heslem.',
    })
  }),
]
