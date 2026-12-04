import { describe, expect, it } from 'vitest'
import { mensajeError } from './errores'

describe('mensajeError', () => {
  it('traduce el código de clave duplicada', () => {
    expect(
      mensajeError({ code: '23505', message: 'duplicate key value' }),
    ).toBe('Ya existe un registro con esos datos.')
  })

  it('traduce las reglas lanzadas por PostgreSQL', () => {
    expect(mensajeError({ message: 'PERIODO_NO_EXISTE' })).toBe(
      'El período académico no existe.',
    )
    expect(mensajeError({ message: 'ULTIMO_ADMINISTRADOR' })).toBe(
      'Debe existir al menos un administrador activo en el sistema.',
    )
  })

  it('traduce el solapamiento de ventanas', () => {
    expect(
      mensajeError({
        message:
          'conflicting key value violates exclusion constraint "ventanas_sin_solape"',
      }),
    ).toBe(
      'La ventana se solapa con otra ventana existente del mismo período.',
    )
  })

  it('traduce la capacidad menor que los inscritos', () => {
    expect(
      mensajeError({
        code: '23514',
        message:
          'new row for relation "secciones" violates check constraint "secciones_check"',
      }),
    ).toBe(
      'La capacidad no puede ser menor que la cantidad de estudiantes ya inscritos.',
    )
  })

  it('devuelve el mensaje original si no hay traducción', () => {
    expect(mensajeError({ message: 'Algo salió mal' })).toBe(
      'Algo salió mal',
    )
  })

  it('usa el mensaje por defecto cuando no hay detalle', () => {
    expect(mensajeError(null)).toBe(
      'No se pudo completar la operación.',
    )
  })
})
