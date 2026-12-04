/**
 * Deja solo los dígitos de una cédula.
 * @param {unknown} valor
 * @returns {string}
 */
export function normalizarCedula(valor) {
  return String(valor ?? '').replace(/\D/g, '')
}

/**
 * Valida una cédula numérica de 5 a 10 dígitos.
 * @param {unknown} valor
 * @returns {boolean}
 */
export function esCedulaValida(valor) {
  return /^[0-9]{5,10}$/.test(normalizarCedula(valor))
}
