import { ApiError } from './api'

/** Srozumitelná česká hláška pro chybu z API, aby žák nedostal jen „něco se nepovedlo“. */
export function getPololetiErrorMessage(error: unknown, fallback: string, closing = false): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return 'Nejsi přihlášený. Přihlas se prosím znovu.'
    }

    if (error.status === 403) {
      return 'K této akci nemáš oprávnění.'
    }

    if (error.status === 409) {
      if (closing) return 'Toto pololetí již bylo uzavřeno.'
      return 'Pololetí je už uzavřené, hlasovat v něm nejde.'
    }

    if (error.status >= 500) {
      return 'Server teď neodpovídá. Zkus to prosím za chvíli.'
    }
  }

  return fallback
}
