import { defineStore } from 'pinia'
import { supabase } from '@/lib/supabase'
import { rutaInicioRol } from '@/utils/roles'

let authSubscription = null
let initPromise = null

/**
 * Extrae el mensaje devuelto por una Edge Function.
 * @param {unknown} error
 * @returns {Promise<string>}
 */
async function leerMensajeFuncion(error) {
  const mensajeGenerico = 'No se pudo completar la operación.'

  try {
    const respuesta = error?.context
    const cuerpo = await respuesta?.json?.()

    return cuerpo?.error || mensajeGenerico
  } catch {
    return mensajeGenerico
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    session: null,
    perfil: null,
    inicializado: false,
    error: '',
  }),

  getters: {
    estaAutenticado: (state) => Boolean(state.session?.user && state.perfil),
    rol: (state) => state.perfil?.rol ?? null,
    nombreCompleto: (state) =>
      [state.perfil?.nombres, state.perfil?.apellidos]
        .filter(Boolean)
        .join(' '),
    rutaInicio: (state) => rutaInicioRol(state.perfil?.rol),
  },

  actions: {
    async inicializar() {
      if (this.inicializado) return
      if (initPromise) return initPromise

      initPromise = (async () => {
        try {
          const { data, error } = await supabase.auth.getSession()

          if (error) throw error

          this.session = data.session

          if (this.session?.user) {
            await this.cargarPerfil()
          }
        } catch (error) {
          console.error('No se pudo inicializar la sesión', error)
          this.session = null
          this.perfil = null
        } finally {
          this.inicializado = true
          this.configurarListener()
          initPromise = null
        }
      })()

      return initPromise
    },

    configurarListener() {
      if (authSubscription) return

      const { data } = supabase.auth.onAuthStateChange((_evento, session) => {
        this.session = session

        if (session?.user) {
          void this.cargarPerfil()
        } else {
          this.perfil = null
        }
      })

      authSubscription = data.subscription
    },

    async cargarPerfil() {
      if (!this.session?.user) {
        this.perfil = null
        return null
      }

      const { data, error } = await supabase
        .from('usuarios')
        .select(
          'id, rol, cedula, nombres, apellidos, correo, telefono, activo',
        )
        .eq('id', this.session.user.id)
        .maybeSingle()

      if (error) throw error

      if (!data || !data.activo) {
        await this.cerrarSesion()
        return null
      }

      this.perfil = data
      return data
    },

    async iniciarSesion(cedula, password) {
      this.error = ''

      const { data, error } = await supabase.functions.invoke(
        'login-cedula',
        {
          body: { cedula, password },
        },
      )

      if (error) {
        const mensaje = await leerMensajeFuncion(error)
        this.error = mensaje
        throw new Error(mensaje)
      }

      if (data?.error) {
        this.error = data.error
        throw new Error(data.error)
      }

      const { session, perfil } = data ?? {}

      if (!session?.access_token || !session?.refresh_token) {
        const mensaje = 'No se pudo iniciar sesión.'
        this.error = mensaje
        throw new Error(mensaje)
      }

      const { error: sessionError } = await supabase.auth.setSession({
        access_token: session.access_token,
        refresh_token: session.refresh_token,
      })

      if (sessionError) {
        this.error = 'No se pudo iniciar sesión.'
        throw sessionError
      }

      this.session = session
      this.perfil = perfil ?? null
      this.inicializado = true

      if (!this.perfil) {
        await this.cargarPerfil()
      }

      return this.perfil
    },

    async cerrarSesion() {
      try {
        await supabase.auth.signOut()
      } finally {
        this.session = null
        this.perfil = null
      }
    },

    async recuperarRepresentante(datos) {
      const { data, error } = await supabase.functions.invoke(
        'recuperar-representante',
        {
          body: datos,
        },
      )

      if (error) {
        const mensaje = await leerMensajeFuncion(error)
        throw new Error(mensaje)
      }

      if (data?.error) {
        throw new Error(data.error)
      }

      return data
    },

    async solicitarRecuperacionCorreo(correo) {
      const redirectTo = `${window.location.origin}/restablecer`
      const { error } = await supabase.auth.resetPasswordForEmail(correo, {
        redirectTo,
      })

      if (error) throw error
    },

    async actualizarPassword(nuevaPassword) {
      const { error } = await supabase.auth.updateUser({
        password: nuevaPassword,
      })

      if (error) throw error
    },
  },
})
