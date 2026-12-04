import { describe, expect, it } from 'vitest'
import {
  ESTADOS_INSCRIPCION,
  TIPOS_INGRESO,
  colorEstadoInscripcion,
  documentosFaltantes,
  documentosRequeridos,
  esInscripcionEditable,
  etiquetaAnio,
  etiquetaEstadoInscripcion,
  etiquetaTipoIngreso,
} from './inscripciones'

describe('etiquetas de inscripción', () => {
  it('traduce los estados de inscripción', () => {
    expect(etiquetaEstadoInscripcion('borrador')).toBe('Borrador')
    expect(etiquetaEstadoInscripcion('inscrito')).toBe('Inscrito')
    expect(etiquetaEstadoInscripcion('otro')).toBe('Sin estado')
  })

  it('asigna colores a los estados', () => {
    expect(colorEstadoInscripcion(ESTADOS_INSCRIPCION.OBSERVADA)).toBe(
      'warning',
    )
    expect(colorEstadoInscripcion('otro')).toBe('grey')
  })

  it('traduce los tipos de ingreso', () => {
    expect(etiquetaTipoIngreso(TIPOS_INGRESO.NUEVO_INGRESO)).toBe(
      'Nuevo ingreso',
    )
    expect(etiquetaTipoIngreso(TIPOS_INGRESO.REGULAR)).toBe('Regular')
  })

  it('etiqueta el año escolar', () => {
    expect(etiquetaAnio(3)).toBe('3° año')
  })
})

describe('esInscripcionEditable', () => {
  it('permite editar borradores y observadas', () => {
    expect(esInscripcionEditable({ estado: 'borrador' })).toBe(true)
    expect(esInscripcionEditable({ estado: 'observada' })).toBe(true)
  })

  it('bloquea los demás estados', () => {
    expect(esInscripcionEditable({ estado: 'pendiente' })).toBe(false)
    expect(esInscripcionEditable({ estado: 'inscrito' })).toBe(false)
    expect(esInscripcionEditable(null)).toBe(false)
  })
})

describe('documentosRequeridos', () => {
  it('pide constancia de primaria solo en 1er año', () => {
    const requeridos = documentosRequeridos({
      anio_escolar: 1,
      tipo_ingreso: TIPOS_INGRESO.REGULAR,
    }).map((documento) => documento.tipo)

    expect(requeridos).toContain('constancia_primaria')
    expect(requeridos).not.toContain('notas_colegio_anterior')
  })

  it('pide notas del colegio anterior en nuevo ingreso superior a 1er año', () => {
    const requeridos = documentosRequeridos({
      anio_escolar: 3,
      tipo_ingreso: TIPOS_INGRESO.NUEVO_INGRESO,
    }).map((documento) => documento.tipo)

    expect(requeridos).toContain('notas_colegio_anterior')
    expect(requeridos).not.toContain('constancia_primaria')
  })

  it('no pide notas en ingreso regular de cursos superiores', () => {
    const requeridos = documentosRequeridos({
      anio_escolar: 4,
      tipo_ingreso: TIPOS_INGRESO.REGULAR,
    }).map((documento) => documento.tipo)

    expect(requeridos).not.toContain('notas_colegio_anterior')
  })

  it('devuelve una lista vacía sin inscripción', () => {
    expect(documentosRequeridos(null)).toEqual([])
  })
})

describe('documentosFaltantes', () => {
  it('detecta los documentos que siguen pendientes', () => {
    const faltantes = documentosFaltantes(
      { anio_escolar: 1, tipo_ingreso: TIPOS_INGRESO.REGULAR },
      [
        { tipo: 'cedula_estudiante', es_vigente: true },
        { tipo: 'partida_nacimiento', es_vigente: true },
      ],
    ).map((documento) => documento.tipo)

    expect(faltantes).not.toContain('cedula_estudiante')
    expect(faltantes).toContain('constancia_primaria')
    expect(faltantes).toContain('foto_estudiante')
  })

  it('ignora los documentos que ya no están vigentes', () => {
    const faltantes = documentosFaltantes(
      { anio_escolar: 2, tipo_ingreso: TIPOS_INGRESO.REGULAR },
      [{ tipo: 'cedula_estudiante', es_vigente: false }],
    ).map((documento) => documento.tipo)

    expect(faltantes).toContain('cedula_estudiante')
  })
})
