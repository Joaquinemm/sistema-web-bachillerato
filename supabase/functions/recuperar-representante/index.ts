import { createClient } from 'jsr:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const MAX_INTENTOS = 5
const VENTANA_MS = 60 * 60 * 1000
const MENSAJE_GENERICO =
  'Los datos no coinciden o el usuario no está disponible.'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  })
}

/**
 * Normaliza nombres para comparar sin tildes ni mayúsculas.
 * @param {unknown} valor
 * @returns {string}
 */
function normalizarNombre(valor: string) {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return json({ error: 'Método no permitido' }, 405)
  }

  try {
    const body = await req.json().catch(() => ({}))
    const cedula = String(body?.cedula ?? '').replace(/\D/g, '')
    const nombreCompleto = String(body?.nombre_completo ?? '')
    const correo = String(body?.correo ?? '').trim().toLowerCase()
    const nuevaPassword = String(body?.nueva_password ?? '')

    if (
      !/^[0-9]{5,10}$/.test(cedula) ||
      nombreCompleto.split(/\s+/).filter(Boolean).length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) ||
      nuevaPassword.length < 8
    ) {
      return json({ error: MENSAJE_GENERICO }, 400)
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

    if (!supabaseUrl || !serviceRoleKey) {
      return json({ error: 'Configuración incompleta' }, 500)
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null

    async function registrarIntento(exitoso: boolean) {
      const { error } = await admin
        .from('intentos_recuperacion')
        .insert({ cedula, ip, exitoso })

      if (error) {
        console.error('No se pudo registrar el intento', error)
      }
    }

    const desde = new Date(Date.now() - VENTANA_MS).toISOString()

    const { count, error: countError } = await admin
      .from('intentos_recuperacion')
      .select('id', { count: 'exact', head: true })
      .eq('cedula', cedula)
      .eq('exitoso', false)
      .gte('created_at', desde)

    if (countError) {
      console.error('No se pudo consultar el rate limit', countError)
    } else if ((count ?? 0) >= MAX_INTENTOS) {
      return json(
        { error: 'Demasiados intentos. Intenta de nuevo en una hora.' },
        429,
      )
    }

    const { data: perfil, error: perfilError } = await admin
      .from('usuarios')
      .select('id, rol, nombres, apellidos, correo, activo')
      .eq('cedula', cedula)
      .maybeSingle()

    if (perfilError) {
      console.error('Error al buscar el perfil', perfilError)
      return json({ error: 'No se pudo actualizar la contraseña.' }, 500)
    }

    const nombreEsperado = perfil
      ? normalizarNombre(`${perfil.nombres} ${perfil.apellidos}`)
      : ''
    const nombreRecibido = normalizarNombre(nombreCompleto)
    const correoEsperado = String(perfil?.correo ?? '').toLowerCase()

    const coincide =
      perfil !== null &&
      perfil.rol === 'representante' &&
      perfil.activo === true &&
      correoEsperado === correo &&
      nombreEsperado === nombreRecibido

    if (!coincide) {
      await registrarIntento(false)
      return json({ error: MENSAJE_GENERICO }, 400)
    }

    const { error: updateError } = await admin.auth.admin.updateUserById(
      perfil.id,
      { password: nuevaPassword },
    )

    if (updateError) {
      console.error('No se pudo actualizar la contraseña', updateError)
      await registrarIntento(false)
      return json({ error: 'No se pudo actualizar la contraseña.' }, 500)
    }

    await registrarIntento(true)

    return json({
      message:
        'Contraseña actualizada correctamente. Ya puedes iniciar sesión.',
    })
  } catch (error) {
    console.error('Error inesperado en recuperar-representante', error)
    return json({ error: 'No se pudo actualizar la contraseña.' }, 500)
  }
})
