import { ApiError } from './api'

/**
 * Společná funkce pro české hlášky chyb API (texty dle dohody týmu Pololetí).
 * Pro ostatní stavy vrací náhradní text konkrétní akce.
 */
export function getPololetiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return 'Pro pokračování se přihlas.'
    }

    if (error.status === 403) {
      return 'K této akci nemáš oprávnění.'
    }

    if (error.status === 409) {
      return 'Toto pololetí již bylo uzavřeno.'
    }

    if (error.status >= 500) {
      return 'Nastala chyba serveru. Zkus to později.'
    }
  }

  return fallback
}
