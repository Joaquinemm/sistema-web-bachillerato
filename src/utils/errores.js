const MENSAJES_CODIGO = Object.freeze({
  '23505': 'Ya existe un registro con esos datos.',
  '23503': 'No se puede completar la operación porque el registro está en uso.',
  '23514': 'Los datos no cumplen una regla de validación.',
  '23P01': 'La ventana se solapa con otra ventana existente del mismo período.',
  '42501': 'No tienes permisos para realizar esta acción.',
  PGRST116: 'No se encontró el registro solicitado.',
})

const MENSAJES_REGLA = Object.freeze({
  ESTUDIANTE_NO_AUTORIZADO:
    'Ese estudiante no está asociado a tu representación.',
  ESTUDIANTE_NO_EXISTE: 'El estudiante indicado no existe.',
  YA_EXISTE_INSCRIPCION_VIGENTE:
    'Ese estudiante ya tiene una inscripción vigente en este período.',
  INSCRIPCION_NO_ENCONTRADA: 'La inscripción indicada no existe.',
  INSCRIPCION_BLOQUEADA:
    'La inscripción ya fue enviada y no puede modificarse directamente.',
  ESTADO_INVALIDO:
    'La inscripción no está en un estado que permita esa acción.',
  FUERA_DE_LAPSO:
    'La inscripción está fuera del lapso de inscripción habilitado.',
  SOLO_INSCRITOS:
    'Solo las inscripciones ya aceptadas pueden cambiar de sección.',
  CUPOS_AGOTADOS: 'No quedan cupos disponibles en las secciones de ese año.',
  SECCIONES_NO_GENERADAS:
    'El período todavía no tiene secciones generadas.',
  SECCION_INCOMPATIBLE:
    'La sección elegida no corresponde al año escolar de la inscripción.',
  DOCUMENTOS_FALTANTES:
    'Faltan documentos obligatorios para enviar la inscripción.',
  DOCUMENTO_NO_APLICA:
    'Ese documento no aplica para el año o tipo de ingreso de la inscripción.',
  REVISION_ACADEMICA_PENDIENTE:
    'La inscripción todavía no tiene la revisión académica aprobada.',
  REVISION_YA_PROCESADA:
    'La revisión académica de esta inscripción ya fue procesada.',
  COLEGIO_ANTERIOR_OBLIGATORIO:
    'El colegio anterior es obligatorio para nuevo ingreso de 2do año en adelante.',
  REPRESENTANTE_INCONSISTENTE:
    'El representante de la inscripción no coincide con el estudiante.',
  SOLO_OBSERVADAS:
    'Solo las inscripciones observadas pueden reenviarse.',
  INSCRIPCION_NO_ENCONTRADA_O_NO_INSCRITA:
    'La inscripción no existe o no está en estado inscrito.',
  PERIODO_NO_EXISTE: 'El período académico no existe.',
  PERIODO_NO_ACTIVO:
    'El período académico debe estar activo para realizar esta operación.',
  ANIO_FUERA_DEL_PERIODO:
    'El año escolar supera el último año configurado en el período.',
  DURACION_INVALIDA:
    'La ventana de emergencia debe durar entre 24 y 72 horas.',
  MOTIVO_OBLIGATORIO:
    'El motivo de la ventana de emergencia es obligatorio (mínimo 10 caracteres).',
  MOTIVO_EMERGENCIA_OBLIGATORIO:
    'El motivo de la ventana de emergencia es obligatorio (mínimo 10 caracteres).',
  DURACION_EMERGENCIA_INVALIDA:
    'La ventana de emergencia debe durar entre 24 y 72 horas.',
  SIN_VENTANA_ORDINARIA:
    'Primero debes crear la ventana de inscripción ordinaria.',
  DEBE_INICIAR_TRAS_CIERRE:
    'La ventana de emergencia debe iniciar después del cierre de la ventana ordinaria.',
  EMERGENCIA_DEBE_INICIAR_TRAS_CIERRE:
    'La ventana de emergencia debe iniciar después del cierre de la ventana ordinaria.',
  YA_EXISTE_VENTANA_EMERGENCIA:
    'Ya existe una ventana de emergencia para este período.',
  CAMPO_PROTEGIDO: 'No puedes modificar ese campo directamente.',
  CAMPO_PROTEGIDO_SOLO_RPC:
    'Ese cambio debe realizarse mediante la acción correspondiente.',
  ULTIMO_ADMINISTRADOR:
    'Debe existir al menos un administrador activo en el sistema.',
  NO_PUEDES_CAMBIAR_TU_ACCESO:
    'No puedes quitarte el rol de administrador ni desactivar tu propia cuenta.',
})

/**
 * Extrae un mensaje legible de un error de Supabase o de una Edge Function.
 * @param {unknown} error
 * @param {string} [mensajePorDefecto]
 * @returns {string}
 */
export function mensajeError(
  error,
  mensajePorDefecto = 'No se pudo completar la operación.',
) {
  const mensaje = String(error?.message ?? error ?? '').trim()

  if (!mensaje) return mensajePorDefecto

  for (const [clave, texto] of Object.entries(MENSAJES_REGLA)) {
    if (mensaje.includes(clave)) {
      return texto
    }
  }

  if (mensaje.includes('duplicate key')) {
    return MENSAJES_CODIGO['23505']
  }

  if (mensaje.includes('violates exclusion constraint')) {
    return MENSAJES_CODIGO['23P01']
  }

  if (mensaje.includes('secciones_check')) {
    return 'La capacidad no puede ser menor que la cantidad de estudiantes ya inscritos.'
  }

  if (mensaje.startsWith('DOCUMENTOS_FALTANTES:')) {
    const detalle = mensaje.replace('DOCUMENTOS_FALTANTES:', '').trim()
    return `Faltan documentos obligatorios: ${detalle}.`
  }

  const codigo = error?.code ?? error?.status

  if (codigo && MENSAJES_CODIGO[codigo]) {
    return MENSAJES_CODIGO[codigo]
  }

  return mensaje
}

/**
 * Lee el mensaje de error que devuelve una Edge Function invocada con
 * `supabase.functions.invoke`.
 * @param {unknown} error
 * @param {string} [mensajePorDefecto]
 * @returns {Promise<string>}
 */
export async function leerMensajeFuncion(
  error,
  mensajePorDefecto = 'No se pudo completar la operación.',
) {
  try {
    const respuesta = error?.context
    const cuerpo = await respuesta?.json?.()

    return cuerpo?.error || mensajePorDefecto
  } catch {
    return mensajePorDefecto
  }
}
