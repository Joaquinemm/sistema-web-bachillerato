import { createClient } from 'jsr:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const ROLES = ['representante', 'validador', 'coordinador', 'administrador']
const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const UUID_VALIDO =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  })
}

function texto(valor: unknown) {
  return String(valor ?? '').trim()
}

function normalizarCedula(valor: unknown) {
  return String(valor ?? '').replace(/\D/g, '')
}

function validarPassword(password: string) {
  return password.length >= 8
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return json({ error: 'Método no permitido' }, 405)
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return json({ error: 'Configuración incompleta' }, 500)
    }

    const authorization = req.headers.get('Authorization') ?? ''
    const token = authorization.replace(/^Bearer\s+/i, '').trim()

    if (!token) {
      return json({ error: 'Sesión inválida o expirada.' }, 401)
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const caller = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: authorization } },
    })

    const { data: authData, error: authError } =
      await admin.auth.getUser(token)

    if (authError || !authData.user) {
      return json({ error: 'Sesión inválida o expirada.' }, 401)
    }

    const { data: perfil, error: perfilError } = await admin
      .from('usuarios')
      .select('rol, activo')
      .eq('id', authData.user.id)
      .maybeSingle()

    if (perfilError) {
      console.error('Error al consultar el perfil', perfilError)
      return json({ error: 'No se pudo verificar el acceso.' }, 500)
    }

    if (!perfil || !perfil.activo || perfil.rol !== 'administrador') {
      return json(
        { error: 'Solo un administrador puede gestionar usuarios.' },
        403,
      )
    }

    const body = await req.json().catch(() => ({}))
    const accion = texto(body?.accion)

    if (accion === 'crear') {
      const correo = texto(body?.correo).toLowerCase()
      const password = String(body?.password ?? '')
      const cedula = normalizarCedula(body?.cedula)
      const nombres = texto(body?.nombres)
      const apellidos = texto(body?.apellidos)
      const telefono = texto(body?.telefono)
      const rol = texto(body?.rol) || 'representante'

      if (!CORREO_VALIDO.test(correo)) {
        return json({ error: 'El correo no es válido.' }, 400)
      }

      if (!validarPassword(password)) {
        return json(
          { error: 'La contraseña debe tener al menos 8 caracteres.' },
          400,
        )
      }

      if (!/^[0-9]{5,10}$/.test(cedula)) {
        return json(
          { error: 'La cédula debe tener entre 5 y 10 dígitos.' },
          400,
        )
      }

      if (!nombres || !apellidos) {
        return json(
          { error: 'Los nombres y apellidos son obligatorios.' },
          400,
        )
      }

      if (!ROLES.includes(rol)) {
        return json({ error: 'El rol indicado no es válido.' }, 400)
      }

      const { data: porCorreo } = await admin
        .from('usuarios')
        .select('id')
        .eq('correo', correo)
        .maybeSingle()

      if (porCorreo) {
        return json(
          { error: 'Ya existe un usuario con ese correo.' },
          409,
        )
      }

      const { data: porCedula } = await admin
        .from('usuarios')
        .select('id')
        .eq('cedula', cedula)
        .maybeSingle()

      if (porCedula) {
        return json(
          { error: 'Ya existe un usuario con esa cédula.' },
          409,
        )
      }

      const { data: creado, error: crearError } =
        await admin.auth.admin.createUser({
          email: correo,
          password,
          email_confirm: true,
          user_metadata: {
            cedula,
            nombres,
            apellidos,
            telefono,
          },
          app_metadata: { rol },
        })

      if (crearError) {
        console.error('Error al crear el usuario', crearError)

        if (
          crearError.code === 'email_exists' ||
          crearError.message.toLowerCase().includes('already')
        ) {
          return json(
            { error: 'Ya existe un usuario con ese correo.' },
            409,
          )
        }

        return json({ error: 'No se pudo crear el usuario.' }, 400)
      }

      const usuarioId = creado.user?.id

      if (!usuarioId) {
        return json({ error: 'No se pudo crear el usuario.' }, 500)
      }

      const { error: rolError } = await caller.rpc(
        'admin_actualizar_usuario',
        {
          p_id: usuarioId,
          p_rol: rol,
          p_activo: true,
        },
      )

      if (rolError) {
        console.error('Error al asignar el rol', rolError)
        await admin.auth.admin.deleteUser(usuarioId)
        return json(
          { error: 'No se pudo asignar el rol al usuario.' },
          500,
        )
      }

      return json(
        {
          usuario: {
            id: usuarioId,
            correo,
            cedula,
            rol,
          },
        },
        201,
      )
    }

    if (accion === 'restablecer-password') {
      const usuarioId = texto(body?.usuario_id)
      const password = String(body?.password ?? '')

      if (!UUID_VALIDO.test(usuarioId)) {
        return json({ error: 'El usuario indicado no es válido.' }, 400)
      }

      if (!validarPassword(password)) {
        return json(
          { error: 'La contraseña debe tener al menos 8 caracteres.' },
          400,
        )
      }

      const { data: existe } = await admin
        .from('usuarios')
        .select('id')
        .eq('id', usuarioId)
        .maybeSingle()

      if (!existe) {
        return json({ error: 'El usuario indicado no existe.' }, 404)
      }

      const { error: updateError } = await admin.auth.admin.updateUserById(
        usuarioId,
        { password },
      )

      if (updateError) {
        console.error('Error al restablecer la contraseña', updateError)
        return json(
          { error: 'No se pudo restablecer la contraseña.' },
          400,
        )
      }

      return json({ ok: true })
    }

    return json({ error: 'Acción no reconocida.' }, 400)
  } catch (error) {
    console.error('Error inesperado en admin-usuarios', error)
    return json({ error: 'No se pudo completar la operación.' }, 500)
  }
})
