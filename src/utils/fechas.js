const formatoFechaHora = new Intl.DateTimeFormat('es-VE', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

const formatoFecha = new Intl.DateTimeFormat('es-VE', {
  dateStyle: 'medium',
})

export const ESTADOS_VENTANA = Object.freeze({
  SIN_FECHA: 'sin_fecha',
  PROGRAMADA: 'programada',
  ABIERTA: 'abierta',
  CERRADA: 'cerrada',
})

const ETIQUETAS_ESTADO = Object.freeze({
  [ESTADOS_VENTANA.SIN_FECHA]: 'Sin fechas',
  [ESTADOS_VENTANA.PROGRAMADA]: 'Programada',
  [ESTADOS_VENTANA.ABIERTA]: 'Abierta',
  [ESTADOS_VENTANA.CERRADA]: 'Cerrada',
})

const COLORES_ESTADO = Object.freeze({
  [ESTADOS_VENTANA.SIN_FECHA]: 'warning',
  [ESTADOS_VENTANA.PROGRAMADA]: 'info',
  [ESTADOS_VENTANA.ABIERTA]: 'success',
  [ESTADOS_VENTANA.CERRADA]: 'grey',
})

/**
 * Convierte un valor de fecha en un objeto Date válido.
 * @param {unknown} valor
 * @returns {Date | null}
 */
function aFecha(valor) {
  if (!valor) return null
  const fecha = valor instanceof Date ? valor : new Date(valor)
  return Number.isNaN(fecha.getTime()) ? null : fecha
}

/**
 * Formatea una fecha y hora para mostrarla en pantalla.
 * @param {unknown} valor
 * @returns {string}
 */
export function formatearFechaHora(valor) {
  const fecha = aFecha(valor)
  return fecha ? formatoFechaHora.format(fecha) : '—'
}

/**
 * Formatea una fecha sin hora.
 * @param {unknown} valor
 * @returns {string}
 */
export function formatearFecha(valor) {
  const fecha = aFecha(valor)
  return fecha ? formatoFecha.format(fecha) : '—'
}

/**
 * Convierte una fecha al formato que espera un input datetime-local.
 * @param {unknown} valor
 * @returns {string}
 */
export function aInputDateTime(valor) {
  const fecha = aFecha(valor)
  if (!fecha) return ''

  const pad = (numero) => String(numero).padStart(2, '0')
  const dia = `${fecha.getFullYear()}-${pad(fecha.getMonth() + 1)}-${pad(fecha.getDate())}`
  const hora = `${pad(fecha.getHours())}:${pad(fecha.getMinutes())}`

  return `${dia}T${hora}`
}

/**
 * Convierte el valor de un input datetime-local a ISO 8601.
 * @param {unknown} valor
 * @returns {string | null}
 */
export function desdeInputDateTime(valor) {
  const fecha = aFecha(valor)
  return fecha ? fecha.toISOString() : null
}

/**
 * Suma horas a una fecha y devuelve el formato datetime-local.
 * @param {unknown} valor
 * @param {number} horas
 * @returns {string}
 */
export function sumarHoras(valor, horas) {
  const fecha = aFecha(valor)
  if (!fecha) return ''

  fecha.setHours(fecha.getHours() + Number(horas || 0))
  return aInputDateTime(fecha)
}

/**
 * Calcula la duración en horas entre dos fechas.
 * @param {unknown} apertura
 * @param {unknown} cierre
 * @returns {number}
 */
export function duracionEntreHoras(apertura, cierre) {
  const inicio = aFecha(apertura)
  const fin = aFecha(cierre)
  if (!inicio || !fin) return 0

  return (fin.getTime() - inicio.getTime()) / 3_600_000
}

/**
 * Indica el estado temporal de una ventana de inscripción.
 * @param {{ fecha_apertura?: string, fecha_cierre?: string } | null | undefined} ventana
 * @param {Date | string} [ahora]
 * @returns {string}
 */
export function estadoVentana(ventana, ahora = new Date()) {
  const apertura = aFecha(ventana?.fecha_apertura)
  const cierre = aFecha(ventana?.fecha_cierre)
  const actual = aFecha(ahora)

  if (!apertura || !cierre || !actual) return ESTADOS_VENTANA.SIN_FECHA
  if (actual.getTime() < apertura.getTime()) return ESTADOS_VENTANA.PROGRAMADA
  if (actual.getTime() > cierre.getTime()) return ESTADOS_VENTANA.CERRADA

  return ESTADOS_VENTANA.ABIERTA
}

/**
 * Devuelve la etiqueta legible de un estado de ventana.
 * @param {string} estado
 * @returns {string}
 */
export function etiquetaEstadoVentana(estado) {
  return ETIQUETAS_ESTADO[estado] ?? 'Sin estado'
}

/**
 * Devuelve el color de Vuetify asociado a un estado de ventana.
 * @param {string} estado
 * @returns {string}
 */
export function colorEstadoVentana(estado) {
  return COLORES_ESTADO[estado] ?? 'grey'
}
