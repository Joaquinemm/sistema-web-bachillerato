import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'

/**
 * Genera el comprobante de inscripción en PDF.
 * @param {Object} datos - Datos retornados por obtener_datos_comprobante
 * @returns {jsPDF} Instancia de jsPDF lista para guardar/descargar
 */
export function generarComprobantePDF(datos) {
  const { inscripcion, estudiante, periodo, seccion, representante } = datos
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

  // Colores
  const primary = [30, 78, 140] // #1E4E8C

  // Encabezado
  doc.setFillColor(...primary)
  doc.rect(0, 0, 210, 35, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(20)
  doc.setFont(undefined, 'bold')
  doc.text('COMPROBANTE DE INSCRIPCIÓN', 105, 22, { align: 'center' })
  doc.setFontSize(10)
  doc.setFont(undefined, 'normal')
  doc.text(`Código: ${inscripcion.codigo_comprobante || 'PENDIENTE'}`, 105, 30, { align: 'center' })

  // Datos del estudiante
  doc.setTextColor(0, 0, 0)
  let y = 50
  doc.setFontSize(12)
  doc.setFont(undefined, 'bold')
  doc.text('DATOS DEL ESTUDIANTE', 14, y)
  y += 8

  const datosEstudiante = [
    ['Cédula:', estudiante.cedula],
    ['Nombres:', estudiante.nombres],
    ['Apellidos:', estudiante.apellidos],
    ['Fecha de nacimiento:', new Date(estudiante.fecha_nacimiento).toLocaleDateString('es-VE')],
    ['Sexo:', estudiante.sexo === 'M' ? 'Masculino' : 'Femenino'],
  ]

  autoTable(doc, {
    startY: y,
    body: datosEstudiante,
    theme: 'plain',
    styles: { fontSize: 10, cellPadding: 2 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50 }, 1: { cellWidth: 140 } },
    margin: { left: 14, right: 14 },
  })

  y = doc.lastAutoTable.finalY + 10

  // Datos de la inscripción
  doc.setFontSize(12)
  doc.setFont(undefined, 'bold')
  doc.text('DATOS DE LA INSCRIPCIÓN', 14, y)
  y += 8

  const datosInscripcion = [
    ['Período:', periodo.nombre],
    ['Año escolar:', `${inscripcion.anio_escolar}° año`],
    ['Tipo de ingreso:', inscripcion.tipo_ingreso === 'nuevo_ingreso' ? 'Nuevo ingreso' : 'Regular'],
    ['Estado:', inscripcion.estado.toUpperCase()],
    ['Estado académico:', inscripcion.estado_academico.toUpperCase()],
  ]

  if (seccion) {
    datosInscripcion.push(['Sección:', `${seccion.letra}`])
  }
  if (inscripcion.codigo_comprobante) {
    datosInscripcion.push(['Código comprobante:', inscripcion.codigo_comprobante])
  }

  autoTable(doc, {
    startY: y,
    body: datosInscripcion,
    theme: 'plain',
    styles: { fontSize: 10, cellPadding: 2 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50 }, 1: { cellWidth: 140 } },
    margin: { left: 14, right: 14 },
  })

  y = doc.lastAutoTable.finalY + 10

  // Datos del representante
  doc.setFontSize(12)
  doc.setFont(undefined, 'bold')
  doc.text('DATOS DEL REPRESENTANTE', 14, y)
  y += 8

  const datosRep = [
    ['Cédula:', representante.cedula],
    ['Nombres:', `${representante.nombres} ${representante.apellidos}`],
    ['Correo:', representante.correo],
    ['Teléfono:', representante.telefono || 'No registrado'],
  ]

  autoTable(doc, {
    startY: y,
    body: datosRep,
    theme: 'plain',
    styles: { fontSize: 10, cellPadding: 2 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50 }, 1: { cellWidth: 140 } },
    margin: { left: 14, right: 14 },
  })

  // Pie de página
  const pageCount = doc.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(150, 150, 150)
    doc.text(
      `Sistema de Inscripción de Bachillerato - Generado el ${new Date().toLocaleDateString('es-VE')}`,
      105,
      285,
      { align: 'center' }
    )
    doc.text(`Página ${i} de ${pageCount}`, 105, 290, { align: 'center' })
  }

  return doc
}

/**
 * Genera el carné de estudiante en PDF (tamaño tarjeta).
 * @param {Object} datos - Datos retornados por obtener_datos_carnet
 * @returns {jsPDF} Instancia de jsPDF lista para guardar/descargar
 */
export function generarCarnetPDF(datos) {
  const { inscripcion, estudiante, periodo, seccion } = datos
  // Tamaño tarjeta: 85.6 x 53.98 mm (CR80)
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [85.6, 53.98] })

  const primary = [30, 78, 140]

  // Fondo
  doc.setFillColor(...primary)
  doc.rect(0, 0, 85.6, 53.98, 'F')

  // Banda superior blanca
  doc.setFillColor(255, 255, 255)
  doc.rect(0, 0, 85.6, 8, 'F')

  // Logo/Título
  doc.setTextColor(...primary)
  doc.setFontSize(8)
  doc.setFont(undefined, 'bold')
  doc.text('SISTEMA DE INSCRIPCIÓN', 42.8, 5.5, { align: 'center' })
  doc.setFontSize(6)
  doc.setFont(undefined, 'normal')
  doc.text('BACHILLERATO', 42.8, 10.5, { align: 'center' })

  // Foto placeholder (lado izquierdo)
  doc.setFillColor(230, 230, 230)
  doc.rect(4, 14, 22, 28, 'F')
  doc.setTextColor(150, 150, 150)
  doc.setFontSize(7)
  doc.text('FOTO', 15, 30, { align: 'center' })

  // Datos del estudiante (lado derecho)
  doc.setTextColor(0, 0, 0)
  let x = 30
  let y = 16

  doc.setFontSize(9)
  doc.setFont(undefined, 'bold')
  doc.text(`${estudiante.nombres} ${estudiante.apellidos}`, x, y)
  y += 5
  doc.setFontSize(7)
  doc.setFont(undefined, 'normal')
  doc.text(`C.I.: ${estudiante.cedula}`, x, y)
  y += 4
  doc.text(`${periodo.nombre}`, x, y)
  y += 4
  doc.text(`${inscripcion.anio_escolar}° año`, x, y)

  if (seccion) {
    y += 5
    doc.setFontSize(8)
    doc.setFont(undefined, 'bold')
    doc.text(`Sección: ${seccion.letra}`, x, y)
  }

  // Código comprobante
  if (inscripcion.codigo_comprobante) {
    y += 5
    doc.setFontSize(6)
    doc.setFont(undefined, 'normal')
    doc.setTextColor(100, 100, 100)
    doc.text(`Cód: ${inscripcion.codigo_comprobante}`, x, y)
  }

  // Pie
  doc.setFontSize(5)
  doc.setTextColor(150, 150, 150)
  doc.text(
    `Sistema de Inscripción - ${new Date().toLocaleDateString('es-VE')}`,
    42.8,
    51,
    { align: 'center' }
  )

  return doc
}

/**
 * Descarga el PDF generado.
 * @param {jsPDF} doc
 * @param {string} filename
 */
export function descargarPDF(doc, filename) {
  doc.save(filename)
}
