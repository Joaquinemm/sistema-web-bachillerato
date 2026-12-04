export const ROLES = Object.freeze({
  REPRESENTANTE: 'representante',
  VALIDADOR: 'validador',
  COORDINADOR: 'coordinador',
  ADMINISTRADOR: 'administrador',
})

export const ETIQUETAS_ROL = Object.freeze({
  [ROLES.REPRESENTANTE]: 'Representante',
  [ROLES.VALIDADOR]: 'Validador',
  [ROLES.COORDINADOR]: 'Coordinador',
  [ROLES.ADMINISTRADOR]: 'Administrador',
})

export const RUTAS_ROL = Object.freeze({
  [ROLES.REPRESENTANTE]: '/app/representante',
  [ROLES.VALIDADOR]: '/app/validador',
  [ROLES.COORDINADOR]: '/app/coordinador',
  [ROLES.ADMINISTRADOR]: '/app/administrador',
})

/**
 * Devuelve la etiqueta legible de un rol.
 * @param {string | null | undefined} rol
 * @returns {string}
 */
export function etiquetaRol(rol) {
  return ETIQUETAS_ROL[rol] ?? 'Usuario'
}

/**
 * Devuelve la ruta inicial de un rol.
 * @param {string | null | undefined} rol
 * @returns {string}
 */
export function rutaInicioRol(rol) {
  return RUTAS_ROL[rol] ?? '/login'
}
