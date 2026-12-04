import { createClient } from 'jsr:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  })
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
    const password = String(body?.password ?? '')

    if (!/^[0-9]{5,10}$/.test(cedula) || password.length === 0) {
      return json({ error: 'Cédula o contraseña incorrectas.' }, 400)
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return json({ error: 'Configuración incompleta' }, 500)
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data: perfil, error: perfilError } = await admin
      .from('usuarios')
      .select('id, rol, cedula, nombres, apellidos, correo, activo')
      .eq('cedula', cedula)
      .maybeSingle()

    if (perfilError) {
      console.error('Error al buscar el perfil', perfilError)
      return json({ error: 'No se pudo iniciar sesión.' }, 500)
    }

    if (!perfil || !perfil.activo) {
      return json({ error: 'Cédula o contraseña incorrectas.' }, 401)
    }

    const authClient = createClient(supabaseUrl, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    })

    const { data: login, error: loginError } =
      await authClient.auth.signInWithPassword({
        email: perfil.correo,
        password,
      })

    if (loginError || !login.session) {
      return json({ error: 'Cédula o contraseña incorrectas.' }, 401)
    }

    return json({
      session: login.session,
      perfil: {
        id: perfil.id,
        rol: perfil.rol,
        cedula: perfil.cedula,
        nombres: perfil.nombres,
        apellidos: perfil.apellidos,
        correo: perfil.correo,
      },
    })
  } catch (error) {
    console.error('Error inesperado en login-cedula', error)
    return json({ error: 'No se pudo iniciar sesión.' }, 500)
  }
})
