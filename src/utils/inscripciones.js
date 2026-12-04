export const ESTADOS_INSCRIPCION = Object.freeze({
  BORRADOR: 'borrador',
  PENDIENTE: 'pendiente',
  OBSERVADA: 'observada',
  INSCRITO: 'inscrito',
  ANULADA: 'anulada',
})

export const ESTADOS_ACADEMICO = Object.freeze({
  PENDIENTE: 'pendiente',
  APROBADO: 'aprobado',
  RECHAZADO: 'rechazado',
})

export const TIPOS_INGRESO = Object.freeze({
  NUEVO_INGRESO: 'nuevo_ingreso',
  REGULAR: 'regular',
})

const ETIQUETAS_ESTADO = Object.freeze({
  [ESTADOS_INSCRIPCION.BORRADOR]: 'Borrador',
  [ESTADOS_INSCRIPCION.PENDIENTE]: 'Pendiente',
  [ESTADOS_INSCRIPCION.OBSERVADA]: 'Observada',
  [ESTADOS_INSCRIPCION.INSCRITO]: 'Inscrito',
  [ESTADOS_INSCRIPCION.ANULADA]: 'Anulada',
})

const COLORES_ESTADO = Object.freeze({
  [ESTADOS_INSCRIPCION.BORRADOR]: 'grey',
  [ESTADOS_INSCRIPCION.PENDIENTE]: 'info',
  [ESTADOS_INSCRIPCION.OBSERVADA]: 'warning',
  [ESTADOS_INSCRIPCION.INSCRITO]: 'success',
  [ESTADOS_INSCRIPCION.ANULADA]: 'error',
})

const ETIQUETAS_ACADEMICO = Object.freeze({
  [ESTADOS_ACADEMICO.PENDIENTE]: 'Revisión académica pendiente',
  [ESTADOS_ACADEMICO.APROBADO]: 'Revisión académica aprobada',
  [ESTADOS_ACADEMICO.RECHAZADO]: 'Revisión académica rechazada',
})

const COLORES_ACADEMICO = Object.freeze({
  [ESTADOS_ACADEMICO.PENDIENTE]: 'warning',
  [ESTADOS_ACADEMICO.APROBADO]: 'success',
  [ESTADOS_ACADEMICO.RECHAZADO]: 'error',
})

const ETIQUETAS_INGRESO = Object.freeze({
  [TIPOS_INGRESO.NUEVO_INGRESO]: 'Nuevo ingreso',
  [TIPOS_INGRESO.REGULAR]: 'Regular',
})

/**
 * Catálogo de documentos que puede cargar un representante.
 */
export const DOCUMENTOS = Object.freeze({
  constancia_primaria: {
    etiqueta: 'Constancia de primaria',
    descripcion: 'Solo para estudiantes de 1er año.',
    icon: 'mdi-file-certificate-outline',
  },
  cedula_estudiante: {
    etiqueta: 'Cédula del estudiante',
    descripcion: 'Documento de identidad del estudiante.',
    icon: 'mdi-card-account-details-outline',
  },
  partida_nacimiento: {
    etiqueta: 'Partida de nacimiento',
    descripcion: 'Partida de nacimiento del estudiante.',
    icon: 'mdi-file-document-outline',
  },
  cedula_representante: {
    etiqueta: 'Cédula del representante',
    descripcion: 'Documento de identidad del representante.',
    icon: 'mdi-account-card-details-outline',
  },
  foto_estudiante: {
    etiqueta: 'Foto del estudiante',
    descripcion: 'Fotografía reciente del estudiante.',
    icon: 'mdi-account-box-outline',
  },
  foto_representante: {
    etiqueta: 'Foto del representante',
    descripcion: 'Fotografía reciente del representante.',
    icon: 'mdi-account-box',
  },
  notas_colegio_anterior: {
    etiqueta: 'Notas del colegio anterior',
    descripcion: 'Solo para nuevo ingreso de 2do año en adelante.',
    icon: 'mdi-clipboard-text-outline',
  },
})

