import { defineStore } from 'pinia'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import { mensajeError } from '@/utils/errores'

/**
 * Extrae un mensaje legible y lanza un Error nuevo.
 * @param {unknown} error
 * @returns {never}
 */
function lanzar(error) {
  throw new Error(mensajeError(error))
}

export const useAcademicoStore = defineStore('academico', {
  state: () => ({
    periodos: [],
    periodoVigente: null,
    ventanas: [],
    secciones: [],
    cargandoPeriodos: false,
    cargandoVentanas: false,
    cargandoSecciones: false,
    guardando: false,
  }),

  getters: {
    periodoActivo: (state) => state.periodos.find((p) => p.activo) ?? null,
    ventanaOrdinaria: (state) =>
      state.ventanas.find((v) => v.tipo === 'ordinaria') ?? null,
    ventanaEmergencia: (state) =>
      state.ventanas.find((v) => v.tipo === 'emergencia') ?? null,
    totalesSecciones: (state) => {
      const capacidad = state.secciones.reduce(
        (total, seccion) => total + Number(seccion.capacidad ?? 0),
        0,
      )
      const inscritos = state.secciones.reduce(
        (total, seccion) => total + Number(seccion.inscritos ?? 0),
        0,
      )

      return {
        capacidad,
        inscritos,
        disponibles: Math.max(capacidad - inscritos, 0),
        ocupacion: capacidad > 0 ? (inscritos / capacidad) * 100 : 0,
      }
    },
  },

  actions: {
    async cargarPeriodos() {
      this.cargandoPeriodos = true

      try {
        const { data, error } = await supabase
          .from('periodos_academicos')
          .select('*')
          .order('created_at', { ascending: false })

        if (error) throw error

        this.periodos = data ?? []
        return this.periodos
      } catch (error) {
        lanzar(error)
      } finally {
        this.cargandoPeriodos = false
      }
    },

    async cargarPeriodoVigente() {
      try {
        const { data, error } = await supabase.rpc('periodo_vigente')

        if (error) throw error

        this.periodoVigente = data ?? null
        return this.periodoVigente
      } catch (error) {
        lanzar(error)
      }
    },

    async obtenerPeriodo(periodoId) {
      const local = this.periodos.find((periodo) => periodo.id === periodoId)

      if (local) return local

      try {
        const { data, error } = await supabase
          .from('periodos_academicos')
          .select('*')
          .eq('id', periodoId)
          .maybeSingle()

        if (error) throw error
        if (!data) throw new Error('PERIODO_NO_EXISTE')

        return data
      } catch (error) {
        lanzar(error)
      }
    },

    async crearPeriodo(datos) {
      const auth = useAuthStore()
      this.guardando = true

      try {
        const { data, error } = await supabase
          .from('periodos_academicos')
          .insert({
            nombre: datos.nombre.trim(),
            ultimo_anio: Number(datos.ultimo_anio),
            capacidad_por_seccion: Number(datos.capacidad_por_seccion),
            created_by: auth.session?.user?.id ?? null,
          })
          .select()
          .single()

        if (error) throw error

        this.periodos.unshift(data)
        return data
      } catch (error) {
        lanzar(error)
      } finally {
        this.guardando = false
      }
    },

    async actualizarPeriodo(periodoId, datos) {
      this.guardando = true

      try {
        const { data, error } = await supabase
          .from('periodos_academicos')
          .update({
            nombre: datos.nombre.trim(),
            ultimo_anio: Number(datos.ultimo_anio),
            capacidad_por_seccion: Number(datos.capacidad_por_seccion),
          })
          .eq('id', periodoId)
          .select()
          .single()

        if (error) throw error

        this.periodos = this.periodos.map((periodo) =>
          periodo.id === data.id ? data : periodo,
        )

        return data
      } catch (error) {
        lanzar(error)
      } finally {
        this.guardando = false
      }
    },

    async activarPeriodo(periodoId) {
      this.guardando = true

      try {
        const { error } = await supabase.rpc('activar_periodo', {
          p_periodo_id: periodoId,
        })

        if (error) throw error

        this.periodos = this.periodos.map((periodo) => ({
          ...periodo,
          activo: periodo.id === periodoId,
        }))

        await this.cargarPeriodoVigente()
      } catch (error) {
        lanzar(error)
      } finally {
        this.guardando = false
      }
    },

    async cargarVentanas(periodoId) {
      this.cargandoVentanas = true

      try {
        const { data, error } = await supabase
          .from('ventanas_inscripcion')
          .select('*')
          .eq('periodo_id', periodoId)
          .order('fecha_apertura', { ascending: true })

        if (error) throw error

        this.ventanas = data ?? []
        return this.ventanas
      } catch (error) {
        lanzar(error)
      } finally {
        this.cargandoVentanas = false
      }
    },

    async guardarVentanaOrdinaria({ id, periodoId, apertura, cierre }) {
      const inicio = new Date(apertura)
      const fin = new Date(cierre)

      if (
        Number.isNaN(inicio.getTime()) ||
        Number.isNaN(fin.getTime()) ||
        fin.getTime() <= inicio.getTime()
      ) {
        throw new Error('La fecha de cierre debe ser posterior a la apertura.')
      }

      const auth = useAuthStore()
      this.guardando = true

      try {
        const payload = {
          periodo_id: periodoId,
          tipo: 'ordinaria',
          fecha_apertura: inicio.toISOString(),
          fecha_cierre: fin.toISOString(),
          motivo: null,
        }

        let data
        let error

        if (id) {
          ;({ data, error } = await supabase
            .from('ventanas_inscripcion')
            .update(payload)
            .eq('id', id)
            .select()
            .single())
        } else {
          ;({ data, error } = await supabase
            .from('ventanas_inscripcion')
            .insert({
              ...payload,
              created_by: auth.session?.user?.id ?? null,
            })
            .select()
            .single())
        }

        if (error) throw error

        await this.cargarVentanas(periodoId)
        return data
      } catch (error) {
        lanzar(error)
      } finally {
        this.guardando = false
      }
    },

    async crearVentanaEmergencia({
      periodoId,
      inicio,
      duracionHoras,
      motivo,
    }) {
      const fechaInicio = new Date(inicio)

      if (Number.isNaN(fechaInicio.getTime())) {
        throw new Error('Debes indicar una fecha de inicio válida.')
      }

      const duracion = Number(duracionHoras)

      if (duracion < 24 || duracion > 72) {
        throw new Error('La duración debe estar entre 24 y 72 horas.')
      }

      if (motivo.trim().length < 10) {
        throw new Error(
          'El motivo es obligatorio y debe tener al menos 10 caracteres.',
        )
      }

      this.guardando = true

      try {
        const { data, error } = await supabase.rpc(
          'crear_ventana_emergencia',
          {
            p_periodo_id: periodoId,
            p_inicio: fechaInicio.toISOString(),
            p_duracion_horas: duracion,
            p_motivo: motivo.trim(),
          },
        )

        if (error) throw error

        await this.cargarVentanas(periodoId)
        return data
      } catch (error) {
        lanzar(error)
      } finally {
        this.guardando = false
      }
    },

    async cargarSecciones(periodoId) {
      this.cargandoSecciones = true

      try {
        const { data, error } = await supabase
          .from('secciones')
          .select('*')
          .eq('periodo_id', periodoId)
          .order('anio_escolar', { ascending: true })
          .order('letra', { ascending: true })

        if (error) throw error

        this.secciones = data ?? []
        return this.secciones
      } catch (error) {
        lanzar(error)
      } finally {
        this.cargandoSecciones = false
      }
    },

    async generarSecciones(periodoId) {
      this.guardando = true

      try {
        const { data, error } = await supabase.rpc('generar_secciones', {
          p_periodo_id: periodoId,
        })

        if (error) throw error

        await this.cargarSecciones(periodoId)
        return Number(data ?? 0)
      } catch (error) {
        lanzar(error)
      } finally {
        this.guardando = false
      }
    },

    async actualizarCapacidadSeccion(seccionId, capacidad) {
      const nuevaCapacidad = Number(capacidad)

      if (!Number.isInteger(nuevaCapacidad) || nuevaCapacidad < 1) {
        throw new Error('La capacidad debe ser un número entero mayor que cero.')
      }

      this.guardando = true

      try {
        const { data, error } = await supabase
          .from('secciones')
          .update({ capacidad: nuevaCapacidad })
          .eq('id', seccionId)
          .select()
          .single()

        if (error) throw error

        this.secciones = this.secciones.map((seccion) =>
          seccion.id === data.id ? data : seccion,
        )

        return data
      } catch (error) {
        lanzar(error)
      } finally {
        this.guardando = false
      }
    },
  },
})
