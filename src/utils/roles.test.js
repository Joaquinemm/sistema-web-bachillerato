import { describe, expect, it } from 'vitest'
import { ROLES, etiquetaRol, rutaInicioRol } from './roles.js'

describe('etiquetaRol', () => {
  it('devuelve la etiqueta del rol', () => {
    expect(etiquetaRol(ROLES.ADMINISTRADOR)).toBe('Administrador')
  })

  it('devuelve un valor seguro para roles desconocidos', () => {
    expect(etiquetaRol('desconocido')).toBe('Usuario')
  })
})

describe('rutaInicioRol', () => {
  it('devuelve la ruta del panel correspondiente', () => {
    expect(rutaInicioRol(ROLES.REPRESENTANTE)).toBe('/app/representante')
  })

  it('redirige al login si el rol no existe', () => {
    expect(rutaInicioRol(null)).toBe('/login')
  })
})
