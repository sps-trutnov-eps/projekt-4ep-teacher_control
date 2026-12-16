import { describe, expect, it } from 'vitest'
import { ApiError } from './api'
import { getPololetiErrorMessage } from './errors'

describe('getPololetiErrorMessage', () => {
  it('vrací domluvené české hlášky pro 401, 403, 409 a 5xx', () => {
    expect(getPololetiErrorMessage(new ApiError(401), 'x')).toBe('Pro pokračování se přihlas.')
    expect(getPololetiErrorMessage(new ApiError(403), 'x')).toBe('K této akci nemáš oprávnění.')
    expect(getPololetiErrorMessage(new ApiError(409), 'x')).toBe(
      'Požadavek je v konfliktu s aktuálním stavem. Zkus to znovu.',
    )
    expect(getPololetiErrorMessage(new ApiError(409), 'x', 'Hlas byl změněn souběžně.')).toBe(
      'Hlas byl změněn souběžně.',
    )
    expect(
      getPololetiErrorMessage(new ApiError(409), 'x', 'Toto pololetí již bylo uzavřeno.'),
    ).toBe('Toto pololetí již bylo uzavřeno.')
    expect(getPololetiErrorMessage(new ApiError(500), 'x')).toBe(
      'Nastala chyba serveru. Zkus to později.',
    )
    expect(getPololetiErrorMessage(new ApiError(503), 'x')).toBe(
      'Nastala chyba serveru. Zkus to později.',
    )
  })

  it('u ostatních chyb vrátí náhradní text', () => {
    expect(getPololetiErrorMessage(new ApiError(404), 'náhrada')).toBe('náhrada')
    expect(getPololetiErrorMessage(new Error('boom'), 'náhrada')).toBe('náhrada')
  })
})
