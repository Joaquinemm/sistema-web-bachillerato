import { describe, expect, it } from 'vitest'
import { esCedulaValida, normalizarCedula } from './cedula.js'

describe('normalizarCedula', () => {
  it('elimina espacios, guiones y letras', () => {
    expect(normalizarCedula(' V-12.345.678 ')).toBe('12345678')
  })

  it('convierte valores nulos en una cadena vacía', () => {
    expect(normalizarCedula(null)).toBe('')
  })
})

describe('esCedulaValida', () => {
  it('acepta cédulas de 5 a 10 dígitos', () => {
    expect(esCedulaValida('12345')).toBe(true)
    expect(esCedulaValida('V-12.345.678')).toBe(true)
    expect(esCedulaValida('1234567890')).toBe(true)
  })

  it('rechaza cédulas fuera del rango', () => {
    expect(esCedulaValida('1234')).toBe(false)
    expect(esCedulaValida('12345678901')).toBe(false)
    expect(esCedulaValida('')).toBe(false)
  })
})
