import { ApiError } from './api'

/**
 * Společná funkce pro české hlášky chyb API (texty dle dohody týmu Pololetí).
 * Pro ostatní stavy vrací náhradní text konkrétní akce.
 */
export function getPololetiErrorMessage(
  error: unknown,
  fallback: string,
  conflictMessage = 'Požadavek je v konfliktu s aktuálním stavem. Zkus to znovu.',
): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return 'Pro pokračování se přihlas.'
    }

    if (error.status === 403) {
      return 'K této akci nemáš oprávnění.'
    }

    if (error.status === 409) {
      return conflictMessage
    }

    if (error.status >= 500) {
      return 'Nastala chyba serveru. Zkus to později.'
    }
  }

  return fallback
}