const DOCUMENTOS_BASE = Object.freeze([
  'cedula_estudiante',
  'partida_nacimiento',
  'cedula_representante',
  'foto_estudiante',
  'foto_representante',
])

/**
 * Devuelve la etiqueta legible de un estado de inscripción.
 * @param {string} estado
 * @returns {string}
 */
export function etiquetaEstadoInscripcion(estado) {
  return ETIQUETAS_ESTADO[estado] ?? 'Sin estado'
}

/**
 * Devuelve el color de Vuetify asociado a un estado de inscripción.
 * @param {string} estado
 * @returns {string}
 */
export function colorEstadoInscripcion(estado) {
  return COLORES_ESTADO[estado] ?? 'grey'
}

/**
 * Devuelve la etiqueta legible de un estado académico.
 * @param {string} estado
 * @returns {string}
 */
export function etiquetaEstadoAcademico(estado) {
  return ETIQUETAS_ACADEMICO[estado] ?? 'Sin revisión'
}

/**
 * Devuelve el color de Vuetify asociado a un estado académico.
 * @param {string} estado
 * @returns {string}
 */
export function colorEstadoAcademico(estado) {
  return COLORES_ACADEMICO[estado] ?? 'grey'
}

/**
 * Devuelve la etiqueta legible de un tipo de ingreso.
 * @param {string} tipo
 * @returns {string}
 */
export function etiquetaTipoIngreso(tipo) {
  return ETIQUETAS_INGRESO[tipo] ?? 'Sin definir'
}

/**
 * Devuelve la etiqueta legible de un tipo de documento.
 * @param {string} tipo
 * @returns {string}
 */
export function etiquetaDocumento(tipo) {
  return DOCUMENTOS[tipo]?.etiqueta ?? 'Documento'
}

/**
 * Devuelve el icono asociado a un tipo de documento.
 * @param {string} tipo
 * @returns {string}
 */
export function iconoDocumento(tipo) {
  return DOCUMENTOS[tipo]?.icon ?? 'mdi-file-outline'
}

/**
 * Indica si una inscripción puede editarse o enviarse.
 * @param {{ estado?: string } | null | undefined} inscripcion
 * @returns {boolean}
 */
export function esInscripcionEditable(inscripcion) {
  return [
    ESTADOS_INSCRIPCION.BORRADOR,
    ESTADOS_INSCRIPCION.OBSERVADA,
  ].includes(inscripcion?.estado)
}

/**
 * Lista los documentos exigidos según el año y el tipo de ingreso.
 * @param {{ anio_escolar?: number | string, tipo_ingreso?: string } | null | undefined} inscripcion
 * @returns {Array<{ tipo: string, etiqueta: string, descripcion: string, icon: string }>}
 */
export function documentosRequeridos(inscripcion) {
  if (!inscripcion) return []

  const anio = Number(inscripcion.anio_escolar)
  const tipos = [...DOCUMENTOS_BASE]

  if (anio === 1) {
    tipos.push('constancia_primaria')
  }

  if (inscripcion.tipo_ingreso === TIPOS_INGRESO.NUEVO_INGRESO && anio > 1) {
    tipos.push('notas_colegio_anterior')
  }

  return tipos.map((tipo) => ({ tipo, ...DOCUMENTOS[tipo] }))
}

/**
 * Lista los documentos requeridos que todavía no están cargados.
 * @param {{ anio_escolar?: number | string, tipo_ingreso?: string } | null | undefined} inscripcion
 * @param {Array<{ tipo: string, es_vigente?: boolean }>} [documentos]
 * @returns {Array<{ tipo: string, etiqueta: string, descripcion: string, icon: string }>}
 */
export function documentosFaltantes(inscripcion, documentos = []) {
  const vigentes = new Set(
    documentos
      .filter((documento) => documento.es_vigente !== false)
      .map((documento) => documento.tipo),
  )

  return documentosRequeridos(inscripcion).filter(
    (documento) => !vigentes.has(documento.tipo),
  )
}

/**
 * Devuelve la etiqueta de un año escolar.
 * @param {number | string} anio
 * @returns {string}
 */
export function etiquetaAnio(anio) {
  return `${anio}° año`
}
