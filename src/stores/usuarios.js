import { defineStore } from 'pinia'
import { supabase } from '@/lib/supabase'
import { leerMensajeFuncion, mensajeError } from '@/utils/errores'

export const useUsuariosStore = defineStore('usuarios', {
  state: () => ({
    usuarios: [],
    cargando: false,
    guardando: false,
  }),

  getters: {
    administradoresActivos: (state) =>
      state.usuarios.filter(
        (usuario) => usuario.rol === 'administrador' && usuario.activo,
      ),
  },

  actions: {
    async cargarUsuarios() {
      this.cargando = true

      try {
        const { data, error } = await supabase
          .from('usuarios')
          .select(
            'id, rol, cedula, nombres, apellidos, correo, telefono, activo, created_at',
          )
          .order('apellidos', { ascending: true })
          .order('nombres', { ascending: true })

        if (error) throw error

        this.usuarios = data ?? []
        return this.usuarios
      } catch (error) {
        throw new Error(mensajeError(error), { cause: error })
      } finally {
        this.cargando = false
      }
    },

    async crearUsuario(datos) {
      this.guardando = true

      try {
        const { data, error } = await supabase.functions.invoke(
          'admin-usuarios',
          {
            body: {
              accion: 'crear',
              correo: datos.correo,
              password: datos.password,
              cedula: datos.cedula,
              nombres: datos.nombres,
              apellidos: datos.apellidos,
              telefono: datos.telefono,
              rol: datos.rol,
            },
          },
        )

        if (error) {
          throw new Error(
            await leerMensajeFuncion(
              error,
              'No se pudo crear el usuario.',
            ),
          )
        }

        if (data?.error) throw new Error(data.error)

        await this.cargarUsuarios()
        return data?.usuario ?? null
      } finally {
        this.guardando = false
      }
    },

    async actualizarUsuario(usuarioId, { rol, activo }) {
      this.guardando = true

      try {
        const { data, error } = await supabase.rpc(
          'admin_actualizar_usuario',
          {
            p_id: usuarioId,
            p_rol: rol,
            p_activo: activo,
          },
        )

        if (error) throw error

        this.usuarios = this.usuarios.map((usuario) =>
          usuario.id === data.id ? { ...usuario, ...data } : usuario,
        )

        return data
      } catch (error) {
        throw new Error(mensajeError(error), { cause: error })
      } finally {
        this.guardando = false
      }
    },

    async restablecerPassword(usuarioId, password) {
      this.guardando = true

      try {
        const { data, error } = await supabase.functions.invoke(
          'admin-usuarios',
          {
            body: {
              accion: 'restablecer-password',
              usuario_id: usuarioId,
              password,
            },
          },
        )

        if (error) {
          throw new Error(
            await leerMensajeFuncion(
              error,
              'No se pudo restablecer la contraseña.',
            ),
          )
        }

        if (data?.error) throw new Error(data.error)

        return true
      } finally {
        this.guardando = false
      }
    },
  },
})
