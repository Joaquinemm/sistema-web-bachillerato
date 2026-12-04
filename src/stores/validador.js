import { defineStore } from 'pinia'
import { supabase } from '@/lib/supabase'
import { mensajeError } from '@/utils/errores'

const CAMPOS_LISTA =
  'id, estudiante_id, periodo_id, representante_id, anio_escolar, tipo_ingreso, estado, estado_academico, seccion_id, codigo_comprobante, motivo_observacion, created_at, ' +
  'estudiante:estudiantes(id, cedula, nombres, apellidos), ' +
  'periodo:periodos_academicos(id, nombre), ' +
  'seccion:secciones(id, letra, anio_escolar)'

const CAMPOS_DETALLE =
  CAMPOS_LISTA +
  ', ' +
  'academico:usuarios!inscripciones_academico_por_fkey(nombres, apellidos), ' +
  'validador:usuarios!inscripciones_validado_por_fkey(nombres, apellidos), ' +
  'documentos:documentos(id, tipo, version, es_vigente, nombre_original, mime_type, size_bytes, created_at)'

/**
 * Lanza un Error legible a partir de un error de Supabase.
 * @param {unknown} error
 * @returns {never}
 */
function lanzar(error) {
  throw new Error(mensajeError(error), { cause: error })
}

export const useValidadorStore = defineStore('validador', {
  state: () => ({
    inscripciones: [],
    actual: null,
    cargando: false,
    cargandoDetalle: false,
    guardando: false,
    filtros: {
      estado: 'pendiente',
      estadoAcademico: null,
      anioEscolar: null,
    },
  }),

  getters: {
    total: (state) => state.inscripciones.length,
    pendientesValidacion: (state) =>
      state.inscripciones.filter(
        (i) => i.estado === 'pendiente' && i.estado_academico === 'aprobado',
      ).length,
  },

  actions: {
    /**
     * Carga inscripciones pendientes para validador/coordinador.
     * @param {Object} [filtros]
     * @returns {Promise<Array>}
     */
    async cargar(filtros = {}) {
      this.cargando = true

      try {
        let query = supabase
          .from('inscripciones')
          .select(CAMPOS_LISTA)
          .order('created_at', { ascending: false })

        if (filtros.estado) {
          query = query.eq('estado', filtros.estado)
        }
        if (filtros.estadoAcademico) {
          query = query.eq('estado_academico', filtros.estadoAcademico)
        }
        if (filtros.anioEscolar) {
          query = query.eq('anio_escolar', filtros.anioEscolar)
        }

        const { data, error } = await query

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
     * Carga detalle de inscripción con documentos e historial.
     * @param {string} inscripcionId
     * @returns {Promise<Object|null>}
     */
    async cargarDetalle(inscripcionId) {
      this.cargandoDetalle = true

      try {
        const { data, error } = await supabase
          .from('inscripciones')
          .select(CAMPOS_DETALLE)
          .eq('id', inscripcionId)
          .maybeSingle()

        if (error) throw error
        if (!data) throw new Error('INSCRIPCION_NO_ENCONTRADA')

        this.actual = data
        return data
      } catch (error) {
        lanzar(error)
      } finally {
        this.cargandoDetalle = false
      }
    },

    /**
     * Valida (acepta) una inscripción - asigna sección aleatoria.
     * Solo validador/admin.
     * @param {string} inscripcionId
     * @returns {Promise<Object>}
     */
    async validar(inscripcionId) {
      this.guardando = true

      try {
        const { data, error } = await supabase.rpc('asignar_seccion_aleatoria', {
          p_inscripcion_id: inscripcionId,
        })

        if (error) throw error

        // Actualizar lista local
        const idx = this.inscripciones.findIndex((i) => i.id === inscripcionId)
        if (idx >= 0) {
          this.inscripciones[idx] = { ...this.inscripciones[idx], ...data }
        }
        if (this.actual?.id === inscripcionId) {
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
     * Observa una inscripción (validador/admin).
     * @param {string} inscripcionId
     * @param {string} motivo
     * @returns {Promise<Object>}
     */
    async observar(inscripcionId, motivo) {
      this.guardando = true

      try {
        const { data, error } = await supabase.rpc('observar_inscripcion', {
          p_id: inscripcionId,
          p_motivo: motivo,
        })

        if (error) throw error

        // Actualizar lista local
        const idx = this.inscripciones.findIndex((i) => i.id === inscripcionId)
        if (idx >= 0) {
          this.inscripciones[idx] = { ...this.inscripciones[idx], ...data }
        }
        if (this.actual?.id === inscripcionId) {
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
     * Aprueba revisión académica (coordinador/admin).
     * @param {string} inscripcionId
     * @returns {Promise<Object>}
     */
    async aprobarAcademico(inscripcionId) {
      this.guardando = true

      try {
        const { data, error } = await supabase.rpc('aprobar_academico', {
          p_id: inscripcionId,
        })

        if (error) throw error

        const idx = this.inscripciones.findIndex((i) => i.id === inscripcionId)
        if (idx >= 0) {
          this.inscripciones[idx] = { ...this.inscripciones[idx], ...data }
        }
        if (this.actual?.id === inscripcionId) {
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
     * Rechaza revisión académica (coordinador/admin).
     * @param {string} inscripcionId
     * @param {string} motivo
     * @returns {Promise<Object>}
     */
    async rechazarAcademico(inscripcionId, motivo) {
      this.guardando = true

      try {
        const { data, error } = await supabase.rpc('rechazar_academico', {
          p_id: inscripcionId,
          p_motivo: motivo,
        })

        if (error) throw error

        const idx = this.inscripciones.findIndex((i) => i.id === inscripcionId)
        if (idx >= 0) {
          this.inscripciones[idx] = { ...this.inscripciones[idx], ...data }
        }
        if (this.actual?.id === inscripcionId) {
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
     * Cambia de sección una inscripción (coordinador/admin).
     * @param {string} inscripcionId
     * @param {string} seccionId
     * @param {string} motivo
     * @returns {Promise<Object>}
     */
    async cambiarSeccion(inscripcionId, seccionId, motivo) {
      this.guardando = true

      try {
        const { data, error } = await supabase.rpc('cambiar_seccion', {
          p_inscripcion_id: inscripcionId,
          p_seccion_id: seccionId,
          p_motivo: motivo,
        })

        if (error) throw error

        const idx = this.inscripciones.findIndex((i) => i.id === inscripcionId)
        if (idx >= 0) {
          this.inscripciones[idx] = { ...this.inscripciones[idx], ...data }
        }
        if (this.actual?.id === inscripcionId) {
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
     * Anula una inscripción (validador/admin).
     * @param {string} inscripcionId
     * @param {string} motivo
     * @returns {Promise<Object>}
     */
    async anular(inscripcionId, motivo) {
      this.guardando = true

      try {
        const { data, error } = await supabase.rpc('anular_inscripcion', {
          p_id: inscripcionId,
          p_motivo: motivo,
        })

        if (error) throw error

        const idx = this.inscripciones.findIndex((i) => i.id === inscripcionId)
        if (idx >= 0) {
          this.inscripciones[idx] = { ...this.inscripciones[idx], ...data }
        }
        if (this.actual?.id === inscripcionId) {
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
     * Obtiene secciones disponibles para un año y período.
     * @param {string} periodoId
     * @param {number} anioEscolar
     * @returns {Promise<Array>}
     */
    async obtenerSeccionesDisponibles(periodoId, anioEscolar) {
      try {
        const { data, error } = await supabase
          .from('secciones')
          .select('id, letra, capacidad, inscritos')
          .eq('periodo_id', periodoId)
          .eq('anio_escolar', anioEscolar)
          .order('letra')

        if (error) throw error

        return (data ?? []).map((s) => ({
          ...s,
          disponibles: Math.max(s.capacidad - s.inscritos, 0),
          ocupacion: s.capacidad > 0 ? (s.inscritos / s.capacidad) * 100 : 0,
        }))
      } catch (error) {
        lanzar(error)
      }
    },
  },
})