import { describe, expect, it } from 'vitest'
import {
  ESTADOS_VENTANA,
  aInputDateTime,
  colorEstadoVentana,
  desdeInputDateTime,
  duracionEntreHoras,
  estadoVentana,
  etiquetaEstadoVentana,
  sumarHoras,
} from './fechas'

const apertura = new Date(2026, 0, 10, 8, 0)
const cierre = new Date(2026, 0, 17, 18, 0)

const ventana = {
  fecha_apertura: apertura.toISOString(),
  fecha_cierre: cierre.toISOString(),
}

describe('estadoVentana', () => {
  it('devuelve sin_fecha cuando faltan las fechas', () => {
    expect(estadoVentana(null)).toBe(ESTADOS_VENTANA.SIN_FECHA)
    expect(estadoVentana({ fecha_apertura: null })).toBe(
      ESTADOS_VENTANA.SIN_FECHA,
    )
  })

  it('detecta una ventana programada', () => {
    expect(estadoVentana(ventana, new Date(2026, 0, 9, 12, 0))).toBe(
      ESTADOS_VENTANA.PROGRAMADA,
    )
  })

  it('detecta una ventana abierta', () => {
    expect(estadoVentana(ventana, new Date(2026, 0, 12, 12, 0))).toBe(
      ESTADOS_VENTANA.ABIERTA,
    )
  })

  it('detecta una ventana cerrada', () => {
    expect(estadoVentana(ventana, new Date(2026, 0, 20, 12, 0))).toBe(
      ESTADOS_VENTANA.CERRADA,
    )
  })
})

describe('utilidades de fecha', () => {
  it('convierte una fecha al formato datetime-local', () => {
    expect(aInputDateTime(new Date(2026, 0, 5, 9, 7))).toBe(
      '2026-01-05T09:07',
    )
  })

  it('convierte datetime-local a ISO y de vuelta', () => {
    const iso = desdeInputDateTime('2026-01-05T09:07')

    expect(iso).toBe(new Date(2026, 0, 5, 9, 7).toISOString())
    expect(aInputDateTime(iso)).toBe('2026-01-05T09:07')
  })

  it('devuelve null para un datetime-local inválido', () => {
    expect(desdeInputDateTime('')).toBeNull()
    expect(desdeInputDateTime('no-es-fecha')).toBeNull()
  })

  it('suma horas manteniendo el formato de entrada', () => {
    expect(sumarHoras(new Date(2026, 0, 5, 9, 7), 25)).toBe(
      '2026-01-06T10:07',
    )
  })

  it('calcula la duración en horas entre dos fechas', () => {
    expect(duracionEntreHoras(apertura, cierre)).toBe(178)
  })

  it('expone etiquetas y colores de estado', () => {
    expect(etiquetaEstadoVentana(ESTADOS_VENTANA.ABIERTA)).toBe('Abierta')
    expect(colorEstadoVentana(ESTADOS_VENTANA.CERRADA)).toBe('grey')
    expect(etiquetaEstadoVentana('otro')).toBe('Sin estado')
  })
})
