import { defineStore } from 'pinia'
import { supabase } from '@/lib/supabase'
import { mensajeError } from '@/utils/errores'
import { generarComprobantePDF, generarCarnetPDF, descargarPDF } from '@/utils/pdf'

const CAMPOS_INSCRIPCION =
  'id, estudiante_id, periodo_id, representante_id, anio_escolar, tipo_ingreso, colegio_anterior, estado, estado_academico, seccion_id, codigo_comprobante, motivo_observacion, motivo_rechazo_academico, validado_at, created_at, updated_at, ' +
  'estudiante:estudiantes(id, cedula, nombres, apellidos, fecha_nacimiento, sexo), ' +
  'periodo:periodos_academicos(id, nombre, ultimo_anio), ' +
  'seccion:secciones(id, letra, anio_escolar)'

const CAMPOS_DETALLE =
  CAMPOS_INSCRIPCION +
  ', ' +
  'academico:usuarios!inscripciones_academico_por_fkey(nombres, apellidos), ' +
  'validador:usuarios!inscripciones_validado_por_fkey(nombres, apellidos)'

/**
 * Lanza un Error legible a partir de un error de Supabase.
 * @param {unknown} error
 * @returns {never}
 */
function lanzar(error) {
  throw new Error(mensajeError(error), { cause: error })
}

/**
 * Devuelve el texto recortado o null si está vacío.
 * @param {unknown} valor
 * @returns {string | null}
 */
function textoOpcional(valor) {
  const texto = String(valor ?? '').trim()
  return texto ? texto : null
}

