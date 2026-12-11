import { describe, expect, it } from 'vitest'
import { ApiError } from './api'
import { getPololetiErrorMessage } from './errors'

describe('getPololetiErrorMessage', () => {
  it('vysvětlí nepřihlášení, uzavřené pololetí i výpadek serveru', () => {
    expect(getPololetiErrorMessage(new ApiError(401), 'x')).toBe(
      'Nejsi přihlášený. Přihlas se prosím znovu.',
    )
    expect(getPololetiErrorMessage(new ApiError(409), 'x')).toBe(
      'Pololetí je už uzavřené, hlasovat v něm nejde.',
    )
    expect(getPololetiErrorMessage(new ApiError(503), 'x')).toBe(
      'Server teď neodpovídá. Zkus to prosím za chvíli.',
    )
  })

  it('vysvětlí zakázané a opakované uzavření pololetí', () => {
    expect(getPololetiErrorMessage(new ApiError(403), 'x')).toBe('K této akci nemáš oprávnění.')
    expect(getPololetiErrorMessage(new ApiError(409), 'x', true)).toBe(
      'Toto pololetí již bylo uzavřeno.',
    )
  })

  it('u ostatních chyb vrátí náhradní text', () => {
    expect(getPololetiErrorMessage(new ApiError(404), 'náhrada')).toBe('náhrada')
    expect(getPololetiErrorMessage(new Error('boom'), 'náhrada')).toBe('náhrada')
  })
})
