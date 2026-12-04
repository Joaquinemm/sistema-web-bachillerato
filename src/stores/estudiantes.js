import { defineStore } from 'pinia'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import { normalizarCedula } from '@/utils/cedula'
import { mensajeError } from '@/utils/errores'

const CAMPOS =
  'id, representante_id, cedula, nombres, apellidos, fecha_nacimiento, sexo, lugar_nacimiento, direccion, telefono, created_at, updated_at'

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

/**
 * Normaliza los datos de un estudiante antes de enviarlos a la base de datos.
 * @param {Record<string, unknown>} datos
 * @returns {Record<string, unknown>}
 */
function normalizar(datos) {
  return {
    cedula: normalizarCedula(datos.cedula),
    nombres: String(datos.nombres ?? '').trim(),
    apellidos: String(datos.apellidos ?? '').trim(),
    fecha_nacimiento: datos.fecha_nacimiento || null,
    sexo: datos.sexo,
    lugar_nacimiento: textoOpcional(datos.lugar_nacimiento),
    direccion: textoOpcional(datos.direccion),
    telefono: textoOpcional(datos.telefono),
  }
}

export const useEstudiantesStore = defineStore('estudiantes', {
  state: () => ({
    estudiantes: [],
    cargando: false,
    guardando: false,
  }),

  getters: {
    total: (state) => state.estudiantes.length,
    porId: (state) => (estudianteId) =>
      state.estudiantes.find(
        (estudiante) => estudiante.id === estudianteId,
      ) ?? null,
    nombreCompleto: () => (estudiante) =>
      `${estudiante?.nombres ?? ''} ${estudiante?.apellidos ?? ''}`.trim(),
  },

  actions: {
    /**
     * Carga los estudiantes del representante autenticado.
     * @returns {Promise<Array<Record<string, unknown>>>}
     */
    async cargar() {
      this.cargando = true

      try {
        const auth = useAuthStore()
        const { data, error } = await supabase
          .from('estudiantes')
          .select(CAMPOS)
          .eq('representante_id', auth.session?.user?.id)
          .order('apellidos', { ascending: true })
          .order('nombres', { ascending: true })

        if (error) throw error

        this.estudiantes = data ?? []
        return this.estudiantes
      } catch (error) {
        lanzar(error)
      } finally {
        this.cargando = false
      }
    },

    /**
     * Obtiene un estudiante desde el estado o lo consulta en la base de datos.
     * @param {string} estudianteId
     * @returns {Promise<Record<string, unknown> | null>}
     */
    async obtener(estudianteId) {
      const local = this.porId(estudianteId)
      if (local) return local

      try {
        const { data, error } = await supabase
          .from('estudiantes')
          .select(CAMPOS)
          .eq('id', estudianteId)
          .maybeSingle()

        if (error) throw error

        return data ?? null
      } catch (error) {
        lanzar(error)
      }
    },

    /**
     * Crea un estudiante asociado al representante autenticado.
     * @param {Record<string, unknown>} datos
     * @returns {Promise<Record<string, unknown>>}
     */
    async crear(datos) {
      const auth = useAuthStore()
      this.guardando = true

      try {
        const { data, error } = await supabase
          .from('estudiantes')
          .insert({
            ...normalizar(datos),
            representante_id: auth.session?.user?.id,
          })
          .select(CAMPOS)
          .single()

        if (error) throw error

        this.estudiantes.push(data)
        this.ordenar()
        return data
      } catch (error) {
        lanzar(error)
      } finally {
        this.guardando = false
      }
    },

    /**
     * Actualiza los datos personales de un estudiante.
     * @param {string} estudianteId
     * @param {Record<string, unknown>} datos
     * @returns {Promise<Record<string, unknown>>}
     */
    async actualizar(estudianteId, datos) {
      this.guardando = true

      try {
        const { data, error } = await supabase
          .from('estudiantes')
          .update(normalizar(datos))
          .eq('id', estudianteId)
          .select(CAMPOS)
          .single()

        if (error) throw error

        this.estudiantes = this.estudiantes.map((estudiante) =>
          estudiante.id === data.id ? data : estudiante,
        )
        this.ordenar()
        return data
      } catch (error) {
        lanzar(error)
      } finally {
        this.guardando = false
      }
    },

    /**
     * Elimina un estudiante sin inscripciones asociadas.
     * @param {string} estudianteId
     * @returns {Promise<void>}
     */
    async eliminar(estudianteId) {
      this.guardando = true

      try {
        const { data, error } = await supabase
          .from('estudiantes')
          .delete()
          .eq('id', estudianteId)
          .select('id')

        if (error) throw error

        if (!data || data.length === 0) {
          throw new Error(
            'No se pudo eliminar el estudiante. Es posible que tenga una inscripción registrada.',
          )
        }

        this.estudiantes = this.estudiantes.filter(
          (estudiante) => estudiante.id !== estudianteId,
        )
      } catch (error) {
        lanzar(error)
      } finally {
        this.guardando = false
      }
    },

    /**
     * Reordena el listado alfabéticamente por apellidos y nombres.
     * @returns {void}
     */
    ordenar() {
      this.estudiantes = [...this.estudiantes].sort((a, b) =>
        `${a.apellidos} ${a.nombres}`.localeCompare(
          `${b.apellidos} ${b.nombres}`,
          'es',
        ),
      )
    },
  },
})