export const useInscripcionesStore = defineStore('inscripciones', {
  state: () => ({
    inscripciones: [],
    actual: null,
    documentos: [],
    historial: [],
    cargando: false,
    cargandoDetalle: false,
    guardando: false,
  }),

  getters: {
    total: (state) => state.inscripciones.length,
    porEstudiante: (state) => (estudianteId) =>
      state.inscripciones.filter(
        (inscripcion) => inscripcion.estudiante_id === estudianteId,
      ),
    porEstado: (state) => (estado) =>
      state.inscripciones.filter(
        (inscripcion) => inscripcion.estado === estado,
      ).length,
  },

  actions: {
    /**
     * Carga las inscripciones del representante autenticado.
     * @returns {Promise<Array<Record<string, unknown>>>}
     */
    async cargar() {
      this.cargando = true

      try {
        const { data, error } = await supabase
          .from('inscripciones')
          .select(CAMPOS_INSCRIPCION)
          .order('created_at', { ascending: false })

        if (error) throw error

        this.inscripciones = data ?? []
        return this.inscripciones
      } catch (error) {
        lanzar(error)
      } finally {
        this.cargando = false
      }
    },

    /**
     * Carga una inscripción con sus documentos e historial.
     * @param {string} inscripcionId
     * @returns {Promise<Record<string, unknown> | null>}
     */
    async cargarDetalle(inscripcionId) {
      this.cargandoDetalle = true

      try {
        const [inscripcion, documentos, historial] = await Promise.all([
          supabase
            .from('inscripciones')
            .select(CAMPOS_DETALLE)
            .eq('id', inscripcionId)
            .maybeSingle(),
          supabase
            .from('documentos')
            .select(
              'id, tipo, version, es_vigente, nombre_original, mime_type, size_bytes, created_at',
            )
            .eq('inscripcion_id', inscripcionId)
            .order('tipo', { ascending: true })
            .order('version', { ascending: false }),
          supabase
            .from('inscripcion_historial')
            .select('id, accion, estado_anterior, estado_nuevo, motivo, created_at, detalle, actor:usuarios(nombres, apellidos)')
            .eq('inscripcion_id', inscripcionId)
            .order('created_at', { ascending: true }),
        ])

        if (inscripcion.error) throw inscripcion.error
        if (!inscripcion.data) throw new Error('INSCRIPCION_NO_ENCONTRADA')
        if (documentos.error) throw documentos.error
        if (historial.error) throw historial.error

        this.actual = inscripcion.data
        this.documentos = documentos.data ?? []
        this.historial = historial.data ?? []

        return this.actual
      } catch (error) {
        lanzar(error)
      } finally {
        this.cargandoDetalle = false
      }
    },

    /**
     * Crea una inscripción en estado borrador mediante RPC.
     * @param {{ estudianteId: string, periodoId: string, anioEscolar: number, tipoIngreso: string, colegioAnterior?: string }} datos
     * @returns {Promise<Record<string, unknown>>}
     */
    async crear({
      estudianteId,
      periodoId,
      anioEscolar,
      tipoIngreso,
      colegioAnterior,
    }) {
      this.guardando = true

      try {
        const { data, error } = await supabase.rpc('crear_inscripcion', {
          p_estudiante_id: estudianteId,
          p_periodo_id: periodoId,
          p_anio_escolar: Number(anioEscolar),
          p_tipo_ingreso: tipoIngreso,
          p_colegio_anterior: textoOpcional(colegioAnterior),
        })

        if (error) throw error

        await this.cargar()
        return data
      } catch (error) {
        lanzar(error)
      } finally {
        this.guardando = false
      }
    },

    /**
     * Actualiza los datos académicos de una inscripción en borrador u observada.
     * @param {string} inscripcionId
     * @param {{ anioEscolar: number, tipoIngreso: string, colegioAnterior?: string }} datos
     * @returns {Promise<Record<string, unknown>>}
     */
    async actualizar(
      inscripcionId,
      { anioEscolar, tipoIngreso, colegioAnterior },
    ) {
      this.guardando = true

      try {
        const { data, error } = await supabase
          .from('inscripciones')
          .update({
            anio_escolar: Number(anioEscolar),
            tipo_ingreso: tipoIngreso,
            colegio_anterior: textoOpcional(colegioAnterior),
          })
          .eq('id', inscripcionId)
          .select(CAMPOS_INSCRIPCION)
          .single()

        if (error) throw error

        this.inscripciones = this.inscripciones.map((inscripcion) =>
          inscripcion.id === data.id ? data : inscripcion,
        )

        if (this.actual?.id === data.id) {
          this.actual = { ...this.actual, ...data }
        }

        return data
      } catch (error) {
        lanzar(error)
      } finally {
        this.guardando = false
      }
    },

    /**
     * Envía una inscripción a revisión.
     * @param {string} inscripcionId
     * @returns {Promise<Record<string, unknown>>}
     */
    async enviar(inscripcionId) {
      this.guardando = true

      try {
        const { data, error } = await supabase.rpc('enviar_inscripcion', {
          p_id: inscripcionId,
        })

        if (error) throw error

        await this.cargarDetalle(inscripcionId)
        return data
      } catch (error) {
        lanzar(error)
      } finally {
        this.guardando = false
      }
    },

    /**
     * Reenvía una inscripción observada a estado pendiente (representante).
     * @param {string} inscripcionId
     * @returns {Promise<Record<string, unknown>>}
     */
    async reenviar(inscripcionId) {
      this.guardando = true

      try {
        const { data, error } = await supabase.rpc('reenviar_inscripcion', {
          p_id: inscripcionId,
        })

        if (error) throw error

        await this.cargarDetalle(inscripcionId)
        return data
      } catch (error) {
        lanzar(error)
      } finally {
        this.guardando = false
      }
    },

    /**
     * Anula una inscripción (validador/admin).
     * @param {string} inscripcionId
     * @param {string} motivo
     * @returns {Promise<Record<string, unknown>>}
     */
    async anular(inscripcionId, motivo) {
      this.guardando = true

      try {
        const { data, error } = await supabase.rpc('anular_inscripcion', {
          p_id: inscripcionId,
          p_motivo: motivo,
        })

        if (error) throw error

        await this.cargarDetalle(inscripcionId)
        return data
      } catch (error) {
        lanzar(error)
      } finally {
        this.guardando = false
      }
    },

    /**
     * Obtiene datos para generar el comprobante PDF.
     * @param {string} inscripcionId
     * @returns {Promise<Object>}
     */
    async obtenerDatosComprobante(inscripcionId) {
      try {
        const { data, error } = await supabase.rpc('obtener_datos_comprobante', {
          p_inscripcion_id: inscripcionId,
        })

        if (error) throw error
        return data
      } catch (error) {
        lanzar(error)
      }
    },

    /**
     * Genera y descarga el comprobante de inscripción en PDF.
     * @param {string} inscripcionId
     * @returns {Promise<void>}
     */
    async descargarComprobante(inscripcionId) {
      const datos = await this.obtenerDatosComprobante(inscripcionId)
      const doc = generarComprobantePDF(datos)
      const inscripcion = datos.inscripcion
      const filename = `comprobante_${inscripcion.codigo_comprobante || inscripcion.id}.pdf`
      descargarPDF(doc, filename)
    },

    /**
     * Obtiene datos para generar el carné PDF.
     * @param {string} inscripcionId
     * @returns {Promise<Object>}
     */
    async obtenerDatosCarnet(inscripcionId) {
      try {
        const { data, error } = await supabase.rpc('obtener_datos_carnet', {
          p_inscripcion_id: inscripcionId,
        })

        if (error) throw error
        return data
      } catch (error) {
        lanzar(error)
      }
    },

    /**
     * Genera y descarga el carné de estudiante en PDF.
     * @param {string} inscripcionId
     * @returns {Promise<void>}
     */
    async descargarCarnet(inscripcionId) {
      const datos = await this.obtenerDatosCarnet(inscripcionId)
      const doc = generarCarnetPDF(datos)
      const inscripcion = datos.inscripcion
      const estudiante = datos.estudiante
      const filename = `carnet_${estudiante.cedula}_${inscripcion.id}.pdf`
      descargarPDF(doc, filename)
    },
  },
})
